const express = require("express");
const bcrypt = require("bcrypt");
const CandidateUser = require("../../model/candidate/candidateModel");
const AdminUser = require("../../model/admin/adminModel");
const Session = require("../../model/session/Session");
const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  verifyRefreshToken,
} = require("../../utils/tokens");
const router = express.Router();
const REFRESH_COOKIE_NAME = "refreshToken";

const RegisterRoutes = async (req, res) => {
  try {
    const { email, password, name, rollNumber, data, permissions } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }
    const [adminExists, candidateExists] = await Promise.all([
      AdminUser.findOne({ email }),
      CandidateUser.findOne({ email }),
    ]);

    if (adminExists || candidateExists) {
      return res.status(409).json({ message: "Email already used" });
    }
    if (data == "admin") {
      await AdminUser.create({
        email,
        password,
        name,
        rollNumber,
        permissions,
      });
    } else if (data == "candidate") {
      await CandidateUser.create({
        email,
        password,
        name,
        rollNumber,
        permissions,
      });
    } else {
      return res.status(400).json({ message: "User type not specified" });
    }
    return res.status(201).json({ message: "User created" });
  } catch (err) {
    console.error(err);

    // Duplicate key error (unique constraint)
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return res.status(409).json({ message: `${field} already exists` });
    }

    // Validation error (e.g., required, minlength, match)
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ message: errors.join(", ") });
    }

    return res.status(500).json({ message: "Server error" });
  }
};

const login = async (req, res) => {
  try {
    const { email, password, data } = req.body;
    console.log("email, password,----------", email, password)
    let user = "";
    if (data == "admin") {
      user = await AdminUser.findOne({ email });
    } else if (data == "candidate") {
      user = await CandidateUser.findOne({ email });
    } else {
      return res.status(400).json({ message: "User type not specified" });
    }
    if (!user)
      return res
        .status(401)
        .json({ message: "This email ID is not registered." });

    if (user.isDeleted) {
      return res.status(403).json({
        status: false,
        message: "Account has been deleted plz contact support",
      });
    }
    const ok = await user.verifyPassword(password);
    console.log("ok------------", ok)
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });
    // Create tokens
    const payload = { sub: user._id.toString(), role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);
    // Hash the refresh token for DB
    const refreshHash = await hashToken(refreshToken);
    // Single session logic: delete previous sessions for this user
    await Session.deleteMany({ userId: user._id });
    // Save session
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30d
    await Session.create({
      userId: user._id,
      refreshTokenHash: refreshHash,
      userAgent: req.get("User-Agent"),
      ip: req.ip,
      expiresAt,
    });
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.SAMESITE,
      domain: process.env.COOKIE_DOMAIN || ".excob.com",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    res.json({
      accessToken,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        permissions: user.permissions,
        rollNumber: user.rollNumber,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

const refresh = async (req, res) => {
  const { role } = req.body;
  try {
    const token = req.cookies[REFRESH_COOKIE_NAME];
    // console.log(token, "Token");
    if (!token) return res.status(401).json({ message: "No token" });
    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch (err) {
      return res.status(401).json({ message: "Invalid token" });
    }
    const userId = payload.sub;
    const session = await Session.findOne({ userId });
    if (!session) return res.status(401).json({ message: "Session not found" });
    const bcrypt = require("bcrypt");
    const matches = await bcrypt.compare(token, session.refreshTokenHash);
    if (!matches)
      return res.status(401).json({ message: "Invalid session token" });
    const newAccessToken = generateAccessToken({
      sub: userId,
      role: payload.role,
    });
    const newRefreshToken = generateRefreshToken({
      sub: userId,
      role: payload.role,
    });
    session.refreshTokenHash = await hashToken(newRefreshToken);
    session.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await session.save();
    res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      domain: process.env.COOKIE_DOMAIN || undefined,
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    let user = "";
    if (role == "admin") {
      user = await AdminUser.findById(userId).select(
        "email name role permissions"
      );
    } else if (role == "candidate") {
      user = await CandidateUser.findById(userId).select(
        "email name role permissions rollNumber"
      );
    } else {
      return res.status(400).json({ message: "User type not specified" });
    }
    res.json({ accessToken: newAccessToken, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
const logout = async (req, res) => {
  try {
    const token = req.cookies[REFRESH_COOKIE_NAME];
    if (token) {
      try {
        const payload = verifyRefreshToken(token);
        await Session.deleteMany({ userId: payload.sub });
      } catch (e) {
        // ignore
      }
    }
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      domain: process.env.COOKIE_DOMAIN || undefined,
    });
    res.json({ message: "Logged out" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
module.exports = {
  RegisterRoutes,
  login,
  refresh,
  logout,
};
