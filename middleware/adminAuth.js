const jwt = require("jsonwebtoken");
const Admin = require("../model/admin/adminModel");

// Admin Authentication Middleware
const authenticateAdmin = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: false,
        message: "Access denied. No token provided."
      });
    }

    // Extract token
    const token = authHeader.substring(7); // Remove "Bearer " prefix

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || "admin_secret_key");
    
    // Check if admin exists
    const admin = await Admin.findById(decoded.adminId).select('-password');
    if (!admin) {
      return res.status(401).json({
        status: false,
        message: "Invalid token. Admin not found."
      });
    }

    // Add admin info to request
    req.admin = {
      adminId: admin._id,
      email: admin.email,
      role: admin.role,
      permissions: admin.permissions
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        status: false,
        message: "Invalid token."
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: false,
        message: "Token expired."
      });
    }
    
    console.error("Admin authentication error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error during authentication."
    });
  }
};

// Role-based Authorization Middleware
const authorizeRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({
        status: false,
        message: "Authentication required."
      });
    }

    if (!allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({
        status: false,
        message: "Access denied. Insufficient permissions."
      });
    }

    next();
  };
};

// Permission-based Authorization Middleware
const authorizePermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({
        status: false,
        message: "Authentication required."
      });
    }

    if (!req.admin.permissions || !req.admin.permissions[requiredPermission]) {
      return res.status(403).json({
        status: false,
        message: "Access denied. Insufficient permissions."
      });
    }

    next();
  };
};

// Super Admin Only Middleware
const superAdminOnly = authorizeRole(['superadmin']);

// Exam Admin or Super Admin Middleware
const examAdminOrSuper = authorizeRole(['examadmin', 'superadmin']);

// Proctor or Higher Middleware
const proctorOrHigher = authorizeRole(['proctor', 'examadmin', 'superadmin']);

// Specific Permission Middlewares
const canManageCandidates = authorizePermission('manageCandidates');
const canManageExams = authorizePermission('manageExams');
const canViewReports = authorizePermission('viewReports');
const canMonitorLive = authorizePermission('monitorLive');

module.exports = {
  authenticateAdmin,
  authorizeRole,
  authorizePermission,
  superAdminOnly,
  examAdminOrSuper,
  proctorOrHigher,
  canManageCandidates,
  canManageExams,
  canViewReports,
  canMonitorLive
};
