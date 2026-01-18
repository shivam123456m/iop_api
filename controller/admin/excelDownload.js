// updated
const ExcelJS = require("exceljs")
const SubjectModel = require("../../model/subject/subjectModel")

exports.downloadAdminTemplate = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Admins");

    // Define headers
    const headers = [
      { header: "name", key: "name", width: 20 },
      { header: "email", key: "email", width: 25 },
      { header: "role", key: "role", width: 15 },
      { header: "permissions.manageCandidates", key: "manageCandidates", width: 20 },
      { header: "permissions.manageExams", key: "manageExams", width: 20 },
      { header: "permissions.viewReports", key: "viewReports", width: 20 },
      { header: "permissions.monitorLive", key: "monitorLive", width: 20 },
      { header: "permissions.adminAllArea", key: "adminAllArea", width: 20 },
    ];

    sheet.columns = headers;

    // Freeze header row
    sheet.views = [{ state: "frozen", ySplit: 1 }];

    // Dropdowns for role
    const rowCount = 100; // allow 100 rows
    for (let i = 2; i <= rowCount; i++) {
      sheet.getCell(`C${i}`).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"admin,superadmin"'],
        showErrorMessage: true,
        error: "Role must be admin or superadmin"
      };

      // Boolean dropdowns
      ["D", "E", "F", "G", "H"].forEach((col) => {
        sheet.getCell(`${col}${i}`).dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: ['"true,false"'],
          showErrorMessage: true,
          error: "Must be true or false"
        };
      });
    }

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=admin_template.xlsx"
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error generating template" });
  }
};

// exports.downloadCandidateTemplate = async (req, res) => {
//   try {
//     const workbook = new ExcelJS.Workbook();
//     const sheet = workbook.addWorksheet("Candidates");

//     // Define headers
//     const headers = [
//       { header: "name", key: "name", width: 20 },
//       { header: "email", key: "email", width: 25 },
//       { header: "rollNumber", key: "rollNumber", width: 20 },
//       { header: "role", key: "role", width: 15 },
//       { header: "status", key: "status", width: 15 },
//       { header: "age", key: "age", width: 10 }, // ✅ Added age column
//       { header: "permissions.candidateAccess", key: "candidateAccess", width: 25 },
//       { header: "permissions.allArea", key: "allArea", width: 20 },
//     ];

//     sheet.columns = headers;

//     // Freeze header row
//     sheet.views = [{ state: "frozen", ySplit: 1 }];

//     // Allow 200 rows
//     const rowCount = 200;
//     for (let i = 2; i <= rowCount; i++) {
//       // Role dropdown
//       sheet.getCell(`D${i}`).dataValidation = {
//         type: "list",
//         allowBlank: true,
//         formulae: ['"candidate"'],
//         showErrorMessage: true,
//         error: "Role must be candidate",
//       };

//       // Age validation (must be between 2 and 50)
//       sheet.getCell(`F${i}`).dataValidation = {
//         type: "whole",
//         operator: "between",
//         formula1: "2",
//         formula2: "50",
//         allowBlank: true,
//         showErrorMessage: true,
//         error: "Age must be between 2 and 50",
//       };

//       // permissions.candidateAccess dropdown (now column G)
//       sheet.getCell(`G${i}`).dataValidation = {
//         type: "list",
//         allowBlank: true,
//         formulae: ['"true,false"'],
//         showErrorMessage: true,
//         error: "Must be true or false",
//       };

//       // permissions.allArea dropdown (now column H)
//       sheet.getCell(`H${i}`).dataValidation = {
//         type: "list",
//         allowBlank: true,
//         formulae: ['"true,false"'],
//         showErrorMessage: true,
//         error: "Must be true or false",
//       };
//     }

//     // Set headers for download
//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=candidate_template.xlsx"
//     );
//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );

//     await workbook.xlsx.write(res);
//     res.end();
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: "Error generating candidate template" });
//   }
// };


// exports.downloadQuestionTemplate = async (req, res) => {
//   try {
//     const ExcelJS = require("exceljs");
//     const workbook = new ExcelJS.Workbook();
//     const worksheet = workbook.addWorksheet("Questions");

//     // Define columns (headers)
//     worksheet.columns = [
//       { header: "subject", key: "subject", width: 20 },
//       { header: "questionText", key: "questionText", width: 50 },
//       { header: "marks", key: "marks", width: 10 },
//       { header: "hasNegativeMark", key: "hasNegativeMark", width: 15 },
//       { header: "difficulty", key: "difficulty", width: 12 },
//       { header: "questionType", key: "questionType", width: 15 },
//       { header: "options[0].text", key: "option1Text", width: 20 },
//       { header: "options[0].isCorrect", key: "option1Correct", width: 15 },
//       { header: "options[1].text", key: "option2Text", width: 20 },
//       { header: "options[1].isCorrect", key: "option2Correct", width: 15 },
//       { header: "options[2].text", key: "option3Text", width: 20 },
//       { header: "options[2].isCorrect", key: "option3Correct", width: 15 },
//       { header: "options[3].text", key: "option4Text", width: 20 },
//       { header: "options[3].isCorrect", key: "option4Correct", width: 15 },
//       { header: "correctAnswer", key: "correctAnswer", width: 20 },
//       { header: "correctAnswers", key: "correctAnswers", width: 30 },
//       { header: "explanation", key: "explanation", width: 30 },
//       { header: "tags", key: "tags", width: 20 },
//     ];

//     // Freeze header row
//     worksheet.views = [{ state: "frozen", ySplit: 1 }];

//     // ✅ Add dropdown validations
//     const rowCount = 500; // allow up to 500 rows of data

//     // Marks (1 to 20)
//     worksheet.dataValidations.add("C2:C" + rowCount, {
//       type: "list",
//       allowBlank: true,
//       formulae: ['"1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20"'],
//       showErrorMessage: true,
//       errorTitle: "Invalid Input",
//       error: "Marks must be between 1 and 20",
//     });

//     // hasNegativeMark (true/false)
//     worksheet.dataValidations.add("D2:D" + rowCount, {
//       type: "list",
//       allowBlank: true,
//       formulae: ['"true,false"'],
//       showErrorMessage: true,
//       errorTitle: "Invalid Input",
//       error: "Choose either true or false",
//     });

//     // difficulty (easy/medium/hard)
//     worksheet.dataValidations.add("E2:E" + rowCount, {
//       type: "list",
//       allowBlank: true,
//       formulae: ['"easy,medium,hard"'],
//       showErrorMessage: true,
//       errorTitle: "Invalid Input",
//       error: "Choose easy, medium, or hard",
//     });

//     // questionType (MCQ, MSQ, Text, Code)
//     worksheet.dataValidations.add("F2:F" + rowCount, {
//       type: "list",
//       allowBlank: true,
//       formulae: ['"MCQ,MSQ,Text,Code"'],
//       showErrorMessage: true,
//       errorTitle: "Invalid Input",
//       error: "Choose from MCQ, MSQ, Text, Code",
//     });

//     // options[0-3].isCorrect (true/false)
//     ["H", "J", "L", "N"].forEach((col) => {
//       worksheet.dataValidations.add(`${col}2:${col}${rowCount}`, {
//         type: "list",
//         allowBlank: true,
//         formulae: ['"true,false"'],
//         showErrorMessage: true,
//         errorTitle: "Invalid Input",
//         error: "Choose either true or false",
//       });
//     });

//     // Add a sample row
//     worksheet.addRow({
//       subject: "Math",
//       questionText: "What is 2 + 2?",
//       marks: "1",
//       hasNegativeMark: "false",
//       difficulty: "easy",
//       questionType: "MCQ",
//       option1Text: "2",
//       option1Correct: "false",
//       option2Text: "4",
//       option2Correct: "true",
//       option3Text: "5",
//       option3Correct: "false",
//       option4Text: "6",
//       option4Correct: "false",
//       correctAnswer: "4",
//       correctAnswers: "",
//       explanation: "2 + 2 = 4",
//       tags: "math,addition",
//     });

//     // Send file
//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );
//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=questions_template.xlsx"
//     );

//     await workbook.xlsx.write(res);
//     res.end();
//   } catch (error) {
//     console.error("Download Template Error:", error);
//     res.status(500).json({ error: "Failed to download Excel template" });
//   }
// };

// exports.downloadQuestionTemplate = async (req, res) => {
//   try {
//     const ExcelJS = require("exceljs");
//     // 🟢 Fetch subjects and sort alphabetically by name
//     const subjects = await SubjectModel.find({}, "name").lean();
//     const subjectNames = subjects
//       .map((s) => s.name.trim())
//       .filter(Boolean)
//       .sort((a, b) => a.localeCompare(b)); // sort alphabetically

//     const workbook = new ExcelJS.Workbook();
//     const worksheet = workbook.addWorksheet("Questions");

//     // Define columns
//     worksheet.columns = [
//       { header: "subject", key: "subject", width: 20 },
//       { header: "questionText", key: "questionText", width: 50 },
//       { header: "marks", key: "marks", width: 10 },
//       { header: "hasNegativeMark", key: "hasNegativeMark", width: 15 },
//       { header: "difficulty", key: "difficulty", width: 12 },
//       { header: "questionType", key: "questionType", width: 15 },
//       { header: "options[0].text", key: "option1Text", width: 20 },
//       { header: "options[0].isCorrect", key: "option1Correct", width: 15 },
//       { header: "options[1].text", key: "option2Text", width: 20 },
//       { header: "options[1].isCorrect", key: "option2Correct", width: 15 },
//       { header: "options[2].text", key: "option3Text", width: 20 },
//       { header: "options[2].isCorrect", key: "option3Correct", width: 15 },
//       { header: "options[3].text", key: "option4Text", width: 20 },
//       { header: "options[3].isCorrect", key: "option4Correct", width: 15 },
//       { header: "correctAnswer", key: "correctAnswer", width: 20 },
//       { header: "correctAnswers", key: "correctAnswers", width: 30 },
//       { header: "explanation", key: "explanation", width: 30 },
//       { header: "tags", key: "tags", width: 20 },
//     ];

//     // Freeze header row
//     worksheet.views = [{ state: "frozen", ySplit: 1 }];

//     const rowCount = 500; // allow up to 500 rows of data

//     // ✅ Add dropdown for subject (alphabetically sorted)
//     if (subjectNames.length > 0) {
//       const subjectList = `"${subjectNames.join(",")}"`;
//       worksheet.dataValidations.add("A2:A" + rowCount, {
//         type: "list",
//         allowBlank: true,
//         formulae: [subjectList],
//         showErrorMessage: true,
//         errorTitle: "Invalid Input",
//         error: "Select a valid subject from the dropdown",
//       });
//     }

//     // Marks (1 to 20)
//     worksheet.dataValidations.add("C2:C" + rowCount, {
//       type: "list",
//       allowBlank: true,
//       formulae: ['"1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20"'],
//       showErrorMessage: true,
//       errorTitle: "Invalid Input",
//       error: "Marks must be between 1 and 20",
//     });

//     // hasNegativeMark (true/false)
//     worksheet.dataValidations.add("D2:D" + rowCount, {
//       type: "list",
//       allowBlank: true,
//       formulae: ['"true,false"'],
//       showErrorMessage: true,
//       errorTitle: "Invalid Input",
//       error: "Choose either true or false",
//     });

//     // difficulty (easy/medium/hard)
//     worksheet.dataValidations.add("E2:E" + rowCount, {
//       type: "list",
//       allowBlank: true,
//       formulae: ['"easy,medium,hard"'],
//       showErrorMessage: true,
//       errorTitle: "Invalid Input",
//       error: "Choose easy, medium, or hard",
//     });

//     // questionType (MCQ, MSQ, Text, Code)
//     worksheet.dataValidations.add("F2:F" + rowCount, {
//       type: "list",
//       allowBlank: true,
//       formulae: ['"MCQ,MSQ,Text,Code"'],
//       showErrorMessage: true,
//       errorTitle: "Invalid Input",
//       error: "Choose from MCQ, MSQ, Text, Code",
//     });

//     // options[0-3].isCorrect (true/false)
//     ["H", "J", "L", "N"].forEach((col) => {
//       worksheet.dataValidations.add(`${col}2:${col}${rowCount}`, {
//         type: "list",
//         allowBlank: true,
//         formulae: ['"true,false"'],
//         showErrorMessage: true,
//         errorTitle: "Invalid Input",
//         error: "Choose either true or false",
//       });
//     });

//     // Add a sample row
//     worksheet.addRow({
//       subject: subjectNames[0] || "Math",
//       questionText: "What is 2 + 2?",
//       marks: "1",
//       hasNegativeMark: "false",
//       difficulty: "easy",
//       questionType: "MCQ",
//       option1Text: "2",
//       option1Correct: "false",
//       option2Text: "4",
//       option2Correct: "true",
//       option3Text: "5",
//       option3Correct: "false",
//       option4Text: "6",
//       option4Correct: "false",
//       correctAnswer: "4",
//       correctAnswers: "",
//       explanation: "2 + 2 = 4",
//       tags: "math,addition",
//     });

//     // Send file
//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );
//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=questions_template.xlsx"
//     );

//     await workbook.xlsx.write(res);
//     res.end();
//   } catch (error) {
//     console.error("Download Template Error:", error);
//     res.status(500).json({ error: "Failed to download Excel template" });
//   }
// };

exports.downloadCandidateTemplate = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Candidates");

    // Define headers (removed 'age')
    const headers = [
      { header: "name", key: "name", width: 20 },
      { header: "email", key: "email", width: 25 },
      { header: "rollNumber", key: "rollNumber", width: 20 },
      { header: "role", key: "role", width: 15 },
      { header: "status", key: "status", width: 15 },
      { header: "permissions.candidateAccess", key: "candidateAccess", width: 25 },
      { header: "permissions.allArea", key: "allArea", width: 20 },
    ];

    sheet.columns = headers;

    // Freeze header row
    sheet.views = [{ state: "frozen", ySplit: 1 }];

    // Allow 200 rows
    const rowCount = 200;
    for (let i = 2; i <= rowCount; i++) {
      // Role dropdown (column D)
      sheet.getCell(`D${i}`).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"candidate"'],
        showErrorMessage: true,
        error: "Role must be candidate",
      };

      // permissions.candidateAccess dropdown (now column F)
      sheet.getCell(`F${i}`).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"true,false"'],
        showErrorMessage: true,
        error: "Must be true or false",
      };

      // permissions.allArea dropdown (now column G)
      sheet.getCell(`G${i}`).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"true,false"'],
        showErrorMessage: true,
        error: "Must be true or false",
      };
    }

    // Set headers for download
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=candidate_template.xlsx"
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error generating candidate template" });
  }
};


exports.downloadQuestionTemplate = async (req, res) => {
  try {
    const ExcelJS = require("exceljs");

    // 🟢 Fetch subjects and sort alphabetically by name
    const subjects = await SubjectModel.find({}, "name").lean();
    const subjectNames = subjects
      .map((s) => s.name.trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b)); // sort alphabetically

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Questions");

    // Define columns (removed isCorrect columns)
    worksheet.columns = [
      { header: "subject", key: "subject", width: 20 },
      { header: "questionText", key: "questionText", width: 50 },
      { header: "marks", key: "marks", width: 10 },
      { header: "hasNegativeMark", key: "hasNegativeMark", width: 15 },
      { header: "difficulty", key: "difficulty", width: 12 },
      { header: "questionType", key: "questionType", width: 15 },
      { header: "options[0].text", key: "option1Text", width: 20 },
      { header: "options[1].text", key: "option2Text", width: 20 },
      { header: "options[2].text", key: "option3Text", width: 20 },
      { header: "options[3].text", key: "option4Text", width: 20 },
      { header: "correctAnswer", key: "correctAnswer", width: 20 },
      { header: "correctAnswers", key: "correctAnswers", width: 30 },
      { header: "explanation", key: "explanation", width: 30 },
      { header: "tags", key: "tags", width: 20 },
    ];

    // Freeze header row
    worksheet.views = [{ state: "frozen", ySplit: 1 }];

    const rowCount = 500;

    // ✅ Add dropdown for subject (alphabetically sorted)
    if (subjectNames.length > 0) {
      const subjectList = `"${subjectNames.join(",")}"`;
      worksheet.dataValidations.add("A2:A" + rowCount, {
        type: "list",
        allowBlank: true,
        formulae: [subjectList],
        showErrorMessage: true,
        errorTitle: "Invalid Input",
        error: "Select a valid subject from the dropdown",
      });
    }

    // Marks (1 to 20)
    worksheet.dataValidations.add("C2:C" + rowCount, {
      type: "list",
      allowBlank: true,
      formulae: ['"1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20"'],
      showErrorMessage: true,
      errorTitle: "Invalid Input",
      error: "Marks must be between 1 and 20",
    });

    // hasNegativeMark (true/false)
    worksheet.dataValidations.add("D2:D" + rowCount, {
      type: "list",
      allowBlank: true,
      formulae: ['"true,false"'],
      showErrorMessage: true,
      errorTitle: "Invalid Input",
      error: "Choose either true or false",
    });

    // difficulty (easy/medium/hard)
    worksheet.dataValidations.add("E2:E" + rowCount, {
      type: "list",
      allowBlank: true,
      formulae: ['"easy,medium,hard"'],
      showErrorMessage: true,
      errorTitle: "Invalid Input",
      error: "Choose easy, medium, or hard",
    });

    // questionType (MCQ, MSQ, Text, Code)
    worksheet.dataValidations.add("F2:F" + rowCount, {
      type: "list",
      allowBlank: true,
      formulae: ['"MCQ,MSQ,Text,Code"'],
      showErrorMessage: true,
      errorTitle: "Invalid Input",
      error: "Choose from MCQ, MSQ, Text, Code",
    });

    // Add a sample row (removed isCorrect fields)
    worksheet.addRow({
      subject: subjectNames[0] || "Math",
      questionText: "What is 2 + 2?",
      marks: "1",
      hasNegativeMark: "false",
      difficulty: "easy",
      questionType: "MCQ",
      option1Text: "2",
      option2Text: "4",
      option3Text: "5",
      option4Text: "6",
      correctAnswer: "4",
      correctAnswers: "",
      explanation: "2 + 2 = 4",
      tags: "math,addition",
    });

    // Send file
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=questions_template.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Download Template Error:", error);
    res.status(500).json({ error: "Failed to download Excel template" });
  }
};
