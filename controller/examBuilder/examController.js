const Exam = require('../../model/examBuilder/examBuilderModel');

const createExam = async (req, res) => {
    try {
        const newExam = new Exam(req.body);
        await newExam.save();
        res.status(201).json(newExam);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error });
    }
};

const getExamByExamId = async (req, res) => {
    const exam = req.params.exam
    try {
        const newExam = await Exam.findOne({ _id: exam });
        res.status(201).json(newExam);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error });
    }
};

const getAllActiveExam = async (req, res) => {
    try {
        const newExam = await Exam.find({}).select("-sections.questions.correctAnswer -sections.questions.correctAnswers");;
        res.status(201).json(newExam);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error });
    }
};


const updateExam = async (req, res) => {

    console.log("req.query.id", req.params.id, req.body )
    try {
        const exam = await Exam.findByIdAndUpdate(req.params.id, req.body, {
            new: true, 
            runValidators: true,
        });
        if (!exam) {
            return res.status(404).json({ message: 'Exam not found' });
        }
        res.status(200).json(exam);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error });
    }
}



const examdelete = async (req, res) => {
    try {
        const exam = await Exam.findByIdAndDelete(req.params.id);
        if (!exam) {
            return res.status(404).json({ message: 'Exam not found' });
        }
        res.status(200).json({ message: 'Exam deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error });
    }
}
module.exports = { updateExam, getExamByExamId, createExam, getAllActiveExam, examdelete };