const express = require("express");
const router = express.Router();
const dashboardController = require('../controller/admin/dashboard'); // one level up from routes
const { getCandidateExams } = require("../controller/admin/resultController");


const {
  adminAuthentication,
  adminAllAreaAutherisation,
  adminManageCandidatesAutherisation,
  adminManageExamsAutherisation,
  adminMonitorLiveAutherisation,
  adminViewReportsAutherisation,
} = require("../Auth/adminAuth");

const {
  getAdminss,
  getAllAdminss,
  updateAdmins,
  // Authentication
  adminLogin,
  adminRegister,

  // Admin Management
  getAllAdmins,
  getAdminById,
  updateAdmin,
  deleteAdmin,

  // Candidate Management (Admin only)
  createCandidate,
  getAllCandidates,
  updateCandidate,
  deleteCandidate,

  // Dashboard
  getAdminDashboardStats,

  // Profile Management
  getAdminProfile,
  updateAdminProfile,
} = require("../controller/admin/adminController");
const {getSubject, addSubject, updateSubject, deleteSubject }= require("../controller/subject/subjectController")

const {
  authenticateAdmin,
  superAdminOnly,
  examAdminOrSuper,
  canManageCandidates,
  canManageExams,
  canViewReports,
} = require("../middleware/adminAuth");

// ==================== ADMIN AUTHENTICATION ROUTES ====================

// Bootstrap route - Create first superadmin (no auth required)
router.post("/adminRegister", adminRegister);

// Admin login
router.post("/login", adminLogin);

// Admin registration (Super Admin only)
router.post("/register", authenticateAdmin, superAdminOnly, adminRegister);

// ==================== ADMIN MANAGEMENT ROUTES ====================

// Get all admins
router.get("/",adminAuthentication, getAllAdmins);

// Get admin by ID
router.get("/:adminId", authenticateAdmin, canViewReports, getAdminById);

// Update admin
router.put("/:adminId", updateAdmin);

// Delete admin
router.delete("/:adminId", authenticateAdmin, superAdminOnly, deleteAdmin);

// ==================== ADMIN DASHBOARD ROUTES ====================

// Get admin dashboard statistics
router.get(
  "/dashboard/stats",
  authenticateAdmin,
  canViewReports,
  getAdminDashboardStats
);


// ==================== ADMIN PROFILE ROUTES ====================

// Get admin profile
router.get("/profile/me", authenticateAdmin, getAdminProfile);
// Update admin profile
router.put("/profile/me", authenticateAdmin, updateAdminProfile);

// ==================== CANDIDATE MANAGEMENT ROUTES (ADMIN ONLY) ====================

// Create candidate (Admin only)
router.post(
  "/candidates",
  authenticateAdmin,
  canManageCandidates,
  createCandidate
);

// Get all candidates (Admin only)
router.get(
  "/candidates",
  authenticateAdmin,
  canManageCandidates,
  getAllCandidates
);

// Update candidate (Admin only)
router.put(
  "/candidates/:candidateId",
  authenticateAdmin,
  canManageCandidates,
  updateCandidate
);

// Delete candidate (Admin only)
router.delete(
  "/candidates/:candidateId",
  authenticateAdmin,
  canManageCandidates,
  deleteCandidate
);

// router.get("/",adminAuthentication, getAllAdminss);
router.get("/:id", getAdminss);
router.put("/:id", updateAdmins);

// --------subjects ------

router.get("/subject/names", getSubject);
router.post("/subject", addSubject);
router.patch("/subject", updateSubject);
router.delete("/subject", deleteSubject);

// ---------- get dashboard Api 
router.get('/total/exams', dashboardController.getTotalExams);
router.get('/active/candidates', dashboardController.getActiveCandidates);
router.get('/total/candidates', dashboardController.getTotalCandidates);

// ------------------result-----------

router.get("/result/:candidateId", getCandidateExams);



module.exports = router;
