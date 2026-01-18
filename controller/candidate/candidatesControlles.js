const Candidate = require("../../model/candidate/candidateModel");
const { isValid, isValidObjectId, isValidRequestBody, isValidEmail, isValidName, isValidPassword } = require("../../validator/validator");
const bcrypt = require('bcrypt'); // Add this if not already present (assuming it's used like in admin)
const nodemailer = require('nodemailer'); // Add this if not already present
const path = require('path'); // For attachment path
// ==================== CREATE CANDIDATE ====================
// const createCandidate = async (req, res) => {
//   try {
//     const requestBody = req.body;

//     // Check if request body is empty
//     if (!isValidRequestBody(requestBody)) {
//       return res.status(400).json({
//         status: false,
//         message: "Request body cannot be empty"
//       });
//     }

//     // Extract and validate required fields
//     const { name, email, password, rollNumber, exam ,age} = requestBody;

//     // Validate name
//     if (!isValid(name) || !isValidName(name)) {
//       return res.status(400).json({
//         status: false,
//         message: "Name is required and should contain only letters and spaces"
//       });
//     }
//     if (age<6 && age>50){
//       return res.status(400).json({
//         status: false,
//         message: "Age is required and should contain only letters Betwenn 6 to 50"
//       });
//     }
//     // Validate email
//     if (!isValid(email) || !isValidEmail(email)) {
//       return res.status(400).json({
//         status: false,
//         message: "Valid email is required"
//       });
//     }

//     // Validate password
//     if (!isValid(password) || !isValidPassword(password)) {
//       return res.status(400).json({
//         status: false,
//         message: "Password must be 8-15 characters with at least one digit, one uppercase, one lowercase letter"
//       });
//     }

//     // Validate roll number if provided
//     if (rollNumber && typeof rollNumber !== 'string') {
//       return res.status(400).json({
//         status: false,
//         message: "Roll number must be a string"
//       });
//     }

//     // Validate exam ID if provided
//     if (exam && !isValidObjectId(exam)) {
//       return res.status(400).json({
//         status: false,
//         message: "Invalid exam ID format"
//       });
//     }

//     // Check for duplicate email
//     const existingEmail = await Candidate.findOne({ email: email.toLowerCase() });
//     if (existingEmail) {
//       return res.status(409).json({
//         status: false,
//         message: "Email already exists"
//       });
//     }

//     // Check for duplicate roll number if provided
//     if (rollNumber) {
//       const existingRollNumber = await Candidate.findOne({ rollNumber });
//       if (existingRollNumber) {
//         return res.status(409).json({
//           status: false,
//           message: "Roll number already exists"
//         });
//       }
//     }

//     // Create candidate data object
//     const candidateData = {
//       name: name.trim(),
//       email: email.toLowerCase().trim(),
//       password,
//       // status: "pending"
//     };

//     // Add optional fields if provided
//     if (rollNumber) candidateData.rollNumber = rollNumber.trim();
//     if (exam) candidateData.exam = exam;
//     if (age) candidateData.age = age;



//     // Create candidate
//     const newCandidate = await Candidate.create(candidateData);

//     // Remove password from response
//     const candidateResponse = newCandidate.toObject();
//     delete candidateResponse.password;

//     return res.status(201).json({
//       status: true,
//       message: "Candidate created successfully",
//       data: candidateResponse
//     });

//   } catch (error) {
//     console.error("Error creating candidate:", error);
//     return res.status(500).json({
//       status: false,
//       message: "Internal server error",
//       error: error.message
//     });
//   }
// };



const createCandidate = async (req, res) => {
  try {
    const requestBody = req.body;

    // Check if request body is empty
    if (!isValidRequestBody(requestBody)) {
      return res.status(400).json({
        status: false,
        message: "Request body cannot be empty"
      });
    }

    // Extract and validate required fields
    const { name, email, password, rollNumber, exam, age, permissions, active } = requestBody;

    // Validate name
    if (!isValid(name) || !isValidName(name)) {
      return res.status(400).json({
        status: false,
        message: "Name is required and should contain only letters and spaces"
      });
    }

    // Validate age if provided
    // if (age !== undefined) {
    //   if (typeof age !== 'number' || age < 6 || age > 50) {
    //     return res.status(400).json({
    //       status: false,
    //       message: "Age must be a number between 6 and 50"
    //     });
    //   }
    // }

    // Validate email
    if (!isValid(email) || !isValidEmail(email)) {
      return res.status(400).json({
        status: false,
        message: "Valid email is required"
      });
    }

    // Validate password
    if (!isValid(password) || !isValidPassword(password)) {
      return res.status(400).json({
        status: false,
        message: "Password must be 8-15 characters with at least one digit, one uppercase, one lowercase letter"
      });
    }

    // Validate roll number if provided
    if (rollNumber && typeof rollNumber !== 'string') {
      return res.status(400).json({
        status: false,
        message: "Roll number must be a string"
      });
    }

    // Validate exam ID if provided
    if (exam && !isValidObjectId(exam)) {
      return res.status(400).json({
        status: false,
        message: "Invalid exam ID format"
      });
    }

    // Check for duplicate email
    const existingEmail = await Candidate.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(409).json({
        status: false,
        message: "Email already exists"
      });
    }

    // Check for duplicate roll number if provided
    if (rollNumber) {
      const existingRollNumber = await Candidate.findOne({ rollNumber });
      if (existingRollNumber) {
        return res.status(409).json({
          status: false,
          message: "Roll number already exists"
        });
      }
    }

    // Hash password
    // const saltRounds = 10;
    // const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create candidate data object
    const candidateData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: password,  // Use hashed password
      active: active,
      // status: "pending"
      permissions: permissions || {
        candidateAccess: isFirstAdmin || role === "superadmin" || role === "candidateAccess",
        candidateDashboard: isFirstAdmin || role === "superadmin" || role === "candidateDashboard",
        candidateAllArea: isFirstAdmin || role === "superadmin" || role === "candidateAllArea",

      }
    };

    // Add optional fields if provided
    if (rollNumber) candidateData.rollNumber = rollNumber.trim();
    if (exam) candidateData.exam = exam;
    if (age !== undefined) candidateData.age = age;

    // Create candidate
    const newCandidate = await Candidate.create(candidateData);

    // Send welcome email with details and attached company image template
    const transporter = nodemailer.createTransport({
      service: 'gmail', // Replace with your email service
      auth: {
        user: process.env.EMAIL_USER || 'your-email@example.com',
        pass: process.env.EMAIL_PASS || 'your-email-password'
      }
    });

    // Format optional fields for the email
    let optionalDetails = '';
    if (rollNumber) optionalDetails += `<tr style="background-color: #f2f2f2;"><td style="padding: 10px; border: 1px solid #ddd;"><strong>Roll Number:</strong></td><td style="padding: 10px; border: 1px solid #ddd;">${rollNumber}</td></tr>`;
    if (exam) optionalDetails += `<tr><td style="padding: 10px; border: 1px solid #ddd;"><strong>Exam ID:</strong></td><td style="padding: 10px; border: 1px solid #ddd;">${exam}</td></tr>`;
    // if (age !== undefined) optionalDetails += `<tr style="background-color: #f2f2f2;"><td style="padding: 10px; border: 1px solid #ddd;"><strong>Age:</strong></td><td style="padding: 10px; border: 1px solid #ddd;">${age}</td></tr>`;

    const mailOptions = {
      from: process.env.EMAIL_FROM || 'no-reply@i2iindustry.com',
      to: candidateData.email,
      subject: 'Welcome to i2i Industry Private Limited - Candidate Account Created',
      html: `
        <html>
          <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
              <tr>
                <td style="background-color: #4CAF50; padding: 20px; text-align: center; color: white;">
                  <h1 style="margin: 0;">Welcome to i2i Industry Private Limited!</h1>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px;">
                  <p>Dear ${candidateData.name},</p>
                  <p>Your candidate account has been successfully created. We're excited to have you on board!</p>
                  <h2 style="color: #4CAF50;">Account Details:</h2>
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr style="background-color: #f2f2f2;">
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Name:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${candidateData.name}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Email:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${candidateData.email}</td>
                    </tr>
                     <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Password:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${req.body.password}</td>
                    </tr>
                    ${optionalDetails}
                     <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Login Here:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;"><a href="https://cbt.excob.com">cbt.excob.com</a></td>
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
      //     filename: 'cxcob.jpeg',
      //     path: path.join(process.cwd(), 'public', 'cxcob.jpeg')
      //   }
      // ]
    };

    await transporter.sendMail(mailOptions);
    console.log(`📧 Welcome email sent to ${candidateData.email}`);

    // Remove password from response
    const candidateResponse = newCandidate.toObject();
    delete candidateResponse.password;

    return res.status(201).json({
      status: true,
      message: "Candidate created successfully",
      data: candidateResponse
    });

  } catch (error) {
    console.error("Error creating candidate:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// === condidates login routes ===   /candidate/login

// adjust path as per your project

// Candidate Login
const candidateLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email exists
    const candidate = await Candidate.findOne({ email });
    if (!candidate) {
      return res.status(401).json({
        status: false,
        message: "Invalid credentials",
      });
    }

    // Verify password
    const isPasswordValid = await candidate.verifyPassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        status: false,
        message: "Invalid credentials",
      });
    }

    // Success
    return res.status(200).json({
      status: true,
      message: "Login successful",
      data: candidate,
    });

  } catch (error) {
    console.error("Error candidate login:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};



// ==================== GET ALL CANDIDATES ====================
const getAllCandidates = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;

    // Build filter object
    const filter = {};

    if (status) {
      if (!["pending", "in-progress", "completed", "disqualified", "active", "in-active"].includes(status)) {
        return res.status(400).json({
          status: false,
          message: "Invalid status filter"
        });
      }
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get candidates with pagination
    const candidates = await Candidate.find(filter)
      .select('-password')
      .populate('exam', 'title duration')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalCandidates = await Candidate.countDocuments(filter);
    const totalPages = Math.ceil(totalCandidates / parseInt(limit));

    return res.status(200).json({
      status: true,
      message: "Candidates retrieved successfully",
      data: {
        candidates,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCandidates,
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error("Error getting candidates:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== GET CANDIDATE BY ID ====================
const getCandidateById = async (req, res) => {
  try {
    const { candidateId } = req.params;

    // Validate candidate ID
    if (!isValidObjectId(candidateId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid candidate ID format"
      });
    }

    // Find candidate
    const candidate = await Candidate.findById(candidateId)
      .select('-password')
      .populate('exam', 'title duration totalQuestions');

    if (!candidate) {
      return res.status(404).json({
        status: false,
        message: "Candidate not found"
      });
    }

    return res.status(200).json({
      status: true,
      message: "Candidate retrieved successfully",
      data: candidate
    });

  } catch (error) {
    console.error("Error getting candidate:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== UPDATE CANDIDATE ====================
const updateCandidate = async (req, res) => {
  try {
    const { candidateId } = req.params;
    const requestBody = req.body;

    // Validate candidate ID
    if (!isValidObjectId(candidateId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid candidate ID format"
      });
    }

    // Check if request body is empty
    if (!isValidRequestBody(requestBody)) {
      return res.status(400).json({
        status: false,
        message: "Request body cannot be empty"
      });
    }

    // Find candidate
    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({
        status: false,
        message: "Candidate not found"
      });
    }

    const { name, email, rollNumber, exam, status } = requestBody;
    const updateData = {};

    // Validate and update name
    if (name !== undefined) {
      if (!isValid(name) || !isValidName(name)) {
        return res.status(400).json({
          status: false,
          message: "Name should contain only letters and spaces"
        });
      }
      updateData.name = name.trim();
    }

    // Validate and update email
    if (email !== undefined) {
      if (!isValid(email) || !isValidEmail(email)) {
        return res.status(400).json({
          status: false,
          message: "Valid email is required"
        });
      }

      // Check for duplicate email
      const existingEmail = await Candidate.findOne({
        email: email.toLowerCase(),
        _id: { $ne: candidateId }
      });
      if (existingEmail) {
        return res.status(409).json({
          status: false,
          message: "Email already exists"
        });
      }
      updateData.email = email.toLowerCase().trim();
    }

    // Validate and update password
    // if (password !== undefined) {
    //   if (!isValid(password) || !isValidPassword(password)) {
    //     return res.status(400).json({
    //       status: false,
    //       message: "Password must be 8-15 characters with at least one digit, one uppercase, one lowercase letter"
    //     });
    //   }
    //   updateData.password = password;
    // }

    // Validate and update roll number
    if (rollNumber !== undefined) {
      if (rollNumber && typeof rollNumber !== 'string') {
        return res.status(400).json({
          status: false,
          message: "Roll number must be a string"
        });
      }

      // Check for duplicate roll number
      if (rollNumber) {
        const existingRollNumber = await Candidate.findOne({
          rollNumber,
          _id: { $ne: candidateId }
        });
        if (existingRollNumber) {
          return res.status(409).json({
            status: false,
            message: "Roll number already exists"
          });
        }
      }
      updateData.rollNumber = rollNumber ? rollNumber.trim() : null;
    }

    // Validate and update exam
    if (exam !== undefined) {
      if (exam && !isValidObjectId(exam)) {
        return res.status(400).json({
          status: false,
          message: "Invalid exam ID format"
        });
      }
      updateData.exam = exam || null;
    }

    // Validate and update status
    if (status !== undefined) {
      if (!["pending", "in-progress", "completed", "disqualified"].includes(status)) {
        return res.status(400).json({
          status: false,
          message: "Invalid status. Must be one of: pending, in-progress, completed, disqualified"
        });
      }
      updateData.status = status;
    }

    // Update candidate
    const updatedCandidate = await Candidate.findByIdAndUpdate(
      candidateId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password').populate('exam', 'title duration');

    return res.status(200).json({
      status: true,
      message: "Candidate updated successfully",
      data: updatedCandidate
    });

  } catch (error) {
    console.error("Error updating candidate:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== DELETE CANDIDATE ====================
const deleteCandidate = async (req, res) => {
  try {
    const { candidateId } = req.params;

    // Validate candidate ID
    if (!isValidObjectId(candidateId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid candidate ID format"
      });
    }

    // Find and delete candidate
    const candidate = await Candidate.findByIdAndDelete(candidateId);

    if (!candidate) {
      return res.status(404).json({
        status: false,
        message: "Candidate not found"
      });
    }

    return res.status(200).json({
      status: true,
      message: "Candidate deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting candidate:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== BULK DELETE CANDIDATES ====================
const bulkDeleteCandidates = async (req, res) => {
  try {
    const { candidateIds } = req.body;

    // Validate request body
    if (!candidateIds || !Array.isArray(candidateIds) || candidateIds.length === 0) {
      return res.status(400).json({
        status: false,
        message: "candidateIds array is required and cannot be empty"
      });
    }

    // Validate all candidate IDs
    for (const id of candidateIds) {
      if (!isValidObjectId(id)) {
        return res.status(400).json({
          status: false,
          message: `Invalid candidate ID format: ${id}`
        });
      }
    }

    // Delete candidates
    const result = await Candidate.deleteMany({ _id: { $in: candidateIds } });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        status: false,
        message: "No candidates found to delete"
      });
    }

    return res.status(200).json({
      status: true,
      message: `${result.deletedCount} candidate(s) deleted successfully`
    });

  } catch (error) {
    console.error("Error bulk deleting candidates:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== UPDATE CANDIDATE STATUS ====================
const updateCandidateStatus = async (req, res) => {
  try {
    const { candidateId } = req.params;
    const { status } = req.body;

    // Validate candidate ID
    if (!isValidObjectId(candidateId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid candidate ID format"
      });
    }

    // Validate status
    if (!status || !["pending", "in-progress", "completed", "disqualified"].includes(status)) {
      return res.status(400).json({
        status: false,
        message: "Valid status is required. Must be one of: pending, in-progress, completed, disqualified"
      });
    }

    // Find and update candidate status
    const candidate = await Candidate.findByIdAndUpdate(
      candidateId,
      { status },
      { new: true, runValidators: true }
    ).select('-password').populate('exam', 'title duration');

    if (!candidate) {
      return res.status(404).json({
        status: false,
        message: "Candidate not found"
      });
    }

    return res.status(200).json({
      status: true,
      message: "Candidate status updated successfully",
      data: candidate
    });

  } catch (error) {
    console.error("Error updating candidate status:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== ASSIGN EXAM TO CANDIDATE ====================
const assignExamToCandidate = async (req, res) => {
  try {
    const { candidateId } = req.params;
    const { examId } = req.body;

    // Validate candidate ID
    if (!isValidObjectId(candidateId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid candidate ID format"
      });
    }

    // Validate exam ID
    if (!examId || !isValidObjectId(examId)) {
      return res.status(400).json({
        status: false,
        message: "Valid exam ID is required"
      });
    }

    // Find and update candidate
    const candidate = await Candidate.findByIdAndUpdate(
      candidateId,
      { exam: examId },
      { new: true, runValidators: true }
    ).select('-password').populate('exam', 'title duration totalQuestions');

    if (!candidate) {
      return res.status(404).json({
        status: false,
        message: "Candidate not found"
      });
    }

    return res.status(200).json({
      status: true,
      message: "Exam assigned to candidate successfully",
      data: candidate
    });

  } catch (error) {
    console.error("Error assigning exam to candidate:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== GET CANDIDATES BY EXAM ====================
const getCandidatesByExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const { page = 1, limit = 10, status } = req.query;

    // Validate exam ID
    if (!isValidObjectId(examId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid exam ID format"
      });
    }

    // Build filter
    const filter = { exam: examId };
    if (status && ["pending", "in-progress", "completed", "disqualified"].includes(status)) {
      filter.status = status;
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get candidates
    const candidates = await Candidate.find(filter)
      .select('-password')
      .populate('exam', 'title duration')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalCandidates = await Candidate.countDocuments(filter);
    const totalPages = Math.ceil(totalCandidates / parseInt(limit));

    return res.status(200).json({
      status: true,
      message: "Candidates retrieved successfully",
      data: {
        candidates,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCandidates,
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error("Error getting candidates by exam:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== GET CANDIDATE STATISTICS ====================
const getCandidateStatistics = async (req, res) => {
  try {
    // Get statistics
    const totalCandidates = await Candidate.countDocuments();
    const pendingCandidates = await Candidate.countDocuments({ status: 'pending' });
    const inProgressCandidates = await Candidate.countDocuments({ status: 'in-progress' });
    const completedCandidates = await Candidate.countDocuments({ status: 'completed' });
    const disqualifiedCandidates = await Candidate.countDocuments({ status: 'disqualified' });

    // Get recent candidates (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentCandidates = await Candidate.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    return res.status(200).json({
      status: true,
      message: "Statistics retrieved successfully",
      data: {
        totalCandidates,
        pendingCandidates,
        inProgressCandidates,
        completedCandidates,
        disqualifiedCandidates,
        recentCandidates,
        statusDistribution: {
          pending: pendingCandidates,
          inProgress: inProgressCandidates,
          completed: completedCandidates,
          disqualified: disqualifiedCandidates
        }
      }
    });

  } catch (error) {
    console.error("Error getting candidate statistics:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== SEARCH CANDIDATES ====================
const searchCandidates = async (req, res) => {
  try {
    const { query, page = 1, limit = 10 } = req.query;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        status: false,
        message: "Search query is required"
      });
    }

    // Build search filter
    const searchFilter = {
      $or: [
        { name: { $regex: query.trim(), $options: 'i' } },
        { email: { $regex: query.trim(), $options: 'i' } },
        { rollNumber: { $regex: query.trim(), $options: 'i' } }
      ]
    };

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Search candidates
    const candidates = await Candidate.find(searchFilter)
      .select('-password')
      .populate('exam', 'title duration')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalCandidates = await Candidate.countDocuments(searchFilter);
    const totalPages = Math.ceil(totalCandidates / parseInt(limit));

    return res.status(200).json({
      status: true,
      message: "Search completed successfully",
      data: {
        candidates,
        searchQuery: query.trim(),
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCandidates,
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error("Error searching candidates:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

module.exports = {
  createCandidate,
  getAllCandidates,
  getCandidateById,
  updateCandidate,
  deleteCandidate,
  bulkDeleteCandidates,
  updateCandidateStatus,
  assignExamToCandidate,
  getCandidatesByExam,
  getCandidateStatistics,
  searchCandidates,
  candidateLogin
};
