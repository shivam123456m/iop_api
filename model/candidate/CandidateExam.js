const mongoose = require("mongoose");

const candidateExamSchema = new mongoose.Schema({
  // candidate: {
  //   type: mongoose.Schema.Types.ObjectId,
  //   ref: "Candidate",
  //   required: true,
  // },
  // remainingTime: { type: String, default: "180" },
  // exam: {
  //   type: mongoose.Schema.Types.ObjectId,
  //   ref: "Exam",
  //   required: true,
  // },
  // status: {
  //   type: String,
  //   enum: ["pending", "in-progress", "completed", "disqualified"],
  //   default: "pending",
  // },
  // startTime: { type: Date }, // when candidate starts exam
  // endTime: { type: Date }, // when candidate submits exam
  // score: { type: Number, default: 0 }, // exam result
  // answers: [
  //   {
  //     questionId: {
  //       type: mongoose.Schema.Types.ObjectId,
  //       ref: "Question",
  //       required: true,
  //     },
  //     question: String,
  //     answer: String,
  //     isCorrect: Boolean,
  //   },
  // ],
  // createdAt: { type: Date, default: Date.now },
  // createdBy: {
  //   type: mongoose.Schema.Types.ObjectId,
  //   ref: "Admin",
  //   required: true,
  // },


  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true },
  exam: { type: mongoose.Schema.Types.ObjectId, ref: "Exam", required: true },
  startTime: { type: Date, required: true },
  title: { type: String, },
  endTime: { type: Date, required: true },
  isPublished: { type: Boolean, default: false },
  examDuration: { type: String, default: "180" },
  // status: { type: String, default: "scheduled" },
  status: {
    type: String,
    enum: ["pending", "in-progress", "completed", "disqualified", "scheduled", "canceled"],
    default: "pending",
  },
  remainingTime: { type: String, default: "0" },
  score: { type: Number, default: 0 },
  answers: [
    {
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Question",
        required: true,
      },
      question: String,
      answer: String,
      multianswer: { type: [String] },
      isCorrect: Boolean,
    },
  ],
  violations: { type: [String] },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model("CandidateExam", candidateExamSchema);
