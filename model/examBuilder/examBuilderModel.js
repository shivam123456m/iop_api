const mongoose = require('mongoose');
const questionSchema = new mongoose.Schema({
  id: String,
  type: String,
  question: String,
  options: [String],
  marks:{type:Number, default:1},
  correctAnswer: { type: String, required: false },
  correctAnswers: { type: [String], required: false },
});

const sectionSchema = new mongoose.Schema({
  id: String,
  title: String,
  randomize: Boolean,
  questions: [questionSchema],
  timeLimit: { type: Number, required: false },
});

const examSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  duration: { type: String, required: true },
  subject: { type: String, required: true },
  activeCandidates: { type: String, default: '0' },
  hasNegativeMark:{type:Boolean, default:false},
  totalCandidates: { type: String, default: '0' },
  isPublished: { type: Boolean, default: false },
  candidates: { type: String, default: '0' },
  startDate: { type: String },
  endDate: { type: String },
  startTime: { type: String },
  timeRemaining: { type: String },
  perQuestionMarks: { type: Number },
  negativeMarks: { type: Number },
  totalMarks:{ type: Number },
  status: { type: String, default: 'Draft' },
  sections: [sectionSchema],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Exam', examSchema);