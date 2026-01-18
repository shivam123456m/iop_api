const mongoose = require('mongoose');

const creditSchema = new mongoose.Schema({
  creditType: {
    type: String,
    enum: ["credit", "volume", "free"],
    default: "credit",
  },
  credits: {
    type: Number,
    default: 0,
    min: 0
  },
  initialCredits: {
    type: Number,
    default: 0,
    min: 0
  },
  bonusPercentage: {
    type: Number,
    default: 0,
    min: 0
  },
  dailyDecay: {
    type: Number,
    default: 0,
    min: 0
  },
  inrValue: {
    type: Number,
    default: 50,
    min: 0
  },
  startDate: {
    type: Date
  },
  expiryDate: {
    type: Date
  },
  lastDecayDate: {
    type: Date
  },
  examAssignCount: {
    type: Number,
    default: 0,
    min: 0
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

module.exports = mongoose.model('Credit', creditSchema);