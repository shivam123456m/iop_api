const adminController = require("../model/admin/adminModel");
const jwt =require("jsonwebtoken")
require("dotenv").config();
// authentication
const candidateAuthentication = async (req, res, next) => {
  const token = req.cookies.refreshToken;
  const secretKey = req.params.moniterd_ttl;
  let userId = req.params.userId;
  try {
      const authHeader = req.cookies.refreshToken;
    if (!authHeader) {
      return res.status(401).json({ message: "No token provided" });
    }
    const decoded = jwt.verify(authHeader, process.env.JWT_REFRESH_SECRET);
    const user = await adminController.findById(decoded.sub).lean();
    if (!user || user.isDeleted) {
      return res.status(401).json({ message: "User not found or deleted" });
    }
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }
    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      permissions: user.permissions,
    };
    next();
  } catch (err) {
    console.error("Auth error:", err);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
const candidateExamAutherisation = () => {
  try {
    if (
      req.user?.permissions?.candidateAccess ||
      req.user?.permissions?.candidateAllArea
    ) {
      return next();
    }
    return res
      .status(403)
      .json({
        message: "Access denied: Requires Exam permission",
      });
  } catch (err) {
    console.error("Manage Candidates Auth Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  candidateAuthentication,
  candidateExamAutherisation,
};