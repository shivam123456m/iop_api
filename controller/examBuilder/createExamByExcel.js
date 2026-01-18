const XLSX = require("xlsx");
const Exam = require("../../model/examBuilder/examBuilderModel");
const Question = require("../../model/questionBank/questionModel");
const { v4: uuidv4 } = require("uuid");

// Parse Excel file and return questions for preview
// exports.uploadExcel = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ message: "No file uploaded" });
//     }

//     const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
//     const sheetName = workbook.SheetNames[0];
//     const sheet = workbook.Sheets[sheetName];
//     const data = XLSX.utils.sheet_to_json(sheet);

//     const questions = data.map((row, index) => {
//       let options = [];
//       if (row.options) {
//         try {
//           options = JSON.parse(row.options);
//         } catch {
//           options = row.options.split(",").map((text) => ({
//             text: text.trim(),
//             isCorrect: false,
//           }));
//           if (row.correctAnswer) {
//             options = options.map((opt) => ({
//               ...opt,
//               isCorrect: opt.text === row.correctAnswer,
//             }));
//           } else if (row.correctAnswers) {
//             const correctAnswers = Array.isArray(row.correctAnswers)
//               ? row.correctAnswers
//               : row.correctAnswers.split(",").map((s) => s.trim());
//             options = options.map((opt) => ({
//               ...opt,
//               isCorrect: correctAnswers.includes(opt.text),
//             }));
//           }
//         }
//       }

//       return {
//         subject: row.subject || req.body.examSubject || "Unknown",
//         difficulty: row.difficulty || "medium",
//         questionType: row.questionType || "mcq",
//         questionText: row.questionText || `Question ${index + 1}`,
//         options,
//         correctAnswer: row.correctAnswer || undefined,
//         correctAnswers: row.correctAnswers
//           ? Array.isArray(row.correctAnswers)
//             ? row.correctAnswers
//             : row.correctAnswers.split(",").map((s) => s.trim())
//           : undefined,
//         explanation: row.explanation || undefined,
//         tags: row.tags ? (Array.isArray(row.tags) ? row.tags : row.tags.split(",")) : [],
//       };
//     });

//     res.status(200).json({ questions });
//   } catch (error) {
//     console.error("Error parsing Excel file:", error);
//     res.status(500).json({ message: "Failed to parse Excel file" });
//   }
// };

// // Create exam from Excel data and save questions to Question model
// exports.createExamFromExcel = async (req, res) => {
//   try {
//     const { examData, questions } = req.body;
//     const userId = req.user?.id; // Assuming user is authenticated and userId is available

//     // if (!userId) {
//     //   return res.status(401).json({ message: "Unauthorized" });
//     // }

//     // Check for duplicate questions
//     const questionTexts = questions.map((q) => ({
//       questionText: q.questionText,
//       subject: q.subject,
//     }));
//     const existingQuestions = await Question.find({
//       $or: questionTexts.map((q) => ({
//         questionText: q.questionText,
//         subject: q.subject,
//       })),
//     }).select("_id questionText subject");

//     const existingQuestionMap = new Map(
//       existingQuestions.map((q) => [`${q.questionText}-${q.subject}`, q._id])
//     );

//     const newQuestions = [];
//     const questionIds = [];

//     for (const q of questions) {
//       const key = `${q.questionText}-${q.subject}`;
//       if (existingQuestionMap.has(key)) {
//         questionIds.push(existingQuestionMap.get(key));
//       } else {
//         newQuestions.push({
//           subject: q.subject,
//           difficulty: q.difficulty,
//           questionType: q.questionType,
//           questionText: q.questionText,
//           options: q.options || [],
//           correctAnswer: q.correctAnswer,
//           correctAnswers: q.correctAnswers,
//           explanation: q.explanation,
//           tags: q.tags || [],
//           createdBy: userId,
//           marks: examData.perQuestionMarks || 1,
//           hasNegativeMark: examData.negativeMarks > 0,
//         });
//       }
//     }

//     // Bulk insert new questions
//     let newQuestionDocs = [];
//     if (newQuestions.length > 0) {
//       newQuestionDocs = await Question.insertMany(newQuestions, {
//         ordered: false,
//       });
//       questionIds.push(...newQuestionDocs.map((doc) => doc._id));
//     }

//     // Prepare exam sections
//     const sectionQuestions = questionIds.map((id, index) => ({
//       id: `excel-${index}`,
//       type: questions[index].questionType,
//       question: questions[index].questionText,
//       options: questions[index].options?.map((opt) => opt.text) || [],
//       correctAnswer: questions[index].correctAnswer,
//       correctAnswers: questions[index].correctAnswers,
//       marks: examData.perQuestionMarks || 1,
//     }));

//     const exam = new Exam({
//       ...examData,
//       sections: [
//         {
//           id: `section-${Date.now()}`,
//           title: examData.sections[0].title || "Uploaded Section",
//           randomize: examData.sections[0].randomize || false,
//           questions: sectionQuestions,
//         },
//       ],
//       hasNegativeMark: examData.negativeMarks > 0,
//       createdAt: new Date(),
//     });

//     await exam.save();

//     res.status(201).json({ examId: exam._id, message: "Exam created successfully" });
//   } catch (error) {
//     console.error("Error creating exam from Excel:", error);
//     res.status(500).json({ message: "Failed to create exam" });
//   }
// };


// In-memory cache for temporary storage of uploaded questions
const uploadCache = new Map(); // Key: uploadId, Value: questions array

// Parse Excel file and return questions for preview
exports.uploadExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet);

    const questions = data.map((row, index) => {
      // Collect options dynamically from columns like options[0].text, options[1].text, etc.
      const options = [];
      Object.keys(row).forEach((key) => {
        if (key.match(/^options\[\d+\]\.text$/)) {
          const optionText = row[key]?.toString().trim();
          if (optionText) {
            options.push({ text: optionText, isCorrect: false });
          }
        }
      });

      // Determine correct answers
      if (row.correctAnswer || row.correctAnswers) {
        if (row.questionType === "MSQ" && row.correctAnswers) {
          const correctAnswers = Array.isArray(row.correctAnswers)
            ? row.correctAnswers
            : row.correctAnswers.split(",").map((s) => s.trim());
          options.forEach((opt) => {
            opt.isCorrect = correctAnswers.includes(opt.text);
          });
        } else if (row.correctAnswer) {
          options.forEach((opt) => {
            opt.isCorrect = opt.text === row.correctAnswer;
          });
        }
      }

      return {
        subject: row.subject || req.body.examSubject || "Unknown",
        difficulty: row.difficulty || "medium",
        questionType: row.questionType || "mcq",
        questionText: row.questionText || `Question ${index + 1}`,
        options,
        correctAnswer: row.correctAnswer || undefined,
        correctAnswers: row.correctAnswers
          ? Array.isArray(row.correctAnswers)
            ? row.correctAnswers
            : row.correctAnswers.split(",").map((s) => s.trim())
          : [],
        explanation: row.explanation || undefined,
        tags: row.tags ? (Array.isArray(row.tags) ? row.tags : row.tags.split(",")) : [],
        marks: row.marks || 1,
        hasNegativeMark: row.hasNegativeMark === "true" || row.hasNegativeMark === true,
      };
    });

    // Generate a unique uploadId and store questions in cache
    const uploadId = uuidv4();
    uploadCache.set(uploadId, questions);

    // Set a timeout to clear the cache after 10 minutes to prevent memory leaks
    setTimeout(() => uploadCache.delete(uploadId), 10 * 60 * 1000);

    res.status(200).json({ uploadId, questions });
  } catch (error) {
    console.error("Error parsing Excel file:", error);
    res.status(500).json({ message: "Failed to parse Excel file" });
  }
};

// Create exam from Excel data and save questions to Question model
exports.createExamFromExcel = async (req, res) => {
  try {
    const { examData, uploadId, userId } = req.body;
    // const userId = req.user?.id; // Assuming user is authenticated

    // if (!userId) {
    //   return res.status(401).json({ message: "Unauthorized" });
    // }

    // Retrieve questions from cache
    const questions = uploadCache.get(uploadId);
    if (!questions) {
      return res.status(400).json({ message: "Invalid or expired upload ID" });
    }

    // Check for duplicate questions
    const questionTexts = questions.map((q) => ({
      questionText: q.questionText,
      subject: q.subject,
    }));

    console.log("questionTexts----------",questionTexts)


    const existingQuestions = await Question.find({
      $or: questionTexts.map((q) => ({
        questionText: q.questionText,
        subject: q.subject,
      })),
    }).select("_id questionText subject");

    console.log("existingQuestions--------------", existingQuestions)

    const existingQuestionMap = new Map(
      existingQuestions.map((q) => [`${q.questionText}-${q.subject}`, q._id])
    );

    const newQuestions = [];
    const questionIds = [];

    for (const q of questions) {
      const key = `${q.questionText}-${q.subject}`;
      if (existingQuestionMap.has(key)) {
        questionIds.push(existingQuestionMap.get(key));
      } else {
        newQuestions.push({
          subject: q.subject,
          difficulty: q.difficulty,
          questionType: q.questionType,
          questionText: q.questionText,
          options: q.options || [],
          correctAnswer: q.correctAnswer,
          correctAnswers: q.correctAnswers || [],
          explanation: q.explanation,
          tags: q.tags || [],
          createdBy: userId,
          marks: q.marks || examData.perQuestionMarks || 1,
          hasNegativeMark: q.hasNegativeMark || examData.negativeMarks > 0,
        });
      }
    }

    console.log("newQuestions--------", newQuestions)

    // Bulk insert new questions
    let newQuestionDocs = [];
    if (newQuestions.length > 0) {
      newQuestionDocs = await Question.insertMany(newQuestions, {
        ordered: false,
      });
      console.log("newQuestionDocs--------", newQuestionDocs)
      questionIds.push(...newQuestionDocs.map((doc) => doc._id));
    }

    // Prepare exam sections with options and correct answers
    const sectionQuestions = questionIds.map((id, index) => ({
      id: `excel-${index}`,
      type: questions[index].questionType,
      question: questions[index].questionText, // Use 'question' to match sample data
      options: questions[index].options?.map((opt) => opt.text) || [],
      correctAnswer: questions[index].correctAnswer || undefined,
      correctAnswers: questions[index].correctAnswers || [],
      marks: questions[index].marks || examData.perQuestionMarks || 1,
    }));

    const exam = new Exam({
      ...examData,
      sections: [
        {
          id: `section-${Date.now()}`,
          title: examData.sections[0].title || "Uploaded Section",
          randomize: examData.sections[0].randomize || false,
          questions: sectionQuestions,
        },
      ],
      hasNegativeMark: examData.negativeMarks > 0,
      createdAt: new Date(),
      isPublished: examData.isPublished || false,
    });

    await exam.save();

    // Clear the cache for this uploadId
    uploadCache.delete(uploadId);

    res.status(201).json({ examId: exam._id, message: "Exam created successfully" });
  } catch (error) {
    console.error("Error creating exam from Excel:", error);
    res.status(500).json({ message: "Failed to create exam" });
  }
};