const mongoose = require("mongoose");
const bcrypt = require('bcrypt');

const adminSchema = new mongoose.Schema({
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
  profileImg: {
    type: String,
  },
  password: {
    type: String,
    required: true,
  },
  firstTmePass:{
        type: String,
  },
  role: {
    type: String,
    enum: ["superadmin","admin"],
    default: "admin",
  },
  permissions: {
    manageCandidates: { type: Boolean, default: false },
    manageExams: { type: Boolean, default: false },
    viewReports: { type: Boolean, default: true },
    monitorLive: { type: Boolean, default: false },
    adminDashboard: { type: Boolean, default: true },
    manageAccess: { type: Boolean, default: false },
    adminAllArea: { type: Boolean, default: false },
  },
  isDeleted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
adminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
adminSchema.methods.verifyPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("Admin", adminSchema);
