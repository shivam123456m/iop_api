const mongoose = require("mongoose");
const { Schema } = mongoose;

const CandidateSessionSchema = new Schema(
  {
    candidate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    exam: { type: Schema.Types.ObjectId, ref: "Exam", required: true },
    status: {
      type: String,
      enum: ["active", "completed", "disconnected", "flagged"],
      default: "active",
    },
    startTime: { type: Date, default: Date.now },
    endTime: { type: Date },
    lastActivity: { type: Date, default: Date.now },
    violations: [
      {
        type: { type: String },
        timestamp: { type: Date, default: Date.now },
        details: { type: String },
      },
    ],
    flagged: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CandidateSession", CandidateSessionSchema);
