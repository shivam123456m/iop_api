const CandidateExam = require ("../../model/candidate/CandidateExam");

exports.getCandidateExams = async (req, res) => {
  try {
    const { candidateId } = req.params;

    // Find all candidateExam entries for this candidate
    const candidateExams = await CandidateExam.find({ candidate: candidateId })
      .populate("exam") // populate exam details
      .lean();

    if (!candidateExams || candidateExams.length === 0) {
      return res.status(404).json({ success: false, message: "No exams found for this candidate" });
    }

    // Prepare combined data structure
    const combinedData = candidateExams.map((examRecord) => ({
      exam: examRecord.exam,
      answer: {
        _id: examRecord._id,
        candidate: examRecord.candidate,
        exam: examRecord.exam?._id,
        startTime: examRecord.startTime,
        endTime: examRecord.endTime,
        examDuration: examRecord.examDuration,
        status: examRecord.status,
        remainingTime: examRecord.remainingTime,
        score: examRecord.score,
        answers: examRecord.answers,
        violations: examRecord.violations,
      },
    }));

    return res.status(200).json({ success: true, data: combinedData });
  } catch (error) {
    console.error("Error fetching candidate exams:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};
