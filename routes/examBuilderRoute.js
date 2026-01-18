const express = require('express');
const router = express.Router();
const examController = require('../controller/examBuilder/examController');

router.post('/create', examController.createExam);
router.get('/active', examController.getAllActiveExam);
router.put('/update/:id', examController.updateExam);
router.delete('/delete/:id', examController.examdelete);
router.get('/exambyid/:exam', examController.getExamByExamId);





module.exports = router;