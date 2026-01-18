// module.exports = function (io) {
//   io.on("connection", (socket) => {
//     console.log("🔗 New client connected:", socket.id);

//     // ✅ Student or faculty joins exam room
//     socket.on("join-exam", ({ examId, role, userId }) => {
//       socket.join(examId);
//       console.log(`👤 ${role} (${userId}) joined exam ${examId}`);

//       // Notify faculty if a student joins
//       if (role === "student") {
//         io.to(examId).emit("student-joined", { userId, socketId: socket.id });
//       }
//     });

//     // ✅ Student sends status update (camera, answers, tab switch, etc.)
//     socket.on("student-update", ({ examId, userId, update }) => {
//       io.to(examId).emit("student-updated", { userId, update });
//     });

//     // ✅ Faculty flags a student
//     socket.on("flag-student", ({ examId, userId, reason }) => {
//       io.to(examId).emit("incident", {
//         candidateId: userId,
//         reason,
//         timestamp: new Date(),
//       });
//     });

//     // ✅ Handle disconnect
//     socket.on("disconnect", () => {
//       console.log("❌ Client disconnected:", socket.id);
//       // Optional: notify faculty
//     });
//   });
// };

// websocket.js

const CandidateExam = require("../model/candidate/CandidateExam");

module.exports = function (io) {
  io.on("connection", (socket) => {
    console.log("🔗 New client connected:", socket.id);
    socket.on("join-exam", async ({ examId, role, userId }) => {
      socket.join(examId);
      console.log(`👤 ${role} (${userId}) joined exam ${examId}`);
      if (role === "admin") {
        // Faculty joins → send all assigned candidates
        const candidates = await CandidateExam.find({ exam: examId })
          .populate("candidate", "name email rollNumber status")
          .lean();
        io.to(socket.id).emit("all-candidates", candidates);
      }
      if (role === "candidate") {
        // Mark student as "in-progress"
        await CandidateExam.findOneAndUpdate(
          { exam: examId, candidate: userId },
          { status: "in-progress", startTime: new Date() }
        );
        // Notify faculty
        io.to(examId).emit("student-joined", { userId, socketId: socket.id });
      }
    });
    socket.on("student-update", ({ examId, userId, update }) => {
      io.to(examId).emit("student-updated", { userId, update });
    });

    socket.on("flag-student", ({ examId, userId, reason }) => {
      io.to(examId).emit("incident", {
        candidateId: userId,
        reason,
        timestamp: new Date(),
      });
    });
    

    socket.on("disconnect", () => {
      console.log("❌ Client disconnected:", socket.id);
    });
  });
};
