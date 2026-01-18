const mongoose = require("mongoose");
const { Schema } = mongoose;

const QuestionSchema = new Schema(
  {
    subject: { type: String, required: true },
    marks:{type:Number, default:1},
    hasNegativeMark:{type:Boolean, default:false},
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      required: true,
    },
    questionType: {
      type: String,
      enum: [
        "MCQ",
        "MSQ",
        "Text",
        'Code',
        "mcq_single",
        "mcq_multiple",
        "short_answer",
        "long_answer",
        "numeric",
        "coding",
        "file_upload",
      ],
      required: true,
    },
    questionText: { type: String, required: true },
    options: [
      {
        text: { type: String, },
        isCorrect: { type: Boolean, default: false },
      },
    ],
    correctAnswer: { type: Schema.Types.Mixed },
    correctAnswers:[{ type: String }],
    explanation: { type: String },
    tags: [{ type: String }],
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Question", QuestionSchema);
