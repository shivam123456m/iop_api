// updated
const Admin = require("../../model/admin/adminModel");
const Candidate = require("../../model/candidate/candidateModel");
const ExcelJS = require("exceljs");
const bcrypt = require("bcrypt");
const Question = require("../../model/questionBank/questionModel");
const mongoose = require("mongoose");
const nodemailer = require("nodemailer");
const path = require("path");
const {
  isValidEmail,
  isValidName,
  isValidObjectId,
} = require("../../validator/validator");
const parseBool = (val) => {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val === 1;
  if (typeof val === "string") {
    return ["true", "yes", "1"].includes(val.toLowerCase().trim());
  }
  return false;
};

// exports.uploadAdmins = async (req, res) => {
//   try {
//     const workbook = new ExcelJS.Workbook();
//     await workbook.xlsx.load(req.file.buffer);
//     const sheet = workbook.worksheets[0];

//     // ✅ Expected headers (from your template)
//     const expectedHeaders = [
//       "name",
//       "email",
//       "role",
//       "permissions.manageCandidates",
//       "permissions.manageExams",
//       "permissions.viewReports",
//       "permissions.monitorLive",
//       "permissions.adminAllArea",
//     ];

//     // ✅ Read uploaded headers
//     const uploadedHeaders = sheet
//       .getRow(1)
//       .values.slice(1)
//       .map((h) => h?.toString().trim());

//     // ✅ Validate headers
//     if (
//       uploadedHeaders.length !== expectedHeaders.length ||
//       !uploadedHeaders.every((header, idx) => header === expectedHeaders[idx])
//     ) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Invalid Excel file. Please use the template downloaded from the portal.",
//       });
//     }

//     const admins = [];
//     const saltRounds = 10;

//     let successCount = 0;
//     let failedCount = 0;
//     let duplicates = 0;

//     sheet.eachRow((row, rowNumber) => {
//       if (rowNumber === 1) return; // skip header

//       const [
//         name,
//         emailCell,
//         role,
//         manageCandidates,
//         manageExams,
//         viewReports,
//         monitorLive,
//         adminAllArea,
//       ] = row.values.slice(1);

//       if (!name || !emailCell) {
//         failedCount++;
//         return;
//       }

//       // ✅ Normalize email value
//       let email = emailCell;
//       if (typeof emailCell === "object") {
//         if (emailCell.text) {
//           email = emailCell.text;
//         } else if (emailCell.hyperlink) {
//           email = emailCell.hyperlink.replace("mailto:", "");
//         }
//       }

//       // ✅ Validate email as string
//       if (typeof email !== "string" || email.trim().length === 0) {
//         failedCount++;
//         return;
//       }
//       email = email.trim();

//       // ✅ Generate default password
//       const firstLetter = email[0].toUpperCase();
//       const first4 = email.slice(0, 4);
//       const rawPassword = `${firstLetter}${first4.slice(1)}@123`;

//       admins.push({
//         name,
//         email,
//         role: role || "admin",
//         password: rawPassword,
//         firstTmePass: rawPassword,
//         permissions: {
//           manageCandidates: parseBool(manageCandidates),
//           manageExams: parseBool(manageExams),
//           viewReports: parseBool(viewReports),
//           monitorLive: parseBool(monitorLive),
//           adminAllArea: parseBool(adminAllArea),
//         },
//       });
//     });

//     // ✅ Hash passwords in parallel
//     await Promise.all(
//       admins.map(async (a) => {
//         a.password = await bcrypt.hash(a.password, saltRounds);
//       })
//     );

//     // ✅ Bulk write with insert only
//     const result = await Admin.bulkWrite(
//       admins.map((admin) => ({
//         updateOne: {
//           filter: { email: admin.email },
//           update: { $setOnInsert: admin },
//           upsert: true,
//         },
//       }))
//     );

//     // ✅ Track counts
//     successCount = result.upsertedCount;
//     duplicates = admins.length - result.upsertedCount;

//     return res.json({
//       success: true,
//       message: "Admins upload completed",
//       uploaded: successCount,
//       duplicates,
//       failed: failedCount,
//     });
//   } catch (err) {
//     console.error("Upload error:", err);
//     return res.status(500).json({
//       success: false,
//       error: "Error uploading admins",
//       details: err.message,
//     });
//   }
// };

exports.uploadAdmins = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const sheet = workbook.worksheets[0];

    const expectedHeaders = [
      "name",
      "email",
      "role",
      "permissions.manageCandidates",
      "permissions.manageExams",
      "permissions.viewReports",
      "permissions.monitorLive",
      "permissions.adminAllArea",
    ];

    const uploadedHeaders = sheet
      .getRow(1)
      .values.slice(1)
      .map((h) => h?.toString().trim());

    if (
      uploadedHeaders.length !== expectedHeaders.length ||
      !uploadedHeaders.every((header, idx) => header === expectedHeaders[idx])
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid Excel file. Please use the template downloaded from the portal.",
      });
    }

    const saltRounds = 10;
    const admins = [];
    let successCount = 0;
    let failedCount = 0;
    let duplicateCount = 0;

    // Read all rows
    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      const [
        name,
        emailCell,
        role,
        manageCandidates,
        manageExams,
        viewReports,
        monitorLive,
        adminAllArea,
      ] = row.values.slice(1);

      if (!name || !emailCell) {
        failedCount++;
        continue;
      }

      let email =
        typeof emailCell === "object"
          ? emailCell.text || emailCell.hyperlink?.replace("mailto:", "")
          : emailCell;

      if (!isValidEmail(email)) {
        failedCount++;
        continue;
      }

      if (!isValidName(name)) {
        failedCount++;
        continue;
      }

      email = email.trim().toLowerCase();

      const existingAdmin = await Admin.findOne({ email });
      if (existingAdmin) {
        duplicateCount++;
        continue;
      }

      const firstLetter = email[0].toUpperCase();
      const first4 = email.slice(0, 4);
      const rawPassword = `${firstLetter}${first4.slice(1)}@123`;

      // const hashedPassword = await bcrypt.hash(rawPassword, saltRounds);

      const permissions = {
        manageCandidates: parseBool(manageCandidates),
        manageExams: parseBool(manageExams),
        viewReports: parseBool(viewReports),
        monitorLive: parseBool(monitorLive),
        adminAllArea: parseBool(adminAllArea),
      };

      const admin = await Admin.create({
        name: name.trim(),
        email,
        role: role || "admin",
        password: rawPassword,
        firstTmePass: rawPassword,
        permissions,
      });

      admins.push({ admin, rawPassword });
      successCount++;
    }

    // Setup transporter once
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Send styled email to each new admin
    for (const { admin, rawPassword } of admins) {
      const permissionsList = Object.entries(admin.permissions)
        .filter(([key, value]) => value)
        .map(([key]) => `<li>${key}</li>`)
        .join("");

      const mailOptions = {
        from: process.env.EMAIL_FROM || "no-reply@i2iindustry.com",
        to: admin.email,
        subject:
          "Welcome to i2i Industry Private Limited - Admin Account Created",
        html: `
        <html>
          <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <table width="100%" cellpadding="0" cellspacing="0"
              style="max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
              <tr>
                <td style="background-color: #21771a; padding: 20px; text-align: center; color: white;">
                  <h1 style="margin: 0;">Welcome to i2i Industry Private Limited!</h1>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px;">
                  <p>Dear ${admin.name},</p>
                  <p>Your admin account has been successfully created. We're excited to have you on board!</p>

                  <h2 style="color: #4CAF50;">Account Details:</h2>
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr style="background-color: #f2f2f2;">
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Name:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${
                        admin.name
                      }</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Email:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${
                        admin.email
                      }</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Password:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${rawPassword}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Login Here:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;"><a href="https://cbt.excob.com">cbt.excob.com</a></td>
                    </tr>
                    <tr style="background-color: #f2f2f2;">
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Role:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${
                        admin.role
                      }</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Permissions:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">
                        <ul style="margin: 0; padding-left: 20px;">
                          ${
                            permissionsList ||
                            "<li>All permissions granted</li>"
                          }
                        </ul>
                      </td>
                    </tr>
                  </table>

                  <p style="margin-top: 20px;">Please log in using the email and password provided during registration.</p>
                  <p>If you have any questions, feel free to contact our support team.</p>
                  <p>Best regards,<br>i2i Industry Private Limited Team<br><a href="https://i2iindustry.com">i2iindustry.com</a></p>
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
        // attachments: [
        //   {
        //     filename: "cxcob.jpeg",
        //     path: path.join(process.cwd(), "public", "cxcob.jpeg"),
        //   },
        // ],
      };

      try {
        await transporter.sendMail(mailOptions);
        console.log(`📧 Welcome email sent to ${admin.email}`);
      } catch (mailErr) {
        console.error(
          `❌ Failed to send email to ${admin.email}:`,
          mailErr.message
        );
      }
    }

    return res.json({
      success: true,
      message: "Admins upload completed",
      uploaded: successCount,
      duplicates: duplicateCount,
      failed: failedCount,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return res.status(500).json({
      success: false,
      error: "Error uploading admins",
      details: err.message,
    });
  }
};
// exports.uploadCandidates = async (req, res) => {
//   try {
//     const workbook = new ExcelJS.Workbook();
//     await workbook.xlsx.load(req.file.buffer);
//     const sheet = workbook.worksheets[0];

//     const expectedHeaders = [
//       "name",
//       "email",
//       "rollNumber",
//       "role",
//       "status",
//       "age",
//       "permissions.candidateAccess",
//       "permissions.allArea",
//     ];

//     // ✅ Read uploaded headers
//     const uploadedHeaders = sheet
//       .getRow(1)
//       .values.slice(1)
//       .map((h) => h?.toString().trim());

//     // ✅ Validate headers
//     if (
//       uploadedHeaders.length !== expectedHeaders.length ||
//       !uploadedHeaders.every((header, idx) => header === expectedHeaders[idx])
//     ) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Invalid Excel file. Please use the template downloaded from the portal.",
//       });
//     }

//     const candidates = [];
//     const saltRounds = 10;
//     let successCount = 0;
//     let failedCount = 0;
//     let duplicates = 0;

//     sheet.eachRow((row, rowNumber) => {
//       if (rowNumber === 1) return; // skip header row

//       // ✅ Align with template columns
//       const [
//         name, // A
//         emailCell, // B
//         rollNumber, // C
//         roleCell, // D
//         statusCell, // E
//         ageCell, // F
//         candidateAccess, // G
//         candidateAllArea, // H
//       ] = row.values.slice(1);

//       if (!name || !emailCell || !rollNumber) {
//         failedCount++;
//         return;
//       }

//       // ✅ Normalize email
//       let email = emailCell;
//       if (typeof emailCell === "object") {
//         if (emailCell.text) {
//           email = emailCell.text;
//         } else if (emailCell.hyperlink) {
//           email = emailCell.hyperlink.replace("mailto:", "");
//         }
//       }

//       if (typeof email !== "string" || email.trim().length === 0) {
//         failedCount++;
//         return;
//       }
//       email = email.trim().toLowerCase();

//       // ✅ Parse and validate age
//       let age = Number(ageCell);
//       if (isNaN(age) || age < 2 || age > 50) {
//         failedCount++;
//         return;
//       }

//       // ✅ Generate default password
//       const firstLetter = email[0].toUpperCase();
//       const first4 = email.slice(0, 4);
//       const rawPassword = `${firstLetter}${first4.slice(1)}@123`;

//       candidates.push({
//         name: String(name).trim(),
//         email,
//         rollNumber: String(rollNumber).trim(),
//         role: String(roleCell || "candidate").trim(),
//         status: String(statusCell || "pending").trim(),
//         age,
//         password: rawPassword,
//         firstTmePass: rawPassword, // keep raw password reference if needed
//         permissions: {
//           candidateAccess: parseBool(candidateAccess),
//           candidateAllArea: parseBool(candidateAllArea),
//         },
//       });
//     });

//     // ✅ Hash passwords in parallel
//     await Promise.all(
//       candidates.map(async (c) => {
//         c.password = await bcrypt.hash(c.password, saltRounds);
//       })
//     );

//     // ✅ Bulk insert with upsert
//     const result = await Candidate.bulkWrite(
//       candidates.map((candidate) => ({
//         updateOne: {
//           filter: { email: candidate.email },
//           update: { $setOnInsert: candidate },
//           upsert: true,
//         },
//       }))
//     );

//     successCount = result.upsertedCount;
//     duplicates = candidates.length - result.upsertedCount;

//     return res.json({
//       success: true,
//       message: "Candidates upload completed",
//       uploaded: successCount,
//       duplicates,
//       failed: failedCount,
//     });
//   } catch (err) {
//     console.error("Upload error:", err);
//     return res.status(500).json({
//       success: false,
//       error: "Error uploading candidates",
//       details: err.message,
//     });
//   }
// };

exports.uploadCandidates = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const sheet = workbook.worksheets[0];

    const expectedHeaders = [
      "name",
      "email",
      "rollNumber",
      "role",
      "status",
      "permissions.candidateAccess",
      "permissions.allArea",
    ];

    const uploadedHeaders = sheet
      .getRow(1)
      .values.slice(1)
      .map((h) => h?.toString().trim());

    if (
      uploadedHeaders.length !== expectedHeaders.length ||
      !uploadedHeaders.every((header, idx) => header === expectedHeaders[idx])
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Excel file. Please use the correct upload template.",
      });
    }

    const candidates = [];
    let successCount = 0;
    let failedCount = 0;
    let duplicateCount = 0;

    // ✅ Read rows
    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      const [
        name,
        emailCell,
        rollNumber,
        role,
        status,
        // ageCell,
        candidateAccess,
        candidateAllArea,
      ] = row.values.slice(1);

      // Basic checks
      if (!name || !emailCell || !rollNumber) {
        failedCount++;
        continue;
      }

      // Normalize email
      let email =
        typeof emailCell === "object"
          ? emailCell.text || emailCell.hyperlink?.replace("mailto:", "")
          : emailCell;

      if (!isValidEmail(email)) {
        failedCount++;
        continue;
      }

      if (!isValidName(name)) {
        failedCount++;
        continue;
      }

      email = email.trim().toLowerCase();
      const existing = await Candidate.findOne({ email });
      if (existing) {
        duplicateCount++;
        continue;
      }

      // Validate and parse age
      // const age = Number(ageCell);
      // if (isNaN(age) || age < 6 || age > 50) {
      //   failedCount++;
      //   continue;
      // }

      // Generate default password
      const firstLetter = email[0].toUpperCase();
      const first4 = email.slice(0, 4);
      const rawPassword = `${firstLetter}${first4.slice(1)}@123`;
      // const hashedPassword = await bcrypt.hash(rawPassword, 10);

      // Prepare candidate object
      const candidate = {
        name: name.trim(),
        email,
        rollNumber: rollNumber.toString().trim(),
        role: role || "candidate",
        status: status || "pending",
        // age,
        password: rawPassword,
        firstTmePass: rawPassword,
        permissions: {
          candidateAccess: parseBool(candidateAccess),
          candidateAllArea: parseBool(candidateAllArea),
        },
      };

      // Save to DB
      const savedCandidate = await Candidate.create(candidate);
      candidates.push({ candidate: savedCandidate, rawPassword });
      successCount++;
    }

    // ✅ Setup transporter once
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // ✅ Send email to each new candidate
    for (const { candidate, rawPassword } of candidates) {
      let optionalDetails = "";
      if (candidate.rollNumber)
        optionalDetails += `<tr style="background-color: #f2f2f2;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Roll Number:</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${candidate.rollNumber}</td></tr>`;

      const mailOptions = {
        from: process.env.EMAIL_FROM || "no-reply@i2iindustry.com",
        to: candidate.email,
        subject:
          "Welcome to i2i Industry Private Limited - Candidate Account Created",
        html: `
          <html>
            <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
              <table width="100%" cellpadding="0" cellspacing="0" 
                style="max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
                <tr>
                  <td style="background-color: #4CAF50; padding: 20px; text-align: center; color: white;">
                    <h1 style="margin: 0;">Welcome to i2i Industry Private Limited!</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px;">
                    <p>Dear ${candidate.name},</p>
                    <p>Your candidate account has been successfully created. We're excited to have you on board!</p>

                    <h2 style="color: #4CAF50;">Account Details:</h2>
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr style="background-color: #f2f2f2;">
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Name:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${
                          candidate.name
                        }</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Email:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${
                          candidate.email
                        }</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Password:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${rawPassword}</td>
                      </tr>
                      ${optionalDetails}
                      <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;"><strong>Login Here:</strong></td>
                        <td style="padding: 10px; border: 1px solid #ddd;">
                          <a href="https://cbt.excob.com">cbt.excob.com</a>
                        </td>
                      </tr>
                    </table>

                    <p style="margin-top: 20px;">
                      Please log in using the email and password provided above. 
                      For security reasons, make sure to change your password after first login.
                    </p>
                    <p>Best regards,<br>i2i Industry Private Limited Team<br>
                      <a href="https://i2iindustry.com">i2iindustry.com</a></p>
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
        // attachments: [
        //   {
        //     filename: "cxcob.jpeg",
        //     path: path.join(process.cwd(), "public", "cxcob.jpeg"),
        //   },
        // ],
        attachments: [
          {
            filename: "cxcob.jpeg",
            path: path.join(process.cwd(), "public", "cxcob.jpeg"),
            cid: "company-stamp", // Referenced in HTML img src
          },
        ],
      };

      try {
        await transporter.sendMail(mailOptions);
        console.log(`📧 Welcome email sent to ${candidate.email}`);
      } catch (err) {
        console.error(
          `❌ Failed to send email to ${candidate.email}:`,
          err.message
        );
      }
    }

    return res.json({
      success: true,
      message: "Candidate upload completed",
      uploaded: successCount,
      duplicates: duplicateCount,
      failed: failedCount,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while uploading candidates",
      details: err.message,
    });
  }
};

// exports.uploadQuestion = async (req, res) => {

//   try {
//     if (!req.file) {
//       return res.status(400).json({ error: "No file uploaded" });
//     }

//     const workbook = new ExcelJS.Workbook();

//     // ✅ Handle both Multer storages
//     if (req.file.buffer) {
//       await workbook.xlsx.load(req.file.buffer);
//     } else if (req.file.path) {
//       await workbook.xlsx.readFile(req.file.path);
//     } else {
//       return res.status(400).json({ error: "Invalid file upload" });
//     }

//     // fallback to first worksheet if "Questions" not found
//     const worksheet = workbook.getWorksheet("Questions") || workbook.worksheets[0];

//     const toBool = (val) => {
//       if (val === true || val === "true" || val === "TRUE") return true;
//       return false;
//     };

//       const expectedHeaders = [
//       "subject",
//       "questionText",
//       "marks",
//       "hasNegativeMark",
//       "difficulty",
//       "questionType",
//       "options[0].text",
//       "options[0].isCorrect",
//       "options[1].text",
//       "options[1].isCorrect",
//       "options[2].text",
//       "options[2].isCorrect",
//       "options[3].text",
//       "options[3].isCorrect",
//       "correctAnswer",
//       "correctAnswers",
//       "explanation",
//       "tags",
//     ];

//     // ✅ Read uploaded headers (Row 1 of Excel)
//     const uploadedHeaders = worksheet.getRow(1).values.slice(1).map(h => h?.toString().trim());

//     // ✅ Validate headers
//     if (
//       uploadedHeaders.length !== expectedHeaders.length ||
//       !uploadedHeaders.every((header, idx) => header === expectedHeaders[idx])
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid Excel file. Please use the template downloaded from the portal.",
//       });
//     }

//     let questions = [];
//     let seenInFile = new Set();
//     let duplicatesInFile = [];
//     let rowErrors = [];

//     worksheet.eachRow((row, rowNumber) => {
//       if (rowNumber === 1) return; // skip header
//       if (!row.getCell(1).value && !row.getCell(2).value) return; // skip empty row

//       let subject = row.getCell(1).value?.toString().trim();
//       let questionText = row.getCell(2).value?.toString().trim();

//       let key = `${subject}::${questionText}`;

//       if (seenInFile.has(key)) {
//         duplicatesInFile.push({ row: rowNumber, subject, questionText });
//         return;
//       }
//       seenInFile.add(key);

//       let data = {
//         subject,
//         questionText,
//         marks: Number(row.getCell(3).value),
//         hasNegativeMark: toBool(row.getCell(4).value),
//         difficulty: row.getCell(5).value?.toString().toLowerCase(),
//         questionType: row.getCell(6).value?.toString(),
//         options: [
//           { text: row.getCell(7).value, isCorrect: toBool(row.getCell(8).value) },
//           { text: row.getCell(9).value, isCorrect: toBool(row.getCell(10).value) },
//           { text: row.getCell(11).value, isCorrect: toBool(row.getCell(12).value) },
//           { text: row.getCell(13).value, isCorrect: toBool(row.getCell(14).value) },
//         ],
//         correctAnswer: row.getCell(15).value,
//         correctAnswers: row.getCell(16).value
//           ? String(row.getCell(16).value).split(",").map((a) => a.trim())
//           : [],
//         explanation: row.getCell(17).value,
//         tags: row.getCell(18).value
//           ? String(row.getCell(18).value).split(",").map((t) => t.trim())
//           : [],
//         createdBy: req.user ? req.user._id : new mongoose.Types.ObjectId(),
//       };

//       // ✅ Validation
//       if (!data.subject || !data.questionText) {
//         rowErrors.push(`Row ${rowNumber}: Missing subject or question text`);
//         return;
//       }

//       if (isNaN(data.marks) || data.marks < 1 || data.marks > 20) {
//         rowErrors.push(`Row ${rowNumber}: Invalid marks (must be 1–20)`);
//         return;
//       }

//       if (!["easy", "medium", "hard"].includes(data.difficulty)) {
//         rowErrors.push(`Row ${rowNumber}: Invalid difficulty`);
//         return;
//       }

//       if (!["MCQ", "MSQ", "Text", "Code"].includes(data.questionType)) {
//         rowErrors.push(`Row ${rowNumber}: Invalid questionType`);
//         return;
//       }

//       questions.push(data);
//     });

//     if (questions.length === 0) {
//       return res.status(400).json({
//         error: "No valid questions found in file",
//         duplicatesInFile,
//         rowErrors,
//       });
//     }

//     // ✅ Check duplicates in DB
//     const dbDuplicates = await Question.find({
//       $or: questions.map((q) => ({
//         subject: q.subject,
//         questionText: q.questionText,
//       })),
//     }).select("subject questionText");

//     let duplicatesInDB = dbDuplicates.map((d) => ({
//       subject: d.subject,
//       questionText: d.questionText,
//     }));

//     // ✅ Filter out duplicates before inserting
//     const uniqueQuestions = questions.filter(
//       (q) =>
//         !duplicatesInDB.some(
//           (d) => d.subject === q.subject && d.questionText === q.questionText
//         )
//     );

//     if (uniqueQuestions.length > 0) {
//       await Question.insertMany(uniqueQuestions);
//     }

//     res.json({
//       message: "Upload processed",
//       insertedCount: uniqueQuestions.length,
//       duplicatesInFile,
//       duplicatesInDB,
//       rowErrors,
//     });
//   } catch (error) {
//     console.error("Upload Excel Error:", error);
//     res.status(500).json({ error: error.message || "Failed to upload Excel" });
//   }
// };

exports.uploadQuestion = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const workbook = new ExcelJS.Workbook();

    if (req.file.buffer) {
      await workbook.xlsx.load(req.file.buffer);
    } else if (req.file.path) {
      await workbook.xlsx.readFile(req.file.path);
    } else {
      return res.status(400).json({ error: "Invalid file upload" });
    }

    // fallback to first worksheet if "Questions" not found
    const worksheet =
      workbook.getWorksheet("Questions") || workbook.worksheets[0];

    const toBool = (val) => {
      if (val === true || val === "true" || val === "TRUE") return true;
      return false;
    };

    // ✅ New headers (removed isCorrect columns)
    const expectedHeaders = [
      "subject",
      "questionText",
      "marks",
      "hasNegativeMark",
      "difficulty",
      "questionType",
      "options[0].text",
      "options[1].text",
      "options[2].text",
      "options[3].text",
      "correctAnswer",
      "correctAnswers",
      "explanation",
      "tags",
    ];

    // ✅ Read and validate headers
    const uploadedHeaders = worksheet
      .getRow(1)
      .values.slice(1)
      .map((h) => h?.toString().trim());
    if (
      uploadedHeaders.length !== expectedHeaders.length ||
      !uploadedHeaders.every((header, idx) => header === expectedHeaders[idx])
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Excel file. Please use the updated template.",
      });
    }

    let questions = [];
    let seenInFile = new Set();
    let duplicatesInFile = [];
    let rowErrors = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // skip header
      if (!row.getCell(1).value && !row.getCell(2).value) return; // skip empty row

      let subject = row.getCell(1).value?.toString().trim();
      let questionText = row.getCell(2).value?.toString().trim();
      let key = `${subject}::${questionText}`;

      if (seenInFile.has(key)) {
        duplicatesInFile.push({ row: rowNumber, subject, questionText });
        return;
      }
      seenInFile.add(key);

      const questionType = row.getCell(6).value?.toString().trim();
      const correctAnswer = row.getCell(11).value?.toString().trim() || "";
      const correctAnswers = row.getCell(12).value
        ? String(row.getCell(12).value)
            .split(",")
            .map((a) => a.trim())
        : [];

      // ✅ Build options dynamically
      const optionsTexts = [
        row.getCell(7).value?.toString().trim() || "",
        row.getCell(8).value?.toString().trim() || "",
        row.getCell(9).value?.toString().trim() || "",
        row.getCell(10).value?.toString().trim() || "",
      ];

      const options = optionsTexts.map((optText) => {
        let isCorrect = false;

        if (["MCQ", "Text", "Code"].includes(questionType)) {
          // Single correct answer
          isCorrect = optText === correctAnswer;
        } else if (questionType === "MSQ") {
          // Multiple correct answers
          isCorrect = correctAnswers.includes(optText);
        }

        return { text: optText, isCorrect };
      });

      let data = {
        subject,
        questionText,
        marks: Number(row.getCell(3).value),
        hasNegativeMark: toBool(row.getCell(4).value),
        difficulty: row.getCell(5).value?.toString().toLowerCase(),
        questionType,
        options,
        correctAnswer,
        correctAnswers,
        explanation: row.getCell(13).value,
        tags: row.getCell(14).value
          ? String(row.getCell(14).value)
              .split(",")
              .map((t) => t.trim())
          : [],
        createdBy: req.user ? req.user._id : new mongoose.Types.ObjectId(),
      };

      // ✅ Validation
      if (!data.subject || !data.questionText) {
        rowErrors.push(`Row ${rowNumber}: Missing subject or question text`);
        return;
      }

      if (isNaN(data.marks) || data.marks < 1 || data.marks > 20) {
        rowErrors.push(`Row ${rowNumber}: Invalid marks (must be 1–20)`);
        return;
      }

      if (!["easy", "medium", "hard"].includes(data.difficulty)) {
        rowErrors.push(`Row ${rowNumber}: Invalid difficulty`);
        return;
      }

      if (!["MCQ", "MSQ", "Text", "Code"].includes(data.questionType)) {
        rowErrors.push(`Row ${rowNumber}: Invalid questionType`);
        return;
      }

      questions.push(data);
    });

    if (questions.length === 0) {
      return res.status(400).json({
        error: "No valid questions found in file",
        duplicatesInFile,
        rowErrors,
      });
    }

    // ✅ Check duplicates in DB
    const dbDuplicates = await Question.find({
      $or: questions.map((q) => ({
        subject: q.subject,
        questionText: q.questionText,
      })),
    }).select("subject questionText");

    let duplicatesInDB = dbDuplicates.map((d) => ({
      subject: d.subject,
      questionText: d.questionText,
    }));

    // ✅ Filter out duplicates before inserting
    const uniqueQuestions = questions.filter(
      (q) =>
        !duplicatesInDB.some(
          (d) => d.subject === q.subject && d.questionText === q.questionText
        )
    );

    if (uniqueQuestions.length > 0) {
      await Question.insertMany(uniqueQuestions);
    }

    res.json({
      message: "Upload processed",
      insertedCount: uniqueQuestions.length,
      duplicatesInFile,
      duplicatesInDB,
      rowErrors,
    });
  } catch (error) {
    console.error("Upload Excel Error:", error);
    res.status(500).json({ error: error.message || "Failed to upload Excel" });
  }
};
