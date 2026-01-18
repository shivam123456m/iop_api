const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const candidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    // required: true,
  },
  firstTmePass: {
    type: String,
  },
  rollNumber: {
    type: String,
    // required: true,
    unique: true,
  },
  role: {
    type: String,
    enum: ["candidate"],
    default: "candidate",
  },
  exam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Exam", // Reference to exam assigned
    // required: true,
  },
  age: {
    type: Number,
    // required: [true, "Age is required"],
    min: [1, "Age must be a positive number"],
  },
  webcamSnapshots: [
    {
      imageUrl: String, // stored file path / cloud url
      timestamp: {
        type: Date,
        default: Date.now,
      },
    },
  ],
  screenLogs: [
    {
      event: String, // e.g. "tab-switch", "fullscreen-exit"
      timestamp: {
        type: Date,
        default: Date.now,
      },
    },
  ],
  violations: [
    {
      violationType: String, // e.g. "multiple faces", "no face detected"
      severity: {
        type: String,
        enum: ["low", "medium", "high"],
        default: "low",
      },
      timestamp: { type: Date, default: Date.now },
    },
  ],
  status: {
    type: String,
    enum: ["pending", "in-progress", "completed", "disqualified", "active", "in-active"],
    default: "pending",
  },
  permissions: {
    candidateAccess: { type: Boolean, default: false },
    candidateDashboard: { type: Boolean, default: false },
    candidateAllArea: { type: Boolean, default: false },
  },
  createdAt: { type: Date, default: Date.now },
});
candidateSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

candidateSchema.methods.verifyPassword = async function (enteredPassword) {
  console.log(enteredPassword, this.password,"---", bcrypt.compare(enteredPassword, this.password))
  return bcrypt.compare(enteredPassword, this.password);
};
module.exports = mongoose.model("Candidate", candidateSchema);
