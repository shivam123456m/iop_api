const Question = require("../../model/questionBank/questionModel");

/**
 * Create a Question
 */
const createQuestion = async (req, res) => {
  try {
    const question = new Question(req.body);
    await question.save();
    res.status(201).json(question);
  } catch (err) {
    console.error("Create Question Error:", err);
    if (err.code === 11000) {
      return res.status(400).json({
        error: `${Object.keys(err.keyValue)} already exists`,
      });
    }
    if (err.name === "ValidationError") {
      let messages = {};
      for (let field in err.errors) {
        messages[field] = err.errors[field].message;
      }
      return res.status(400).json({ error: messages });
    }
    res.status(500).json({ error: "Something went wrong" });
  }
};

/**
 * Get All Questions
 */
const getQuestions = async (req, res) => {
  try {
    // console.log("Fetching all questions");
    const questions = await Question.find();
    // console.log("questions -----", questions);

    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/**
 * Get Single Question by ID
 */
const getQuestionById = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id).populate(
      "createdBy",
      "name email"
    );
    if (!question) return res.status(404).json({ error: "Question not found" });
    res.json(question);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/**
 * Update Question
 */
const updateQuestion = async (req, res) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!question) return res.status(404).json({ error: "Question not found" });
    res.json(question);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

/**
 * Delete Question
 */
const deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return res.status(404).json({ error: "Question not found" });
    res.json({ message: "Question deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
};
