// routes/candidateExam.js
const mongoose = require("mongoose");
const examBuilderModel = require("../../model/examBuilder/examBuilderModel");
const questionModel = require("../../model/questionBank/questionModel");
const Credit = require("../../model/credit/credit"); // Adjust path
const { ObjectId } = mongoose.Types;
const { getCreditData } = require("../../controller/credit/creditHelper"); // Adjust path
const CandidateExam = require("../../model/candidate/CandidateExam");
const Exam = require('../../model/examBuilder/examBuilderModel');
const { isValidObjectId } = require("../../validator/validator");
const nodemailer = require('nodemailer');
const path = require('path');
const candidateModel = require("../../model/candidate/candidateModel");
// exports.createCandidateExam = async (req, res) => {
//   try {
//     const { candidates, exam, startTime, endTime, status, duration } = req.body;
//     console.log("req.body------", req.body);
//     // Validate input
//     if (!Array.isArray(candidates) || candidates.length === 0) {
//       return res
//         .status(400)
//         .json({ error: "Candidates must be a non-empty array" });
//     }
//     if (!exam || !startTime || !endTime) {
//       return res
//         .status(400)
//         .json({ error: "Exam, startTime, and endTime are required" });
//     }
//     // Create a CandidateExam document for each candidate
//     const candidateExams = candidates.map((candidateId) => ({
//       candidate: candidateId,
//       exam,
//       startTime: new Date(startTime),
//       examDuration: duration,
//       endTime: new Date(endTime),
//       status: status || "pending", // Match schema default
//       remainingTime: duration, // Updated from remainingTime
//       score: 0, // Default per schema
//       answers: [], // Default empty array per schema
//       createdBy: req.user?._id || "68b2d9b15a012df0256b6324", // Use authenticated user or fallback
//     }));
//     // Bulk insert the documents
//     const savedExams = await CandidateExam.insertMany(candidateExams);
//     res.status(201).json(savedExams);
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// };

// kj

// exports.createCandidateExam = async (req, res) => {
//   const session = await mongoose.startSession();
//   let transactionStarted = false;
//   try {
//     // Start transaction only if replica set is available
//     if (mongoose.connection.isReplicaSet) {
//       session.startTransaction();
//       transactionStarted = true;
//     }
//     const {
//       candidates,
//       exam,
//       startTime,
//       endTime,
//       status,
//       duration,
//       autoAssign = false,
//       creditType: requestedCreditType // Optional from req.body
//     } = req.body;
//     console.log("req.body------", req.body);

//     // Fetch all active credit types
//     const creditDocs = await Credit.find({ isDeleted: false }).session(transactionStarted ? session : null);

//     // Format credit data for response
//     const creditStatus = creditDocs.map(doc => ({
//       creditType: doc.creditType,
//       balance: doc.credits,
//       initialCredits: doc.initialCredits,
//       bonusPercentage: doc.bonusPercentage,
//       inrValue: doc.inrValue,
//       examAssignCount: doc.examAssignCount,
//       ...(doc.creditType === 'volume' && {
//         startDate: doc.startDate,
//         expiryDate: doc.expiryDate,
//         dailyDecay: doc.dailyDecay
//       })
//     }));

//     // Validate input
//     if (!Array.isArray(candidates) || candidates.length === 0) {
//       return res.status(400).json({
//         message: "Please select at least one candidate",
//         creditStatus
//       });
//     }
//     // Validate ObjectIds
//     if (!ObjectId.isValid(exam)) {
//       return res.status(400).json({
//         message: "Invalid exam ID",
//         creditStatus
//       });
//     }
//     const invalidCandidates = candidates.filter(id => !ObjectId.isValid(id));
//     if (invalidCandidates.length > 0) {
//       return res.status(400).json({
//         message: `Invalid candidate IDs: ${invalidCandidates.join(', ')}`,
//         creditStatus
//       });
//     }

//     // Select credit type
//     let selectedCredit = null;
//     const costPerCandidate = 1; // 1 credit per candidate for credit/volume
//     if (requestedCreditType) {
//       selectedCredit = creditDocs.find(doc => doc.creditType === requestedCreditType);
//       if (!selectedCredit) {
//         return res.status(400).json({
//           message: `No active credit account found for type: ${requestedCreditType}`,
//           creditStatus
//         });
//       }
//       if (selectedCredit.creditType === 'free') {
//         return res.status(400).json({
//           message: "Please upgrade to credit or volume to assign exams.",
//           creditStatus
//         });
//       }
//     } else {
//       // Prioritize volume, then credit
//       selectedCredit = creditDocs.find(doc => doc.creditType === 'volume') ||
//                       creditDocs.find(doc => doc.creditType === 'credit');
//       if (!selectedCredit) {
//         return res.status(400).json({
//           message: "No active credit or volume account available. Please add credits.",
//           creditStatus
//         });
//       }
//       if (selectedCredit.creditType === 'free') {
//         return res.status(400).json({
//           message: "Please upgrade to credit or volume to assign exams.",
//           creditStatus
//         });
//       }
//     }

//     const creditType = selectedCredit.creditType;
//     const creditId = selectedCredit._id;
//     const balance = selectedCredit.credits;

//     // Check for existing assignments
//     const existingAssignments = await CandidateExam.find(
//       { candidate: { $in: candidates.map(id => new ObjectId(id)) }, exam: new ObjectId(exam) },
//       { candidate: 1 }
//     ).session(transactionStarted ? session : null);

//     const existingCandidateIds = new Set(
//       existingAssignments.map((assignment) => assignment.candidate.toString())
//     );
//     const validCandidates = candidates.filter(
//       (candidateId) => !existingCandidateIds.has(candidateId.toString())
//     );

//     if (validCandidates.length === 0) {
//       return res.status(400).json({
//         message: "All provided candidates are already assigned to this exam.",
//         creditStatus
//       });
//     }

//     // Calculate credits needed for valid candidates
//     let selectedCandidates = validCandidates;
//     let required = validCandidates.length * costPerCandidate;

//     if (costPerCandidate > 0) {
//       const maxCandidates = Math.floor(balance / costPerCandidate);
//       if (balance < required) {
//         if (autoAssign && maxCandidates > 0) {
//           selectedCandidates = validCandidates.slice(0, maxCandidates);
//           required = selectedCandidates.length * costPerCandidate;
//         } else {
//           return res.status(400).json({
//             message: `Insufficient credits for ${creditType} type. You have ${balance} credits, ` +
//                      `which can only process ${maxCandidates} candidates. ` +
//                      `Please deselect ${validCandidates.length - maxCandidates} candidates or add more credits/volume.`,
//             creditStatus
//           });
//         }
//       }
//     }

//     // Create CandidateExam documents for valid candidates
//     const candidateExams = selectedCandidates.map((candidateId) => ({
//       candidate: new ObjectId(candidateId),
//       exam: new ObjectId(exam),
//       startTime: new Date(startTime),
//       examDuration: parseInt(duration, 10),
//       endTime: new Date(endTime),
//       status: status || "pending",
//       remainingTime: parseInt(duration, 10),
//       score: 0,
//       answers: [],
//       // createdBy: new ObjectId(userId), // Uncomment if needed
//     }));

//     // Bulk insert
//     const savedExams = await CandidateExam.insertMany(candidateExams, {
//       session: transactionStarted ? session : null,
//     });

//     // Deduct credits and increment assign count if applicable
//     if (required > 0) {
//       await Credit.findByIdAndUpdate(
//         creditId,
//         {
//           $inc: {
//             credits: -required,
//             examAssignCount: selectedCandidates.length,
//           },
//         },
//         { session: transactionStarted ? session : null }
//       );
//     }

//     // Commit transaction before sending response
//     if (transactionStarted) {
//       await session.commitTransaction();
//       transactionStarted = false;
//     }

//     // Prepare response with skipped candidates
//     const skippedCandidates = candidates.filter((candidateId) =>
//       existingCandidateIds.has(candidateId.toString())
//     );
//     return res.status(201).json({
//       message:
//         selectedCandidates.length < candidates.length
//           ? `Assigned to ${selectedCandidates.length} candidates. ` +
//             (skippedCandidates.length > 0
//               ? `Skipped ${skippedCandidates.length} candidates already assigned.`
//               : `Auto-deselected ${validCandidates.length - selectedCandidates.length} due to credits.`)
//           : "Assigned successfully",
//       data: savedExams,
//       skippedCandidates: skippedCandidates.length > 0 ? skippedCandidates : undefined,
//       creditStatus
//     });
//   } catch (err) {
//     if (transactionStarted) {
//       await session.abortTransaction();
//     }
//     console.error('Error in createCandidateExam:', err);
//     return res.status(400).json({
//       message: err.message || "An error occurred while assigning exams",
//       creditStatus: []
//     });
//   } finally {
//     session.endSession();
//   }
// };

// exports.createCandidateExam = async (req, res) => {
//   const session = await mongoose.startSession();
//   let transactionStarted = false;

//   try {
//     if (mongoose.connection.isReplicaSet) {
//       session.startTransaction();
//       transactionStarted = true;
//     }

//     const {
//       candidates,
//       exam,
//       startTime,
//       endTime,
//       status,
//       duration,
//       autoAssign = false,
//       // creditType: requestedCreditType // Optional from req.body
//     } = req.body;
//     console.log("req.body------", req.body);
//     const creditData = await Credit.findOne({ isDeleted: false });
//     const creditTypes = creditData.creditType;
//     // Validate input
//     if (!Array.isArray(candidates) || candidates.length === 0) {
//       const creditStatus = await getCreditData({
//         creditTypes,
//         fetchAll: true,
//         session: transactionStarted ? session : null,
//       });
//       return res.status(400).json({
//         message: "Please select at least one candidate",
//         creditStatus,
//       });
//     }
//     if (!exam || !startTime || !endTime) {
//       const creditStatus = await getCreditData({
//                 creditTypes,
//         fetchAll: true,
//         session: transactionStarted ? session : null,
//       });
//       return res.status(400).json({
//         message: "Exam, startTime, and endTime are required",
//         creditStatus,
//       });
//     }

//     // Validate ObjectIds
//     if (!ObjectId.isValid(exam)) {
//       const creditStatus = await getCreditData({
//                 creditTypes,

//         fetchAll: true,
//         session: transactionStarted ? session : null,
//       });
//       return res.status(400).json({
//         message: "Invalid exam ID",
//         creditStatus,
//       });
//     }
//     const invalidCandidates = candidates.filter((id) => !ObjectId.isValid(id));
//     if (invalidCandidates.length > 0) {
//       const creditStatus = await getCreditData({
//                 creditTypes,

//         fetchAll: true,
//         session: transactionStarted ? session : null,
//       });
//       return res.status(400).json({
//         message: `Invalid candidate IDs: ${invalidCandidates.join(", ")}`,
//         creditStatus,
//       });
//     }

//     // Fetch all active credit types with decay applied
//     const creditStatus = await getCreditData({
//               creditTypes,
//       fetchAll: true,
//       session: transactionStarted ? session : null,
//     });
//     if (!creditStatus || creditStatus.length === 0) {
//       return res.status(400).json({
//         message: "No active credit accounts available. Please add credits.",
//         creditStatus: [],
//       });
//     }

//     // Select credit type
//     let selectedCredit = null;
//     const costPerCandidate = 1; // 1 credit per candidate for credit/volume
//     if (creditTypes) {
//       selectedCredit = creditStatus.find(
//         (doc) => doc.creditType === creditTypes
//       );
//       if (!selectedCredit) {
//         return res.status(400).json({
//           message: `No active credit account found for type: ${creditTypes}`,
//           creditStatus,
//         });
//       }
//       if (selectedCredit.creditType === "free") {
//         return res.status(400).json({
//           message: "Please upgrade to credit or volume to assign exams.",
//           creditStatus,
//         });
//       }
//     } else {
//       // Prioritize volume, then credit
//       selectedCredit =
//         creditStatus.find((doc) => doc.creditType === "volume") ||
//         creditStatus.find((doc) => doc.creditType === "credit");
//       if (!selectedCredit) {
//         return res.status(400).json({
//           message:
//             "No active credit or volume account available. Please add credits.",
//           creditStatus,
//         });
//       }
//       if (selectedCredit.creditType === "free") {
//         return res.status(400).json({
//           message: "Please upgrade to credit or volume to assign exams.",
//           creditStatus,
//         });
//       }
//     }
//     const creditType = selectedCredit.creditType;
//     const creditId = selectedCredit.creditId;
//     const balance = selectedCredit.balance;

//     // Calculate maximum allowed candidates based on credit type
//     let maxCandidates = 0;
//     let allowsOverAssignment = false;

//     if (creditType === 'volume') {
//       // Volume credits: balance + 30% extra
//       const extraAllowance = Math.floor(balance * 0.3);
//       maxCandidates = balance + extraAllowance;
//       allowsOverAssignment = true;
//     } else {
//       // Regular credits: strict limit
//       maxCandidates = Math.floor(balance / costPerCandidate);
//       allowsOverAssignment = false;
//     }

//     // Check for existing assignments
//     const existingAssignments = await CandidateExam.find(
//       {
//         candidate: { $in: candidates.map((id) => new ObjectId(id)) },
//         exam: new ObjectId(exam),
//       },
//       { candidate: 1 }
//     ).session(transactionStarted ? session : null);

//     const existingCandidateIds = new Set(
//       existingAssignments.map((assignment) => assignment.candidate.toString())
//     );
//     const validCandidates = candidates.filter(
//       (candidateId) => !existingCandidateIds.has(candidateId.toString())
//     );

//     if (validCandidates.length === 0) {
//       return res.status(400).json({
//         message: "All provided candidates are already assigned to this exam.",
//         creditStatus,
//       });
//     }

//     // Calculate credits needed and handle assignment limits
//     let selectedCandidates = validCandidates;
//     let requiredCredits = validCandidates.length;

//     if (costPerCandidate > 0) {
//       const maxCandidates = Math.floor(balance / costPerCandidate);
//       if (balance < required) {
//         if (autoAssign && maxCandidates > 0) {
//           selectedCandidates = validCandidates.slice(0, maxCandidates);
//           required = selectedCandidates.length * costPerCandidate;
//         } else {
//           return res.status(400).json({
//             message:
//               `Insufficient credits for ${creditType} type. You have ${balance} credits, ` +
//               `which can only process ${maxCandidates} candidates. ` +
//               `Please deselect ${
//                 validCandidates.length - maxCandidates
//               } candidates or add more credits/volume.`,
//             creditStatus,
//           });
//         }
//       }
//     }

//     // Create CandidateExam documents
//     const candidateExams = selectedCandidates.map((candidateId) => ({
//       candidate: new ObjectId(candidateId),
//       exam: new ObjectId(exam),
//       startTime: new Date(startTime),
//       examDuration: parseInt(duration, 10),
//       endTime: new Date(endTime),
//       status: status || "pending",
//       remainingTime: parseInt(duration, 10),
//       score: 0,
//       answers: [],
//     }));

//     // Bulk insert
//     const savedExams = await CandidateExam.insertMany(candidateExams, {
//       session: transactionStarted ? session : null,
//     });

//     // Deduct credits (only actual balance for volume credits, no deduction for extra allowance)
//     if (requiredCredits > 0) {
//       const creditsToDeduct = Math.min(requiredCredits, balance); // Don't deduct more than available balance

//       await Credit.findByIdAndUpdate(
//         creditId,
//         {
//           $inc: {
//             credits: -creditsToDeduct,
//             examAssignCount: selectedCandidates.length,
//           },
//         },
//         { session: transactionStarted ? session : null }
//       );
//     }

//     // Commit transaction
//     if (transactionStarted) {
//       await session.commitTransaction();
//       transactionStarted = false;
//     }

//     // Prepare response
//     const skippedCandidates = candidates.filter((candidateId) =>
//       existingCandidateIds.has(candidateId.toString())
//     );

//     return res.status(201).json({
//       message:
//         selectedCandidates.length < candidates.length
//           ? `Assigned to ${selectedCandidates.length} candidates. ` +
//             (skippedCandidates.length > 0
//               ? `Skipped ${skippedCandidates.length} candidates already assigned.`
//               : `Auto-deselected ${
//                   validCandidates.length - selectedCandidates.length
//                 } due to credits.`)
//           : "Assigned successfully",
//       data: savedExams,
//       skippedCandidates:
//         skippedCandidates.length > 0 ? skippedCandidates : undefined,
//       creditStatus,
//     });
//   } catch (err) {
//     if (transactionStarted) {
//       await session.abortTransaction();
//     }
//     console.error("Error in createCandidateExam:", err);
//     return res.status(400).json({
//       message: err.message || "An error occurred while assigning exams",
//       creditStatus: [],
//     });
//   } finally {
//     session.endSession();
//   }
// };

// exports.createCandidateExam = async (req, res) => {
//   const session = await mongoose.startSession();
//   let transactionStarted = false;

//   try {
//     if (mongoose.connection.isReplicaSet) {
//       session.startTransaction();
//       transactionStarted = true;
//     }

//     const {
//       candidates,
//       exam,
//       startTime,
//       endTime,
//       status,
//       duration,
//       remainingTime,
//       autoAssign = false,
//     } = req.body;
//     const creditData = await Credit.findOne({ isDeleted: false });
//     const creditTypes = creditData.creditType;
//     // Validate input
//     if (!Array.isArray(candidates) || candidates.length === 0) {
//       const creditStatus = await getCreditData({
//         creditTypes,
//         fetchAll: true,
//         session: transactionStarted ? session : null,
//       });
//       return res.status(400).json({
//         message: "Please select at least one candidate",
//         creditStatus,
//       });
//     }
//     if (!exam || !startTime || !endTime) {
//       const creditStatus = await getCreditData({
//         creditTypes,
//         fetchAll: true,
//         session: transactionStarted ? session : null,
//       });
//       return res.status(400).json({
//         message: "Exam, startTime, and endTime are required",
//         creditStatus,
//       });
//     }

//     // Validate ObjectIds
//     if (!ObjectId.isValid(exam)) {
//       const creditStatus = await getCreditData({
//         creditTypes,

//         fetchAll: true,
//         session: transactionStarted ? session : null,
//       });
//       return res.status(400).json({
//         message: "Invalid exam ID",
//         creditStatus,
//       });
//     }
//     const invalidCandidates = candidates.filter((id) => !ObjectId.isValid(id));
//     if (invalidCandidates.length > 0) {
//       const creditStatus = await getCreditData({
//         creditTypes,

//         fetchAll: true,
//         session: transactionStarted ? session : null,
//       });
//       return res.status(400).json({
//         message: `Invalid candidate IDs: ${invalidCandidates.join(", ")}`,
//         creditStatus,
//       });
//     }

//     // Fetch all active credit types with decay applied
//     const creditStatus = await getCreditData({
//       creditTypes,
//       fetchAll: true,
//       session: transactionStarted ? session : null,
//     });
//     if (!creditStatus || creditStatus.length === 0) {
//       return res.status(400).json({
//         message: "No active credit accounts available. Please add credits.",
//         creditStatus: [],
//       });
//     }

//     // Select credit type
//     let selectedCredit = null;
//     const costPerCandidate = 1; // 1 credit per candidate for credit/volume
//     if (creditTypes) {
//       selectedCredit = creditStatus.find(
//         (doc) => doc.creditType === creditTypes
//       );
//       if (!selectedCredit) {
//         return res.status(400).json({
//           message: `No active credit account found for type: ${creditTypes}`,
//           creditStatus,
//         });
//       }
//       if (selectedCredit.creditType === "free") {
//         return res.status(400).json({
//           message: "Please upgrade to credit or volume to assign exams.",
//           creditStatus,
//         });
//       }
//     } else {
//       // Prioritize volume, then credit
//       selectedCredit =
//         creditStatus.find((doc) => doc.creditType === "volume") ||
//         creditStatus.find((doc) => doc.creditType === "credit");
//       if (!selectedCredit) {
//         return res.status(400).json({
//           message:
//             "No active credit or volume account available. Please add credits.",
//           creditStatus,
//         });
//       }
//       if (selectedCredit.creditType === "free") {
//         return res.status(400).json({
//           message: "Please upgrade to credit or volume to assign exams.",
//           creditStatus,
//         });
//       }
//     }
//     const creditType = selectedCredit.creditType;
//     const creditId = selectedCredit.creditId;
//     const balance = selectedCredit.balance;

//     // Calculate maximum allowed candidates based on credit type
//     let maxCandidates = 0;
//     let allowsOverAssignment = false;

//     if (creditType === 'volume') {
//       // Volume credits: balance + 30% extra
//       const extraAllowance = Math.floor(balance * 0.3);
//       maxCandidates = balance + extraAllowance;
//       allowsOverAssignment = true;
//     } else {
//       // Regular credits: strict limit
//       maxCandidates = Math.floor(balance / costPerCandidate);
//       allowsOverAssignment = false;
//     }

//     // Check for existing assignments
//     const existingAssignments = await CandidateExam.find(
//       {
//         candidate: { $in: candidates.map((id) => new ObjectId(id)) },
//         exam: new ObjectId(exam),
//       },
//       { candidate: 1 }
//     ).session(transactionStarted ? session : null);

//     const existingCandidateIds = new Set(
//       existingAssignments.map((assignment) => assignment.candidate.toString())
//     );
//     const validCandidates = candidates.filter(
//       (candidateId) => !existingCandidateIds.has(candidateId.toString())
//     );

//     if (validCandidates.length === 0) {
//       return res.status(400).json({
//         message: "All provided candidates are already assigned to this exam.",
//         creditStatus,
//       });
//     }

//     // Calculate credits needed and handle assignment limits
//     let selectedCandidates = validCandidates;
//     let requiredCredits = validCandidates.length * costPerCandidate;

//     if (requiredCredits > balance) {
//       if (allowsOverAssignment && requiredCredits <= maxCandidates * costPerCandidate) {
//         // For volume, allow over-assignment up to maxCandidates
//       } else {
//         const availableCandidates = Math.floor(balance / costPerCandidate);
//         if (autoAssign && availableCandidates > 0) {
//           selectedCandidates = validCandidates.slice(0, availableCandidates);
//           requiredCredits = selectedCandidates.length * costPerCandidate;
//         } else {
//           return res.status(400).json({
//             message:
//               `Insufficient credits for ${creditType} type. You have ${balance} credits, ` +
//               `which can only process ${availableCandidates} candidates. ` +
//               `Please deselect ${validCandidates.length - availableCandidates
//               } candidates or add more credits/volume.`,
//             creditStatus,
//           });
//         }
//       }
//     }

//     // Create CandidateExam documents
//     const candidateExams = selectedCandidates.map((candidateId) => ({
//       candidate: new ObjectId(candidateId),
//       exam: new ObjectId(exam),
//       startTime: new Date(startTime),
//       examDuration: parseInt(duration, 10),
//       endTime: new Date(endTime),
//       status: status || "pending",
//       remainingTime: parseInt(remainingTime, 10) || parseInt(duration, 10) * 60,
//       score: 0,
//       answers: [],
//     }));

//     // Bulk insert
//     const savedExams = await CandidateExam.insertMany(candidateExams, {
//       session: transactionStarted ? session : null,
//     });

//     // Deduct credits (only actual balance for volume credits, no deduction for extra allowance)
//     if (requiredCredits > 0) {
//       const creditsToDeduct = Math.min(requiredCredits, balance); // Don't deduct more than available balance

//       await Credit.findByIdAndUpdate(
//         creditId,
//         {
//           $inc: {
//             credits: -creditsToDeduct,
//             examAssignCount: selectedCandidates.length,
//           },
//         },
//         { session: transactionStarted ? session : null }
//       );
//     }

//     // Commit transaction
//     if (transactionStarted) {
//       await session.commitTransaction();
//       transactionStarted = false;
//     }

//     // Prepare response
//     const skippedCandidates = candidates.filter((candidateId) =>
//       existingCandidateIds.has(candidateId.toString())
//     );

//     return res.status(201).json({
//       message:
//         selectedCandidates.length < candidates.length
//           ? `Assigned to ${selectedCandidates.length} candidates. ` +
//           (skippedCandidates.length > 0
//             ? `Skipped ${skippedCandidates.length} candidates already assigned.`
//             : `Auto-deselected ${validCandidates.length - selectedCandidates.length
//             } due to credits.`)
//           : "Assigned successfully",
//       data: savedExams,
//       skippedCandidates: skippedCandidates.length > 0 ? skippedCandidates : undefined,
//       creditStatus,
//       creditUsage: {
//         assigned: selectedCandidates.length,
//         creditsUsed: Math.min(requiredCredits, balance),
//         creditsRemaining: balance - Math.min(requiredCredits, balance),
//         overAssignmentUsed: allowsOverAssignment ? Math.max(0, requiredCredits - balance) : 0
//       }
//     });
//   } catch (err) {
//     if (transactionStarted) {
//       await session.abortTransaction();
//     }
//     console.error('Error in createCandidateExam:', err);
//     return res.status(400).json({
//       message: err.message || "An error occurred while assigning exams",
//       creditStatus: [],
//     });
//   } finally {
//     session.endSession();
//   }
// };



exports.createCandidateExam = async (req, res) => {
  const session = await mongoose.startSession();
  let transactionStarted = false;

  try {
    if (mongoose.connection.isReplicaSet) {
      session.startTransaction();
      transactionStarted = true;
    }

    const {
      candidates,
      exam,
      examTitle,
      startTime,
      endTime,
      status,
      duration,
      remainingTime,
      autoAssign = false,
    } = req.body;

    console.log("req.body --819--", req.body);

    const creditData = await Credit.findOne({ isDeleted: false });
    const creditTypes = creditData.creditType;
    // Validate input
    if (!Array.isArray(candidates) || candidates.length === 0) {
      const creditStatus = await getCreditData({
        creditTypes,
        fetchAll: true,
        session: transactionStarted ? session : null,
      });
      return res.status(400).json({
        message: "Please select at least one candidate",
        creditStatus,
      });
    }
    if (!exam || !startTime || !endTime) {
      const creditStatus = await getCreditData({
        creditTypes,
        fetchAll: true,
        session: transactionStarted ? session : null,
      });
      return res.status(400).json({
        message: "Exam, startTime, and endTime are required",
        creditStatus,
      });
    }

    // Validate ObjectIds
    if (!ObjectId.isValid(exam)) {
      const creditStatus = await getCreditData({
        creditTypes,

        fetchAll: true,
        session: transactionStarted ? session : null,
      });
      return res.status(400).json({
        message: "Invalid exam ID",
        creditStatus,
      });
    }
    const invalidCandidates = candidates.filter((id) => !ObjectId.isValid(id));
    if (invalidCandidates.length > 0) {
      const creditStatus = await getCreditData({
        creditTypes,

        fetchAll: true,
        session: transactionStarted ? session : null,
      });
      return res.status(400).json({
        message: `Invalid candidate IDs: ${invalidCandidates.join(", ")}`,
        creditStatus,
      });
    }

    // Fetch all active credit types with decay applied
    const creditStatus = await getCreditData({
      creditTypes,
      fetchAll: true,
      session: transactionStarted ? session : null,
    });
    if (!creditStatus || creditStatus.length === 0) {
      return res.status(400).json({
        message: "No active credit accounts available. Please add credits.",
        creditStatus: [],
      });
    }

    // Select credit type
    let selectedCredit = null;
    const costPerCandidate = 1; // 1 credit per candidate for credit/volume
    if (creditTypes) {
      selectedCredit = creditStatus.find(
        (doc) => doc.creditType === creditTypes
      );
      if (!selectedCredit) {
        return res.status(400).json({
          message: `No active credit account found for type: ${creditTypes}`,
          creditStatus,
        });
      }
      if (selectedCredit.creditType === "free") {
        return res.status(400).json({
          message: "Please upgrade to credit or volume to assign exams.",
          creditStatus,
        });
      }
    } else {
      // Prioritize volume, then credit
      selectedCredit =
        creditStatus.find((doc) => doc.creditType === "volume") ||
        creditStatus.find((doc) => doc.creditType === "credit");
      if (!selectedCredit) {
        return res.status(400).json({
          message:
            "No active credit or volume account available. Please add credits.",
          creditStatus,
        });
      }
      if (selectedCredit.creditType === "free") {
        return res.status(400).json({
          message: "Please upgrade to credit or volume to assign exams.",
          creditStatus,
        });
      }
    }
    const creditType = selectedCredit.creditType;
    const creditId = selectedCredit.creditId;
    const balance = selectedCredit.balance;

    // Calculate maximum allowed candidates based on credit type
    let maxCandidates = 0;
    let allowsOverAssignment = false;

    if (creditType === 'volume') {
      // Volume credits: balance + 30% extra
      const extraAllowance = Math.floor(balance * 0.3);
      maxCandidates = balance + extraAllowance;
      allowsOverAssignment = true;
    } else {
      // Regular credits: strict limit
      maxCandidates = Math.floor(balance / costPerCandidate);
      allowsOverAssignment = false;
    }

    // Check for existing assignments
    const existingAssignments = await CandidateExam.find(
      {
        candidate: { $in: candidates.map((id) => new ObjectId(id)) },
        exam: new ObjectId(exam),
      },
      { candidate: 1 }
    ).session(transactionStarted ? session : null);

    const existingCandidateIds = new Set(
      existingAssignments.map((assignment) => assignment.candidate.toString())
    );
    const validCandidates = candidates.filter(
      (candidateId) => !existingCandidateIds.has(candidateId.toString())
    );

    if (validCandidates.length === 0) {
      return res.status(400).json({
        message: "All provided candidates are already assigned to this exam.",
        creditStatus,
      });
    }

    // Calculate credits needed and handle assignment limits
    let selectedCandidates = validCandidates;
    let requiredCredits = validCandidates.length * costPerCandidate;

    if (requiredCredits > balance) {
      if (allowsOverAssignment && requiredCredits <= maxCandidates * costPerCandidate) {
        // For volume, allow over-assignment up to maxCandidates
      } else {
        const availableCandidates = Math.floor(balance / costPerCandidate);
        if (autoAssign && availableCandidates > 0) {
          selectedCandidates = validCandidates.slice(0, availableCandidates);
          requiredCredits = selectedCandidates.length * costPerCandidate;
        } else {
          return res.status(400).json({
            message:
              `Insufficient credits for ${creditType} type. You have ${balance} credits, ` +
              `which can only process ${availableCandidates} candidates. ` +
              `Please deselect ${validCandidates.length - availableCandidates
              } candidates or add more credits/volume.`,
            creditStatus,
          });
        }
      }
    }

    // Create CandidateExam documents
    const candidateExams = selectedCandidates.map((candidateId) => ({
      candidate: new ObjectId(candidateId),
      exam: new ObjectId(exam),
      startTime: new Date(startTime),
      title: examTitle,
      examDuration: parseInt(duration, 10),
      endTime: new Date(endTime),
      status: status || "pending",
      remainingTime: parseInt(remainingTime, 10) || parseInt(duration, 10) * 60,
      score: 0,
      answers: [],
    }));

    // Bulk insert
    const savedExams = await CandidateExam.insertMany(candidateExams, {
      session: transactionStarted ? session : null,
    });

    // Deduct credits (only actual balance for volume credits, no deduction for extra allowance)
    if (requiredCredits > 0) {
      const creditsToDeduct = Math.min(requiredCredits, balance); // Don't deduct more than available balance

      await Credit.findByIdAndUpdate(
        creditId,
        {
          $inc: {
            credits: -creditsToDeduct,
            examAssignCount: selectedCandidates.length,
          },
        },
        { session: transactionStarted ? session : null }
      );
    }

    // Commit transaction
    if (transactionStarted) {
      await session.commitTransaction();
      transactionStarted = false;
    }

    // Fetch candidate details for emails (name and email)
    // const candidateDetails = await CandidateExam.find({
    //   _id: { $in: selectedCandidates.map(id => new ObjectId(id)) }
    // }).select('name email').session(transactionStarted ? session : null);


    // console.log("candidateDetails---", candidateDetails)


    // const candidateMap = new Map(candidateDetails.map(c => [c._id.toString(), c]));

    // ✅ Fetch candidate details correctly from Candidate collection
    const candidateDetails = await candidateModel.find({
      _id: { $in: selectedCandidates.map(id => new ObjectId(id)) },
    }).select("name email");

    console.log("✅ candidateDetails:", candidateDetails);

    const candidateMap = new Map(candidateDetails.map(c => [c._id.toString(), c]));



    // Send emails to assigned candidates
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER || 'your-email@example.com',
        pass: process.env.EMAIL_PASS || 'your-email-password'
      }
    });

    const emailPromises = savedExams.map(async (savedExam) => {
      const candidateId = savedExam.candidate.toString();
      const candidate = candidateMap.get(candidateId);
      if (!candidate) return; // Skip if not found

      // i2i Industry Private Limited
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'no-reply@i2iindustry.com',
        to: candidate.email,
        subject: 'Exam Assignment Notification - i2i Industry Private Limited',
        html: `
          <html>
            <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
                <tr>
                  <td style="background-color: #4CAF50; padding: 20px; text-align: center; color: white;">
                    <h1 style="margin: 0;">Exam Assigned - i2i Industry Private Limited</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px;">
                    <p>Dear ${candidate.name},</p>
                    <p>You have been assigned a new exam. Please review the details below and prepare accordingly.</p>
                    <h2 style="color: #4CAF50;">Exam Details:</h2>
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr style="background-color: #f2f2f2;">
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Exam Name:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${examTitle}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Start Time:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${new Date(startTime).toLocaleString()}</td>
                      </tr>
                      <tr style="background-color: #f2f2f2;">
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>End Time:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${new Date(endTime).toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Duration:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${duration} minutes</td>
                      </tr>
                      <tr style="background-color: #f2f2f2;">
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Status:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${status || 'pending'}</td>
                      </tr>
                       <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Login Here:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;"><a href="https://cbt.excob.com">cbt.excob.com</a></td>
                    </tr>
                    </table>
                    <p style="margin-top: 20px;">Log in to your account to access the exam at the scheduled time.</p>
                    <p>If you have any questions, contact our support team.</p>
                    <p>Best regards,<br>i2i Industry Private Limited Team<br><a href="https://i2iindustry.com">i2iindustry.com</a></p>
                    <img src="cid:company-stamp" alt="i2i Industry Private Limited Stamp" style="display: block; margin: 20px auto; max-width: 200px; height: auto;" />
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f2f2f2; padding: 10px; text-align: center; font-size: 12px; color: #777;">
                    &copy; ${new Date().getFullYear()} i2i Industry Private Limited. All rights reserved.
                  </td>
                </tr>
              </table>
            </body>
          </html>
        `,
        attachments: [
          {
            filename: 'cxcob.jpeg',
            path: path.join(process.cwd(), 'public', 'cxcob.jpeg'),
            cid: 'company-stamp'  // Referenced in HTML img src
          }
        ]
      };

      await transporter.sendMail(mailOptions);
      console.log(`📧 Exam assignment email sent to ${candidate.email}`);
    });

    await Promise.all(emailPromises); // Send all emails asynchronously

    // Prepare response
    const skippedCandidates = candidates.filter((candidateId) =>
      existingCandidateIds.has(candidateId.toString())
    );

    return res.status(201).json({
      message:
        selectedCandidates.length < candidates.length
          ? `Assigned to ${selectedCandidates.length} candidates. ` +
          (skippedCandidates.length > 0
            ? `Skipped ${skippedCandidates.length} candidates already assigned.`
            : `Auto-deselected ${validCandidates.length - selectedCandidates.length
            } due to credits.`)
          : "Assigned successfully",
      data: savedExams,
      skippedCandidates: skippedCandidates.length > 0 ? skippedCandidates : undefined,
      creditStatus,
      creditUsage: {
        assigned: selectedCandidates.length,
        creditsUsed: Math.min(requiredCredits, balance),
        creditsRemaining: balance - Math.min(requiredCredits, balance),
        overAssignmentUsed: allowsOverAssignment ? Math.max(0, requiredCredits - balance) : 0
      }
    });
  } catch (err) {
    if (transactionStarted) {
      await session.abortTransaction();
    }
    console.error('Error in createCandidateExam:', err);
    return res.status(400).json({
      message: err.message || "An error occurred while assigning exams",
      creditStatus: [],
    });
  } finally {
    session.endSession();
  }
};

exports.getExamByCandidateIdExamId = async (req, res) => {
  const candidate = req.params.candidate;
  const exam = req.params.exam;



  // console.log("candidate,exam-- ", candidate, exam);
  try {
    const checkexamforcandiate = await CandidateExam.findOne({
      candidate,
      exam,
    });



    // console.log("checkexamforcandiate----- ", checkexamforcandiate);

    if (!checkexamforcandiate) {
      res.status(400).json({ status: false, message: "Exam not found" });
    }
    if (checkexamforcandiate.status == "completed") {
      return res.status(404).json({ message: "you Completed this exam" });
    }
    if (checkexamforcandiate.status == "disqualified") {
      return res
        .status(404)
        .json({ message: "you are disqualified form this exam" });
    }
    if (checkexamforcandiate.isPublished) {
      return res.status(404).json({ message: "Result published successfully. The exam has been deactivated." });
    }
    if (checkexamforcandiate.status == "canceled") {
      return res.status(404).json({ message: "you are Exam is cancled" });
    }

    const data = await examBuilderModel.findOne({ _id: exam });
    res.json(data);
  } catch (err) {
    console.error("Error in getAllCandidateExam:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.getAllCandidateExam = async (req, res) => {
  try {
    const data = await CandidateExam.aggregate([
      // Lookup Candidate
      {
        $lookup: {
          from: "candidates", // collection name in MongoDB
          localField: "candidate",
          foreignField: "_id",
          as: "candidate",
        },
      },
      { $unwind: "$candidate" },

      // Lookup Exam
      {
        $lookup: {
          from: "exams", // collection name in MongoDB
          localField: "exam",
          foreignField: "_id",
          as: "exam",
        },
      },
      { $unwind: "$exam" },

      // Lookup Admin (createdBy) if needed
      {
        $lookup: {
          from: "admins",
          localField: "createdBy",
          foreignField: "_id",
          as: "createdBy",
        },
      },
      {
        $unwind: {
          path: "$createdBy",
          preserveNullAndEmptyArrays: true, // in case createdBy is optional
        },
      },

      // Project: Exclude unwanted fields
      {
        $project: {
          "candidate.permissions": 0,
          "candidate.password": 0,
          "candidate.__v": 0,

          "exam.sections.questions.correctAnswer": 0,
          "exam.sections.questions.correctAnswers": 0,
          "exam.__v": 0,

          "createdBy.password": 0,
          "createdBy.__v": 0,

          __v: 0,
        },
      },
    ]);

    res.json(data);
  } catch (err) {
    console.error("Error in getAllCandidateExam:", err);
    res.status(500).json({ error: err.message });
  }
};

// exports.getCandidateExamById = async (req, res) => {
//   try {
//     const candidateId = new mongoose.Types.ObjectId(req.params.id);
//     const data = await CandidateExam.aggregate([
//       // Match candidate
//       { $match: { candidate: candidateId } },

//       // Lookup Exam
//       {
//         $lookup: {
//           from: "exams",
//           localField: "exam",
//           foreignField: "_id",
//           as: "exam",
//         },
//       },
//       { $unwind: "$exam" },

//       // Exclude unwanted exam fields
//       {
//         $project: {
//           status: 1,
//           startTime: 1,
//           endTime: 1,
//           score: 1,
//           answers: 1,
//           createdAt: 1,

//           "exam._id": 1,
//           "exam.title": 1,
//           "exam.isPublished":1,
//           "exam.description": 1,
//           "exam.duration": 1,
//           "exam.subject": 1,
//           "exam.startDate": 1,
//           "exam.endDate": 1,
//           "exam.startTime": 1,
//           "exam.timeRemaining": 1,
//           "exam.status": 1,
//           "exam.sections.id": 1,
//           "exam.sections.title": 1,
//           "exam.sections.randomize": 1,
//           "exam.sections.timeLimit": 1,
//           "exam.sections.questions.id": 1,
//           "exam.sections.questions.type": 1,
//           "exam.sections.questions.question": 1,
//           "exam.sections.questions.options": 1,
//         },
//       },

//       // Group exams by status
//       {
//         $group: { 
//           _id: "$status",
//           exams: { $push: "$$ROOT" },
//           count: { $sum: 1 },
//         },
//       },

//       // Rename fields for frontend clarity
//       {
//         $project: {
//           _id: 0,
//           status: "$_id",
//           count: 1,
//           exams: 1,
//         },
//       },

//       // Sort statuses in order (optional)
//       {
//         $addFields: {
//           sortOrder: {
//             $switch: {
//               branches: [
//                 { case: { $eq: ["$status", "pending"] }, then: 1 },
//                 { case: { $eq: ["$status", "in-progress"] }, then: 2 },
//                 { case: { $eq: ["$status", "completed"] }, then: 3 },
//                 { case: { $eq: ["$status", "disqualified"] }, then: 4 },
//               ],
//               default: 5,
//             },
//           },
//         },
//       },
//       { $sort: { sortOrder: 1 } },
//     ]);
//     // console.log("data---", data);

//     res.json(data);
//   } catch (err) {
//     console.error("Error in getExamsByCandidate:", err);
//     res.status(500).json({ error: err.message });
//   }
// };


exports.getCandidateExamById = async (req, res) => {
  try {
    const candidateId = new mongoose.Types.ObjectId(req.params.id);

    const data = await CandidateExam.aggregate([
      // Match candidate
      { $match: { candidate: candidateId } },

      // Lookup Exam
      {
        $lookup: {
          from: "exams",
          localField: "exam",
          foreignField: "_id",
          as: "exam",
        },
      },
      { $unwind: "$exam" },

      // Conditionally project answers based on isPublished
      {
        $addFields: {
          includeAnswers: {
            $cond: {
              if: { $eq: ["$exam.isPublished", true] },
              then: true,
              else: false,
            },
          },
        },
      },

      // Final projection with conditional inclusion
      {
        $project: {
          status: 1,
          startTime: 1,
          endTime: 1,
          score: 1,
          createdAt: 1,
          answers: {
            $cond: {
              if: "$includeAnswers",
              then: "$answers",
              else: "$$REMOVE",
            },
          },

          "exam._id": 1,
          "exam.title": 1,
          "exam.description": 1,
          "exam.duration": 1,
          "exam.subject": 1,
          "exam.startDate": 1,
          "exam.endDate": 1,
          "exam.startTime": 1,
          "exam.timeRemaining": 1,
          "exam.status": 1,
          "exam.isPublished": 1,
          "exam.sections.id": 1,
          "exam.sections.title": 1,
          "exam.sections.randomize": 1,
          "exam.sections.timeLimit": 1,
          "exam.sections.questions.id": 1,
          "exam.sections.questions.type": 1,
          "exam.sections.questions.question": 1,
          "exam.sections.questions.options": 1,
        },
      },

      // Group exams by status
      {
        $group: {
          _id: "$status",
          exams: { $push: "$$ROOT" },
          count: { $sum: 1 },
        },
      },

      // Rename fields for frontend clarity
      {
        $project: {
          _id: 0,
          status: "$_id",
          count: 1,
          exams: 1,
        },
      },

      // Sort statuses in order
      {
        $addFields: {
          sortOrder: {
            $switch: {
              branches: [
                { case: { $eq: ["$status", "pending"] }, then: 1 },
                { case: { $eq: ["$status", "in-progress"] }, then: 2 },
                { case: { $eq: ["$status", "completed"] }, then: 3 },
                { case: { $eq: ["$status", "disqualified"] }, then: 4 },
              ],
              default: 5,
            },
          },
        },
      },
      { $sort: { sortOrder: 1 } },
    ]);

    res.json(data);
  } catch (err) {
    console.error("Error in getCandidateExamById:", err);
    res.status(500).json({ error: err.message });
  }
};


exports.updateCandidateExam = async (req, res) => {
  try {
    const updated = await CandidateExam.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.deleteExamCandidate = async (req, res) => {
  try {
    const deleted = await CandidateExam.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// exports.submitExam = async (req, res) => {
//   try {
//     const {
//       candidate: candidateId,
//       exam: examId,
//       startTime,
//       endTime,
//       status,
//       remainingTime,
//       examDuration,
//       violations,
//       answers, // [{ questionId, answer?, multiAnswer? }]
//     } = req.body;

//     if (!Array.isArray(answers)) {
//       return res
//         .status(400)
//         .json({ success: false, message: "answers must be an array" });
//     }
//     const candidateExam = await CandidateExam.findOne({
//       exam: examId,
//       candidate: candidateId,
//     });
//     if (!candidateExam) {
//       return res
//         .status(404)
//         .json({ message: "Candidate exam record not found" });
//     }
//     if (candidateExam.status === "completed") {
//       return res
//         .status(400)
//         .json({ message: "You already completed this exam" });
//     }
//     if (candidateExam.status === "disqualified") {
//       return res
//         .status(400)
//         .json({ message: "You are disqualified from this exam" });
//     }
//     if (candidateExam.status === "canceled") {
//       return res.status(400).json({ message: "Your exam is canceled" });
//     }
//     // if (candidateExam.remainingTime === "0") {
//     //   return res.status(400).json({ message: "Exam time Ended" });
//     // }
//     // console.log("candidateExam.remainingTime--", candidateExam.remainingTime)

//     let totalScore = 0;
//     const answersToSave = [];
//     const answersForResponse = [];

//     await Promise.all(
//       answers.map(async (elem) => {
//         const questionDetails = await questionModel.findById(elem.questionId);

//         const correctIsArray =
//           Array.isArray(questionDetails?.correctAnswers) &&
//           questionDetails?.correctAnswers.length > 0;
//         const correctArray = correctIsArray
//           ? questionDetails?.correctAnswers
//           : null;
//         const correctSingle = !correctIsArray
//           ? questionDetails?.correctAnswer
//           : null;

//         let isCorrect = false;

//         if (correctArray) {
//           if (Array.isArray(elem.multiAnswer) && elem.multiAnswer.length) {
//             const a = correctArray.map(String).sort();
//             const b = elem.multiAnswer.map(String).sort();
//             isCorrect = a.length === b.length && a.every((v, i) => v === b[i]);
//           } else if (elem.answer !== undefined) {
//             isCorrect = correctArray.includes(elem.answer);
//           }
//         } else {
//           if (elem.answer !== undefined) {
//             isCorrect = String(correctSingle) === String(elem.answer);
//           }
//         }

//         if (isCorrect) totalScore += 1;

//         const saveObj = {
//           questionId: elem.questionId,
//           question: questionDetails
//             ? questionDetails.questionText
//             : "Question not found",
//           answer: elem.answer || "",
//           multianswer: Array.isArray(elem.multiAnswer) ? elem.multiAnswer : [],
//           isCorrect,
//         };

//         const respObj = {
//           questionId: elem.questionId,
//           question: saveObj.question,
//           submittedAnswer: saveObj.answer,
//           multiSubmittedAnswer: saveObj.multianswer,
//           correctAnswer: correctArray ?? correctSingle ?? null,
//           isCorrect,
//         };

//         answersToSave.push(saveObj);
//         answersForResponse.push(respObj);
//       })
//     );

//     candidateExam.answers = answersToSave;
//     candidateExam.startTime = startTime
//       ? new Date(startTime)
//       : candidateExam.startTime;
//     candidateExam.endTime = endTime ? new Date(endTime) : candidateExam.endTime;
//     candidateExam.status = status;
//     candidateExam.remainingTime = remainingTime;
//     candidateExam.examDuration = examDuration || candidateExam.examDuration;
//     candidateExam.score = totalScore;
//     candidateExam.violations = violations || candidateExam.violations;

//     await candidateExam.save();

//     return res.status(200).json({
//       success: true,
//       message: "Exam submitted successfully",
//       candidateExam: {
//         examId: candidateExam.exam,
//         candidateId: candidateExam.candidate,
//         status: candidateExam.status,
//         score: candidateExam.score,
//         remainingTime: candidateExam.remainingTime,
//         answers: answersForResponse,
//       },
//     });
//   } catch (err) {
//     console.error("Error submitting exam:", err);
//     return res
//       .status(500)
//       .json({ success: false, message: "Server error", error: err.message });
//   }
// };





exports.submitExam = async (req, res) => {
  try {
    const {
      candidate: candidateId,
      exam: examId,
      startTime,
      endTime,
      status,
      remainingTime,
      examDuration,
      violations,
      answers, // [{ questionId, question, answer?, multiAnswer? }]
    } = req.body;

    console.log("req.body----------", req.body)

    // console.log("submitExam req.body--", req.body);
    if (!Array.isArray(answers)) {
      return res
        .status(400)
        .json({ success: false, message: "answers must be an array" });
    }

    // Find candidate exam record
    const candidateExam = await CandidateExam.findOne({
      exam: examId,
      candidate: candidateId,
    });

    if (!candidateExam) {
      return res
        .status(404)
        .json({ success: false, message: "Candidate exam record not found" });
    }

    if (candidateExam.status === "completed") {
      return res
        .status(400)
        .json({ success: false, message: "You already completed this exam" });
    }

    if (candidateExam.status === "disqualified") {
      return res
        .status(400)
        .json({ success: false, message: "You are disqualified from this exam" });
    }

    if (candidateExam.status === "canceled") {
      return res.status(400).json({ success: false, message: "Your exam is canceled" });
    }

    // Get exam details to validate questions and answers
    const examDetails = await Exam.findById(examId);
    if (!examDetails) {
      return res.status(404).json({ success: false, message: "Exam not found" });
    }

    // Extract questions from sections - FIXED: Handle nested questions structure
    let allQuestions = [];
    if (examDetails.sections && Array.isArray(examDetails.sections)) {
      examDetails.sections.forEach(section => {
        if (section.questions && Array.isArray(section.questions)) {
          allQuestions = allQuestions.concat(section.questions);
        }
      });
    }

    let totalScore = 0;
    const answersToSave = [];
    const answersForResponse = [];

    await Promise.all(
      answers.map(async (elem) => {
        // Find question in the flattened questions array
        const questionDetails = allQuestions.find(
          (q) => q._id.toString() === elem.questionId.toString()
        );

        if (!questionDetails) {
          // If question not found in exam, still save the answer but mark as incorrect
          const saveObj = {
            questionId: elem.questionId,
            question: elem.question || "Question not found in exam",
            answer: elem.answer || "",
            multianswer: Array.isArray(elem.multianswer) ? elem.multianswer : [],
            isCorrect: false,
          };

          const respObj = {
            questionId: elem.questionId,
            question: saveObj.question,
            submittedAnswer: saveObj.answer,
            multiSubmittedAnswer: saveObj.multianswer,
            correctAnswer: null,
            isCorrect: false,
          };

          answersToSave.push(saveObj);
          answersForResponse.push(respObj);
          return;
        }

        // Determine correct answer format - FIXED: Handle different question types
        let correctIsArray = false;
        let correctArray = null;
        let correctSingle = null;

        // Check for multiple correct answers first
        if (questionDetails.correctAnswers && Array.isArray(questionDetails.correctAnswers) && questionDetails.correctAnswers.length > 0) {
          correctIsArray = true;
          correctArray = questionDetails.correctAnswers;
        }
        // Then check for single correct answer
        else if (questionDetails.correctAnswer !== undefined && questionDetails.correctAnswer !== null) {
          correctSingle = questionDetails.correctAnswer;
        }
        // Finally check for options with isCorrect flag
        else if (questionDetails.options && Array.isArray(questionDetails.options)) {
          const correctOptions = questionDetails.options.filter(opt => opt.isCorrect);
          if (correctOptions.length > 0) {
            if (correctOptions.length === 1) {
              correctSingle = correctOptions[0].value || correctOptions[0].text || correctOptions[0].option;
            } else {
              correctIsArray = true;
              correctArray = correctOptions.map(opt => opt.value || opt.text || opt.option);
            }
          }
        }

        let isCorrect = false;

        console.log("correctIsArray-------1289--,", correctIsArray, "------------correctArray-------, ", correctArray)

        if (correctIsArray && correctArray) {
          console.log("from if1292 ")

          if (Array.isArray(elem.multianswer) && elem.multianswer.length > 0) {
            console.log("from Array.isArray 1295")

            // For multiple answers, check if all correct answers are selected and no incorrect ones
            const submittedSorted = elem.multianswer.map(String).sort();
            const correctSorted = correctArray.map(String).sort();
            console.log("submittedSorted-------1300->", submittedSorted, "----------correctSorted---------->", correctSorted)

            isCorrect = submittedSorted.length === correctSorted.length &&
              submittedSorted.every((val, index) => val === correctSorted[index]);
          } else if (elem.answer !== undefined) {
            // For single answer in multiple correct scenario, check if it's in the correct array
            isCorrect = correctArray.includes(String(elem.answer));
          }
        } else if (correctSingle !== null) {
          // Single correct answer comparison
          console.log("from else ")
          if (elem.answer !== undefined) {
            isCorrect = String(correctSingle) === String(elem.answer);
          } else if (Array.isArray(elem.multianswer) && elem.multianswer.length === 1) {
            isCorrect = String(correctSingle) === String(elem.multianswer[0]);
          }
        }

        if (isCorrect) totalScore += questionDetails.marks || 1;

        const saveObj = {
          questionId: elem.questionId,
          question: questionDetails.question || questionDetails.text || "No question text",
          answer: elem.answer || "",
          multianswer: Array.isArray(elem.multianswer) ? elem.multianswer : [],
          isCorrect,
          marks: isCorrect ? (questionDetails.marks || 1) : 0,
        };

        const respObj = {
          questionId: elem.questionId,
          question: saveObj.question,
          submittedAnswer: saveObj.answer,
          multiSubmittedAnswer: saveObj.multianswer,
          correctAnswer: correctArray || correctSingle || null,
          isCorrect,
          marks: saveObj.marks,
        };
        console.log("respObj--", respObj);

        answersToSave.push(saveObj);
        answersForResponse.push(respObj);
      })
    );

    // Update candidate exam record
    candidateExam.answers = answersToSave;
    candidateExam.startTime = startTime
      ? new Date(startTime)
      : candidateExam.startTime;
    candidateExam.endTime = endTime ? new Date(endTime) : candidateExam.endTime;
    candidateExam.status = status;
    candidateExam.remainingTime = remainingTime;
    candidateExam.examDuration = examDuration || candidateExam.examDuration;
    candidateExam.score = totalScore;
    candidateExam.violations = violations || candidateExam.violations;
    candidateExam.submittedAt = new Date();

    await candidateExam.save();

    return res.status(200).json({
      success: true,
      message: "Exam submitted successfully",
      data: {
        examId: candidateExam.exam,
        candidateId: candidateExam.candidate,
        status: candidateExam.status,
        score: candidateExam.score,
        totalQuestions: allQuestions.length,
        attempted: answers.length,
        remainingTime: candidateExam.remainingTime,
        violations: candidateExam.violations.length,
        answers: answersForResponse,
      },
    });
  } catch (err) {
    console.error("Error submitting exam:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};


exports.getExamstatus = async (req, res) => {
  try {
    const { examId, candidate } = req.body;

    const candidateExam = await CandidateExam.findOne({
      exam: examId,
      candidate: candidate,
    });
    if (!candidateExam) {
      return res
        .status(404)
        .json({ message: "Candidate exam record not found" });
    }
    if (candidateExam.status == "completed") {
      return res.status(404).json({ message: "you Completed this exam" });
    }
    if (candidateExam.status == "disqualified") {
      return res
        .status(404)
        .json({ message: "you are disqualified form this exam" });
    }
    res.json({ message: "Your Exam is ready" });
  } catch (err) {
    console.error("Error submitting exam:", err);
    res.status(500).json({ message: "Server error" });
  }
};


//  update exam publish status to true    

// exports.updateMultipleExamsPublishStatus = async (req, res) => {
//   try {
//     const { examId } = req.params;

//     if (!examId) {
//       return res.status(400).json({ message: "Exam ID is required" });
//     }

//         if (!isValidObjectId(examId)) {
//           return res.status(400).json({
//             status: false,
//             message: "Invalid candidate ID format"
//           });
//         }



//     // 🕒 Get today in YYYY-MM-DD format
//     const today = new Date();
//     const yyyy = today.getFullYear();
//     const mm = String(today.getMonth() + 1).padStart(2, "0");
//     const dd = String(today.getDate()).padStart(2, "0");
//     const todayStr = `${yyyy}-${mm}-${dd}`;

//     console.log("todayStr---", todayStr);

//     // ✅ Update exam only if:
//     // - isPublished is false
//     // - endDate <= today's date string (exam has ended or ends today)
//     const updatedExam = await Exam.findOneAndUpdate(
//       {
//         _id: examId,
//         isPublished: false,
//         endDate: { $lte: todayStr },
//       },
//       { $set: { isPublished: true } },
//       { new: true }
//     );

//     console.log("updatedExam----", updatedExam);

//     // 🔎 If no document updated, check reason
//     if (!updatedExam) {
//       const exam = await Exam.findById(examId);

//       if (!exam) {
//         return res.status(404).send({ status:false, message: "Exam not found" });
//       }

//       if (exam.isPublished) {
//         return res.status(400).send({status:false, message: "Exam results are already published" });
//       }

//       console.log("endDate comparison----------", exam.endDate, todayStr, exam.endDate <= todayStr);

//       if (exam.endDate > todayStr) {
//         return res
//           .status(400)
//           .send({ status:false, message: "Cannot publish results — Exam has not ended yet" });
//       }

//       return res
//         .status(400)
//         .json({status:false, message: "Exam results could not be published (unknown reason)" });
//     }

//     // ✅ Update all related CandidateExams
//     await CandidateExam.updateMany(
//       { exam:examId, isPublished: false },
//       { $set: { isPublished: true } }
//     );


//     return res.status(200).json({
//       success: true,
//       message: "Exam results and related CandidateExams published successfully",
//     });
//   } catch (error) {
//     console.error("Error publishing exam results:", error);
//     return res.status(500).json({
//       message: "Server error while publishing exam results",
//       error: error.message,
//     });
//   }
// };





exports.updateMultipleExamsPublishStatus = async (req, res) => {
  try {
    const { examId } = req.params;

    if (!examId) {
      return res.status(400).json({ message: "Exam ID is required" });
    }

    if (!isValidObjectId(examId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid exam ID format",
      });
    }

    // 🕒 Get today in YYYY-MM-DD format
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    const todayStr = `${yyyy}-${mm}-${dd}`;

    console.log("todayStr---", todayStr);

    // ✅ Publish exam only if endDate <= today and is not already published
    const updatedExam = await Exam.findOneAndUpdate(
      { _id: examId, isPublished: false, endDate: { $lte: todayStr } },
      { $set: { isPublished: true } },
      { new: true }
    );

    if (!updatedExam) {
      const exam = await Exam.findById(examId);
      if (!exam)
        return res.status(404).send({ status: false, message: "Exam not found" });
      if (exam.isPublished)
        return res
          .status(400)
          .send({ status: false, message: "Exam results already published" });
      if (exam.endDate > todayStr)
        return res.status(400).send({
          status: false,
          message: "Cannot publish results — Exam has not ended yet",
        });
      return res.status(400).json({
        status: false,
        message: "Exam results could not be published (unknown reason)",
      });
    }

    // ✅ Update all related CandidateExams
    await CandidateExam.updateMany(
      { exam: examId, isPublished: false },
      { $set: { isPublished: true } }
    );

    // 📩 Fetch all candidates who appeared in this exam
    const candidateExams = await CandidateExam.find({ exam: examId }).populate(
      "candidate",
      "name email"
    );

    if (!candidateExams.length) {
      console.log("⚠️ No candidates found for this exam.");
    }

    // ✉️ Setup mail transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // 📨 Send result publish notification to each candidate
    // 📨 Send result publish notification to each candidate
    const emailPromises = candidateExams.map(async (ce) => {
      const { candidate, score, status } = ce;
      if (!candidate?.email) return;

      const mailOptions = {
        from: process.env.EMAIL_FROM || "no-reply@i2iindustry.com",
        to: candidate.email,
        subject: `Exam Results Published - ${updatedExam.title} | i2i Industry Private Limited`,
        html: `
    <html>
      <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <table width="100%" cellpadding="0" cellspacing="0" 
          style="max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
          
          <tr>
            <td style="background-color: #4CAF50; padding: 20px; text-align: center; color: white;">
              <h1 style="margin: 0;">Exam Results Published</h1>
            </td>
          </tr>
          
          <tr>
            <td style="padding: 20px;">
              <p>Dear <strong>${candidate.name}</strong>,</p>
              <p>We are pleased to inform you that your exam results for 
              <strong>${updatedExam.title}</strong> have been officially published.</p>

              <h2 style="color: #4CAF50;">Result Summary:</h2>
              <table style="width: 100%; border-collapse: collapse;">
                <tr style="background-color: #f2f2f2;">
                  <td style="padding: 10px; border: 1px solid #ddd;"><strong>Exam Name:</strong></td>
                  <td style="padding: 10px; border: 1px solid #ddd;">${updatedExam.title}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd;"><strong>Date:</strong></td>
                  <td style="padding: 10px; border: 1px solid #ddd;">
                    ${new Date(updatedExam.endDate).toLocaleDateString()}
                  </td>
                </tr>
                <tr style="background-color: #f2f2f2;">
                  <td style="padding: 10px; border: 1px solid #ddd;"><strong>Score:</strong></td>
                  <td style="padding: 10px; border: 1px solid #ddd;">${score || 0}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd;"><strong>Status:</strong></td>
                  <td style="padding: 10px; border: 1px solid #ddd;">
                    ${status || "Pending"}
                  </td>
                </tr>
              </table>

              <p style="margin-top: 20px;">
                You can view your complete performance report by logging into your candidate account.
              </p>

              <p>
                <a href="https://cbt.excob.com" 
                   style="display: inline-block; background-color: #4CAF50; color: white; padding: 10px 20px; 
                   text-decoration: none; border-radius: 4px; font-weight: bold;">
                   View My Result
                </a>
              </p>

              <p>If you have any queries, please contact our support team.</p>

              <p>Best regards,<br>
                <strong>i2i Industry Private Limited Team</strong><br>
                <a href="https://i2iindustry.com">i2iindustry.com</a>
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color: #f2f2f2; padding: 10px; text-align: center; font-size: 12px; color: #777;">
              &copy; ${new Date().getFullYear()} i2i Industry Private Limited. All rights reserved.
            </td>
          </tr>
        </table>
      </body>
    </html>
  `,
      };

      try {
        await transporter.sendMail(mailOptions);
        console.log(`📧 Result mail sent to ${candidate.email}`);
      } catch (mailErr) {
        console.error(`❌ Failed to send mail to ${candidate.email}:`, mailErr.message);
      }
    });

    await Promise.all(emailPromises);


    return res.status(200).json({
      success: true,
      message: "Exam results published and notification emails sent successfully",
    });
  } catch (error) {
    console.error("❌ Error publishing exam results:", error);
    return res.status(500).json({
      message: "Server error while publishing exam results",
      error: error.message,
    });
  }
};
