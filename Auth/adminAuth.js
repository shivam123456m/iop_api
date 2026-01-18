const adminModel = require("../model/admin/adminModel");
const jwt =require("jsonwebtoken")
require("dotenv").config();
// authentication
const adminAuthentication = async (req, res, next) => {
  const token = req.cookies.refreshToken;
  const secretKey = req.params.moniterd_ttl;
  let userId = req.params.userId;

  try {
      const authHeader = req.cookies.refreshToken;
    if (!authHeader) {
      return res.status(401).json({ message: "No token provided" });
    }
    const decoded = jwt.verify(authHeader, process.env.JWT_REFRESH_SECRET);
    const user = await adminModel.findById(decoded.sub).lean();
    console.log("Decoded JWT:", decoded, user);
    if (!user || user.isDeleted) {
      return res.status(401).json({ message: "User not found or deleted" });
    }
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    // Attach user info to request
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

//all area access
const adminAllAreaAutherisation = () => {
  try {
    if (req.user?.permissions?.adminAllArea) {
      return next();
    }
    return res
      .status(403)
      .json({ message: "Access denied: Requires admin all area permission" });
  } catch (err) {
    console.error("Admin All Area Auth Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
// manageCandidates
const adminManageCandidatesAutherisation = () => {
  try {
    if (
      req.user?.permissions?.manageCandidates ||
      req.user?.permissions?.adminAllArea
    ) {
      return next();
    }
    return res
      .status(403)
      .json({
        message: "Access denied: Requires manage candidates permission",
      });
  } catch (err) {
    console.error("Manage Candidates Auth Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
// add question, exam builder, update exam and questions, manageExams
const adminManageExamsAutherisation = () => {
  try {
    if (
      req.user?.permissions?.manageExams ||
      req.user?.permissions?.adminAllArea
    ) {
      return next();
    }
    return res
      .status(403)
      .json({ message: "Access denied: Requires manage exams permission" });
  } catch (err) {
    console.error("Manage Exams Auth Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// monitorLive
const adminMonitorLiveAutherisation = () => {
  try {
    if (
      req.user?.permissions?.monitorLive ||
      req.user?.permissions?.adminAllArea
    ) {
      return next();
    }
    return res
      .status(403)
      .json({ message: "Access denied: Requires monitor live permission" });
  } catch (err) {
    console.error("Monitor Live Auth Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// viewReports
const adminViewReportsAutherisation = () => {
  try {
    if (
      req.user?.permissions?.viewReports ||
      req.user?.permissions?.adminAllArea
    ) {
      return next();
    }
    return res
      .status(403)
      .json({ message: "Access denied: Requires view reports permission" });
  } catch (err) {
    console.error("View Reports Auth Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  adminAuthentication,
  adminAllAreaAutherisation,
  adminManageCandidatesAutherisation,
  adminManageExamsAutherisation,
  adminMonitorLiveAutherisation,
  adminViewReportsAutherisation,
};
