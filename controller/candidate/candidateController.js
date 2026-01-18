const adminModel = require("../../model/candidate/candidateModel"); // adjust path if needed
const bcrypt = require("bcrypt");
const Candidate = require("../../model/candidate/candidateModel"); // candidateModel.js
const CandidateExam = require("../../model/candidate/CandidateExam");
const mongoose = require("mongoose");
const Exam = require("../../model/examBuilder/examBuilderModel");
const { getCreditData } = require('../../controller/credit/creditHelper'); // Adjust path
// const { getCreditData } = require('../../controller/credit/creditHelper'); // Adjust path

exports.getAllCandidate = async (req, res) => {
  try {
    let admins = await adminModel
      .find({})
      .select("-password -isDeleted -permissions");
    res.status(200).json({ success: true, data: admins });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};

const EXCLUDE_STATUSES = [
  "pending",
  "in-progress",
  "in progress",
  "ongoing",
  "active",
  "started",
  "draft",
];
const makeStatusOr = (arr) =>
  arr.map((s) => ({
    status: new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
  }));

// exports.getCandidatesForAssignment = async (req, res) => {
//   try {
//     let { subject, examId } = req.query;

//     if (subject === "null" || subject === "undefined" || subject === "") {
//       subject = null;
//     }
//     if (examId === "null" || examId === "undefined" || examId === "") {
//       examId = null;
//     }
//     // 1) If no subject or examId -> return ALL candidates
//     if (!subject && !examId) {
//       const all = await Candidate.find(
//         {},
//         "-password -__v -permissions -webcamSnapshots -screenLogs -violations -createdAt -role"
//       ).lean();
//       return res.status(200).json({ status: true, subject: null, data: all });
//     }

//     // 2) Resolve examIds
//     let examIds = [];
//     if (examId) {
//       if (!mongoose.Types.ObjectId.isValid(examId)) {
//         return res
//           .status(400)
//           .json({ status: false, message: "invalid examId" });
//       }
//       examIds = [examId];
//     } else {
//       const exams = await Exam.find({
//         subject: new RegExp(
//           `^${String(subject)
//             .trim()
//             .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
//           "i"
//         ),
//       })
//         .select("_id")
//         .lean();

//       examIds = exams.map((e) => e._id);
//       if (!examIds.length) {
//         const all = await Candidate.find({}, "-password -__v").lean();
//         return res.status(200).json({ status: true, subject, candidates: all });
//       }
//     }

//     // 3) Find excluded candidates
//     const assignedDocs = await CandidateExam.find({
//       exam: { $in: examIds },
//       $or: makeStatusOr(EXCLUDE_STATUSES),
//     })
//       .select("candidate")
//       .lean();

//     const excludedIds = assignedDocs.map((a) => a.candidate).filter(Boolean);

//     // 4) Fetch available candidates
//     const query = excludedIds.length ? { _id: { $nin: excludedIds } } : {};
//     const candidates = await Candidate.find(
//       query,
//       "-password -__v -permissions -webcamSnapshots -screenLogs -violations -createdAt -role"
//     ).lean();

//     return res
//       .status(200)
//       .json({ status: true, subject: subject || null, data: candidates });
//   } catch (err) {
//     console.error("getCandidatesForAssignment error:", err);
//     return res
//       .status(500)
//       .json({ status: false, message: "Server error", error: err.message });
//   }
// };

//

exports.getCandidatesForAssignment = async (req, res) => {
  try {
    let { subject, examId } = req.query;

    if (subject === "null" || subject === "undefined" || subject === "") {
      subject = null;
    }
    if (examId === "null" || examId === "undefined" || examId === "") {
      examId = null;
    }

    // Get credit status first
    let creditStatus = [];
    try {
      creditStatus = await getCreditData({ fetchAll: true });
    } catch (creditErr) {
      console.error("Error fetching credit status:", creditErr);
    }

    // Find available credit type (prioritize volume, then credit)
    let selectedCredit = creditStatus.find(doc => doc.creditType === 'volume') ||
      creditStatus.find(doc => doc.creditType === 'credit');

    let availableCredits = 0;
    let maxAssignableCandidates = 0;
    let canAssign = false;
    const costPerCandidate = 1;
    let allowsOverAssignment = false;

    // Calculate credit information
    if (selectedCredit && selectedCredit.creditType !== 'free') {
      availableCredits = selectedCredit.balance || 0;

      // Apply 30% extra for volume credits
      if (selectedCredit.creditType === 'volume') {
        const extraAllowance = Math.floor(availableCredits * 0.3); // 30% extra
        maxAssignableCandidates = availableCredits + extraAllowance;
        allowsOverAssignment = true;
      } else {
        // Regular credit type - no extra allowance
        maxAssignableCandidates = Math.floor(availableCredits / costPerCandidate);
        allowsOverAssignment = false;
      }

      canAssign = maxAssignableCandidates > 0;
    }

    // 1) If no subject or examId -> return ALL candidates (with credit info)
    if (!subject && !examId) {
      const all = await Candidate.find(
        {},
        "-password -__v -permissions -webcamSnapshots -screenLogs -violations -createdAt -role"
      ).lean();

      return res.status(200).json({
        status: true,
        subject: null,
        data: all,
        creditInfo: {
          availableCredits,
          costPerCandidate,
          maxAssignableCandidates,
          canAssign,
          allowsOverAssignment,
          creditType: selectedCredit ? selectedCredit.creditType : 'none',
          extraInfo: selectedCredit?.creditType === 'volume' ?
            `Volume credits allow 30% extra assignment (up to ${maxAssignableCandidates} candidates)` :
            null
        },
        creditStatus
      });
    }

    // 2) Resolve examIds
    let examIds = [];
    if (examId) {
      if (!mongoose.Types.ObjectId.isValid(examId)) {
        return res.status(400).json({
          status: false,
          message: "invalid examId",
          creditStatus
        });
      }
      examIds = [examId];
    } else {
      const exams = await Exam.find({
        subject: new RegExp(
          `^${String(subject)
            .trim()
            .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          "i"
        ),
      }).select("_id").lean();

      examIds = exams.map((e) => e._id);
      if (!examIds.length) {
        const all = await Candidate.find({}, "-password -__v").lean();
        return res.status(200).json({
          status: true,
          subject,
          data: all,
          creditInfo: {
            availableCredits,
            costPerCandidate,
            maxAssignableCandidates,
            canAssign,
            allowsOverAssignment,
            creditType: selectedCredit ? selectedCredit.creditType : 'none',
            extraInfo: selectedCredit?.creditType === 'volume' ?
              `Volume credits allow 30% extra assignment (up to ${maxAssignableCandidates} candidates)` :
              null
          },
          creditStatus
        });
      }
    }

    // 3) Find excluded candidates (already assigned)
    const assignedDocs = await CandidateExam.find({
      exam: { $in: examIds },
      $or: makeStatusOr(EXCLUDE_STATUSES)
    }).select("candidate").lean();

    const excludedIds = assignedDocs.map((a) => a.candidate).filter(Boolean);

    // 4) Fetch available candidates
    const query = excludedIds.length ? { _id: { $nin: excludedIds } } : {};
    const candidates = await Candidate.find(
      query,
      "-password -__v -permissions -webcamSnapshots -screenLogs -violations -createdAt -role"
    ).lean();

    return res.status(200).json({
      status: true,
      subject: subject || null,
      data: candidates,
      creditInfo: {
        availableCredits,
        costPerCandidate,
        maxAssignableCandidates,
        canAssign,
        allowsOverAssignment,
        totalAvailableCandidates: candidates.length,
        creditType: selectedCredit ? selectedCredit.creditType : 'none',
        extraInfo: selectedCredit?.creditType === 'volume' ?
          `Volume credits allow 30% extra assignment (up to ${maxAssignableCandidates} candidates)` :
          null
      },
      creditStatus
    });
  } catch (err) {
    console.error("getCandidatesForAssignment error:", err);

    return res.status(500).json({
      status: false,
      message: "Failed to load candidates",
      error: err.message
    });
  }
};


exports.getCandidate = async (req, res) => {
  try {
    const { id } = req.params;
    let admins;
    if (id) {
      admins = await adminModel.findById(id).select("-password -isDeleted"); // hide password
      if (!admins) {
        return res
          .status(404)
          .json({ success: false, message: "Admin not found" });
      }
    } else {
      admins = await adminModel
        .find({ isDeleted: false })
        .select("-password -isDeleted");
    }

    res.status(200).json({ success: true, data: admins });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};

// ✅ UPDATE API: update admin details
exports.updateCandidates = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    // If password is provided, hash it
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 12);
    }
    const updatedAdmin = await adminModel
      .findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      })
      .select("-password");
    if (!updatedAdmin) {
      return res
        .status(404)
        .json({ success: false, message: "Admin not found" });
    }
    res.status(200).json({ success: true, data: updatedAdmin });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};
