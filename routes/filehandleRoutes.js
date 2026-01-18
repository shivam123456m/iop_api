// in routes/adminRoutes.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer();
const excelDownload = require("../controller/admin/excelDownload");
const excelUploads = require("../controller/admin/excelUploads");
const createExamFromExcel=require("../controller/examBuilder/createExamByExcel")

router.get("/download-template", excelDownload.downloadAdminTemplate);
router.get(
  "/download-candidate-template",
  excelDownload.downloadCandidateTemplate
);
router.post("/upload-excel", upload.single("file"), excelUploads.uploadAdmins);
router.post(
  "/upload-candidate-excel",
  upload.single("file"),
  excelUploads.uploadCandidates
);

router.get(
  "/questions/download-template",
  excelDownload.downloadQuestionTemplate
);
router.post(
  "/questions/upload",
  upload.single("file"),
  excelUploads.uploadQuestion
);


router.post(
  "/exam/upload-excel",
  upload.single("file"),
  createExamFromExcel.uploadExcel
);
router.post(
  "/exam/create-from-excel",
  createExamFromExcel.createExamFromExcel
);
module.exports = router;
