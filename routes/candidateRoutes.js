const express = require("express");
const candidatesController = require('../controller/candidate/candidateController');

const {
  getAllCandidate,
  getCandidate,
  updateCandidates
} = require("../controller/candidate/candidateController");
const { createCandidateExam, getExamByCandidateIdExamId, getAllCandidateExam, getCandidateExamById, updateCandidateExam, deleteExamCandidate, submitExam, getExamstatus ,updateMultipleExamsPublishStatus} = require("../controller/candidate/candiateExamController")
const router = express.Router();
// GET available candidates for assignment
// Example: GET /api/candidates/available?subject=javascript
// router.put("/exam-submit", submitExam);
const {
  createCandidate,
  candidateLogin,
  getAllCandidates,
  getCandidateById,
  updateCandidate,
  deleteCandidate,
  bulkDeleteCandidates,
  updateCandidateStatus,
  assignExamToCandidate,
  getCandidatesByExam,
  getCandidateStatistics,
  searchCandidates
} = require("../controller/candidate/candidatesControlles");



router.get("/", getAllCandidate);
router.get("/:id", getCandidate);
router.put("/:id", updateCandidates);

// ----------------  for candidate exam  ---------------

router.post("/assign-exam/bulk-create", createCandidateExam);
router.get("/exam/:id", getAllCandidateExam);
router.get("/byid/:id", getCandidateExamById);
router.put("/update/:id", updateCandidateExam);
router.put("/delete/:id", deleteExamCandidate);
router.get("/exam/byid/:exam/:candidate", getExamByCandidateIdExamId);
router.get("/exams/ongoing/:exam/:candidate", getExamByCandidateIdExamId);




// ==================== STATISTICS AND SEARCH ROUTES ====================


// Get candidate statistics
router.get("/stats/statistics", getCandidateStatistics);

// Search candidates
router.get("/search/query", searchCandidates);

// ==================== EXAM ASSIGNMENT ROUTES ====================

// Get candidates by exam
router.get("/exam/:examId", getCandidatesByExam);

// ==================== CANDIDATE CRUD ROUTES ====================

// Create a new candidate
router.post("/register", createCandidate);

router.post("/login", candidateLogin);


// Get all candidates with pagination and filters
router.get("/", getAllCandidates);

// Bulk delete candidates
router.delete("/bulk/delete", bulkDeleteCandidates);

// ==================== CANDIDATE STATUS ROUTES ====================

// Update candidate status
router.patch("/:candidateId/status", updateCandidateStatus);

// ==================== EXAM ASSIGNMENT ROUTES ====================

// Assign exam to candidate
router.post("/:candidateId/assign-exam", assignExamToCandidate);

// ==================== INDIVIDUAL CANDIDATE ROUTES ====================

// Get candidate by ID
router.get("/:candidateId", getCandidateById);

// Update candidate
router.put("/:candidateId", updateCandidate);

// Delete candidate
router.delete("/:candidateId", deleteCandidate);



router.get('/available/forexam', candidatesController.getCandidatesForAssignment);



router.put("/exams/submit", submitExam);
router.post("/exams/status", getExamstatus);

router.put('/:examId/publish', updateMultipleExamsPublishStatus);


module.exports = router;