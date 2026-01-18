const adminModel = require("../../model/admin/adminModel"); // adjust path if needed
const bcrypt = require("bcrypt");
const Admin = require("../../model/admin/adminModel");
const Candidate = require("../../model/candidate/candidateModel");
const Exam = require("../../model/examBuilder/examBuilderModel");
const Question = require("../../model/questionBank/questionModel");
const Session = require("../../model/session/Session");
const jwt = require("jsonwebtoken");
const { isValid, isValidObjectId, isValidRequestBody, isValidEmail, isValidName, isValidPassword } = require("../../validator/validator");
const nodemailer = require('nodemailer');
const path = require('path'); // Ensure this is at the top

const getAllAdminss = async (req, res) => {
  try {
    const { id } = req.params;
    let admins;
    if (id) {
      admins = await adminModel.findById(id).select("-password -isDeleted"); // hide password
      if (!admins) {
        return res.status(404).json({ success: false, message: "Admin not found" });
      }
    } else {
      admins = await adminModel.find({ isDeleted: false }).select("-password -isDeleted");
    }

    res.status(200).json({ success: true, data: admins });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

const getAdminss = async (req, res) => {
  try {
    const { id } = req.params;
    let admins;
    if (id) {
      admins = await adminModel.findById(id).select("-password -isDeleted"); // hide password
      if (!admins) {
        return res.status(404).json({ success: false, message: "Admin not found" });
      }
    } else {
      admins = await adminModel.find({ isDeleted: false }).select("-password -isDeleted");
    }

    res.status(200).json({ success: true, data: admins });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

// ✅ UPDATE API: update admin details
const updateAdmins = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    // If password is provided, hash it
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 12);
    }
    const updatedAdmin = await adminModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).select("-password");
    if (!updatedAdmin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }
    res.status(200).json({ success: true, data: updatedAdmin });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

// ==================== ADMIN AUTHENTICATION ====================

// Admin Login
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        status: false,
        message: "Email and password are required"
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        status: false,
        message: "Invalid email format"
      });
    }

    // Find admin by email
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(401).json({
        status: false,
        message: "Invalid credentials"
      });

    }
    if (admin.isDeleted) {
      return res.status(403).json({
        status: false,
        message: "Account has been deleted plz contact support"
      })
    };

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, admin.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        status: false,
        message: "Invalid credentials"
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        adminId: admin._id,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions
      },
      process.env.JWT_ACCESS_SECRET || "admin_secret_key",
      { expiresIn: "24h" }
    );

    // Remove password from response
    const adminResponse = admin.toObject();
    delete adminResponse.password;

    return res.status(200).json({
      status: true,
      message: "Admin login successful",
      data: {
        admin: adminResponse,
        token
      }
    });

  } catch (error) {
    console.error("Admin login error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Admin Registration (Super Admin only)
const adminRegister = async (req, res) => {
  try {
    const { name, email, password, role, permissions } = req.body;

    console.log("req.body--------", req.body)

    // Validate input
    if (!isValidRequestBody(req.body)) {
      return res.status(400).json({
        status: false,
        message: "Request body cannot be empty"
      });
    }

    if (!isValid(name) || !isValidName(name)) {
      return res.status(400).json({
        status: false,
        message: "Valid name is required"
      });
    }

    if (!isValid(email) || !isValidEmail(email)) {
      return res.status(400).json({
        status: false,
        message: "Valid email is required"
      });
    }

    if (!isValid(password) || !isValidPassword(password)) {
      return res.status(400).json({
        status: false,
        message: "Password must be 8-15 characters with at least one digit, one uppercase, one lowercase letter"
      });
    }

    // if (role && !["superadmin", "examadmin", "proctor"].includes(role)) {
    //   return res.status(400).json({
    //     status: false,
    //     message: "Invalid role. Must be one of: superadmin, examadmin, proctor"
    //   });
    // }

    // Check for duplicate email
    const existingAdmin = await Admin.findOne({ email: email.toLowerCase() });
    console.log("existingAdmin", existingAdmin)
    if (existingAdmin) {
      return res.status(409).json({
        status: false,
        message: "Email already exists"
      });
    }

    // Check if this is the first admin (bootstrap case)
    const totalAdmins = await Admin.countDocuments();
    const isFirstAdmin = totalAdmins === 0;

    console.log(`🔍 Total admins in system: ${totalAdmins}`);
    console.log(`🔍 Is first admin: ${isFirstAdmin}`);
    console.log(`🔍 Request admin info:`, req.admin);

    // For subsequent admins, check if requester is superadmin
    // if (!isFirstAdmin) {
    //   // Check if request has admin info (from authenticated routes)
    //   if (!req.admin || req.admin.role !== "superadmin") {
    //     console.log(`❌ Access denied: req.admin=${req.admin}, role=${req.admin?.role}`);
    //     return res.status(403).json({
    //       status: false,
    //       message: "Access denied. Only superadmin can create new admin accounts."
    //     });
    //   }
    //   console.log(`✅ Access granted for admin: ${req.admin.role}`);
    // } else {
    //   console.log(`🚀 Bootstrap mode: Creating first superadmin`);
    // }

    // Special case: If this is a bootstrap request and there are existing admins,
    // allow it only if explicitly requested (for system recovery)
    // if (!isFirstAdmin && req.body.forceBootstrap === true) {
    //   console.log(`🚨 Force bootstrap requested - bypassing auth check`);
    // }

    // Hash password
    // const saltRounds = 10;
    // const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create admin data
    const adminData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: password,
      role: isFirstAdmin ? "superadmin" : (role || "admin"),
      permissions: permissions || {
        manageCandidates: isFirstAdmin || role === "superadmin" || role === "manageCandidates",
        manageExams: isFirstAdmin || role === "superadmin" || role === "manageExams",
        viewReports: isFirstAdmin || role === "superadmin" || role === "viewReports",
        monitorLive: isFirstAdmin || role === "superadmin" || role === "monitorLive",
        adminDashboard: isFirstAdmin || role === "superadmin" || role === "adminAll",
        adminAllArea: isFirstAdmin || role === "superadmin" || role === "adminAll",
        manageAccess: isFirstAdmin || role === "superadmin" || role === "manageAccess"
      }
    };

    if (isFirstAdmin) {
      console.log("🚀 Creating first superadmin account");
    }

    // Create admin
    const newAdmin = await Admin.create(adminData);


    // Send welcome email with details and attached company image template
    const transporter = nodemailer.createTransport({
      service: 'gmail', // Replace with your email service (e.g., 'gmail', 'outlook', or custom SMTP host)
      auth: {
        user: process.env.EMAIL_USER || 'no-reply@i2iindustry.com', // Use environment variables for security
        pass: process.env.EMAIL_PASS || 'xfmss worfn xbbfk pfhk'
      }
    });

    // Format permissions nicely for the email
    const permissionsList = Object.entries(adminData.permissions)
      .filter(([key, value]) => value)
      .map(([key]) => `<li>${key}</li>`)
      .join('');

    const mailOptions = {
      from: process.env.EMAIL_FROM || 'no-reply@i2iindustry.com',
      to: adminData.email,
      subject: 'Welcome to i2i Industry Private Limited- Admin Account Created',
      html: `
        <html>
          <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
              <tr>
                <td style="background-color: #21771a; padding: 20px; text-align: center; color: white;">
                  <h1 style="margin: 0;">Welcome to Your Company!</h1>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px;">
                  <p>Dear ${adminData.name},</p>
                  <p>Your admin account has been successfully created. We're excited to have you on board!</p>
                  <h2 style="color: #4CAF50;">Account Details:</h2>
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr style="background-color: #f2f2f2;">
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Name:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${adminData.name}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Email:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${adminData.email}</td>
                    </tr>
                     <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Password:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${req.body.password}</td>
                    </tr>
                     <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Login Here:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;"><a href="https://cbt.excob.com">cbt.excob.com</a></td>
                    </tr>
                    <tr style="background-color: #f2f2f2;">
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Role:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">${adminData.role}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; border: 1px solid #ddd;"><strong>Permissions:</strong></td>
                      <td style="padding: 10px; border: 1px solid #ddd;">
                        <ul style="margin: 0; padding-left: 20px;">
                          ${permissionsList || '<li>All permissions granted</li>'}
                        </ul>
                      </td>
                    </tr>
                  </table>
                  <p style="margin-top: 20px;">Please log in using the email and password provided during registration. For security reasons, we recommend changing your password after your first login.</p>
                  <p>If you have any questions, feel free to contact our support team.</p>
                  <p>Best regards,<br>Your Company Team<br><a href="https://i2iindustry.com">yourcompany.com</a></p>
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
      //     path: path.join(process.cwd(), 'public', 'cxcob.jpeg')  // This should hit D:\PROJECTS\TASKManager\CBT\cbt_api\public\cxcob.jpeg
      //   }
      // ]
    };

    await transporter.sendMail(mailOptions);
    console.log(`📧 Welcome email sent to ${adminData.email}`);


    // Remove password from response
    const adminResponse = newAdmin.toObject();
    delete adminResponse.password;

    const message = isFirstAdmin
      ? "First superadmin account created successfully"
      : "Admin created successfully";

    return res.status(201).json({
      status: true,
      message: message,
      data: adminResponse
    });

  } catch (error) {
    console.error("Admin registration error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== ADMIN MANAGEMENT ====================

// Get All Admins
const getAllAdmins = async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;

    // Build filter
    const filter = {};

    if (role && ["superadmin", "examadmin", "proctor"].includes(role)) {
      filter.role = role;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: 'i' } },
        { email: { $regex: search.trim(), $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get admins
    const admins = await Admin.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalAdmins = await Admin.countDocuments(filter);
    const totalPages = Math.ceil(totalAdmins / parseInt(limit));

    return res.status(200).json({
      status: true,
      message: "Admins retrieved successfully",
      data: {
        admins,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalAdmins,
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error("Error getting admins:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Get Admin by ID
const getAdminById = async (req, res) => {
  try {
    const { adminId } = req.params;

    if (!isValidObjectId(adminId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid admin ID format"
      });
    }

    const admin = await Admin.findById(adminId).select('-password');
    if (!admin) {
      return res.status(404).json({
        status: false,
        message: "Admin not found"
      });
    }

    return res.status(200).json({
      status: true,
      message: "Admin retrieved successfully",
      data: admin
    });

  } catch (error) {
    console.error("Error getting admin:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Update Admin
const updateAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;
    const requestBody = req.body;

    if (!isValidObjectId(adminId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid admin ID format"
      });
    }

    if (!isValidRequestBody(requestBody)) {
      return res.status(400).json({
        status: false,
        message: "Request body cannot be empty"
      });
    }

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({
        status: false,
        message: "Admin not found"
      });
    }

    const { name, email, password, role, permissions } = requestBody;
    const updateData = {};

    // Validate and update name
    if (name !== undefined) {
      if (!isValid(name) || !isValidName(name)) {
        return res.status(400).json({
          status: false,
          message: "Valid name is required"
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
      const existingAdmin = await Admin.findOne({
        email: email.toLowerCase(),
        _id: { $ne: adminId }
      });

      console.log("existingAdmin", existingAdmin)
      if (existingAdmin) {
        return res.status(409).json({
          status: false,
          message: "Email already exists"
        });
      }
      updateData.email = email.toLowerCase().trim();
    }

    // Validate and update password
    if (password !== undefined) {
      if (!isValid(password) || !isValidPassword(password)) {
        return res.status(400).json({
          status: false,
          message: "Password must be 8-15 characters with at least one digit, one uppercase, one lowercase letter"
        });
      }
      // Hash the new password
      const saltRounds = 10;
      updateData.password = await bcrypt.hash(password, saltRounds);
    }

    // Validate and update role
    if (role !== undefined) {
      if (!["superadmin", "examadmin", "proctor"].includes(role)) {
        return res.status(400).json({
          status: false,
          message: "Invalid role. Must be one of: superadmin, examadmin, proctor"
        });
      }
      updateData.role = role;
    }

    // Update permissions
    if (permissions !== undefined) {
      updateData.permissions = permissions;
    }

    // Update admin
    const updatedAdmin = await Admin.findByIdAndUpdate(
      adminId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    return res.status(200).json({
      status: true,
      message: "Admin updated successfully",
      data: updatedAdmin
    });

  } catch (error) {
    console.error("Error updating admin:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Delete Admin
const deleteAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;

    if (!isValidObjectId(adminId)) {
      return res.status(400).json({
        status: false,
        message: "Invalid admin ID format"
      });
    }

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({
        status: false,
        message: "Admin not found"
      });
    }

    // Prevent deletion of superadmin
    if (admin.role === "superadmin") {
      return res.status(403).json({
        status: false,
        message: "Cannot delete superadmin account"
      });
    }

    await Admin.findByIdAndDelete(adminId);

    return res.status(200).json({
      status: true,
      message: "Admin deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting admin:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== CANDIDATE MANAGEMENT (ADMIN ONLY) ====================

// Create Candidate (Admin only)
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
    const { name, email, password, rollNumber, exam } = requestBody;

    // Validate name
    if (!isValid(name) || !isValidName(name)) {
      return res.status(400).json({
        status: false,
        message: "Name is required and should contain only letters and spaces"
      });
    }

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

    // Hash password for candidate
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create candidate data object
    const candidateData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      status: "pending"
    };

    // Add optional fields if provided
    if (rollNumber) candidateData.rollNumber = rollNumber.trim();
    if (exam) candidateData.exam = exam;

    // Create candidate
    const newCandidate = await Candidate.create(candidateData);

    // Remove password from response
    const candidateResponse = newCandidate.toObject();
    delete candidateResponse.password;

    return res.status(201).json({
      status: true,
      message: "Candidate created successfully by admin",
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

// Get All Candidates (Admin only)
const getAllCandidates = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search, exam } = req.query;

    // Build filter object
    const filter = {};

    if (status) {
      if (!["pending", "in-progress", "completed", "disqualified"].includes(status)) {
        return res.status(400).json({
          status: false,
          message: "Invalid status filter"
        });
      }
      filter.status = status;
    }

    if (exam && isValidObjectId(exam)) {
      filter.exam = exam;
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
      message: "Candidates retrieved successfully by admin",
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

// Update Candidate (Admin only)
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

    const { name, email, password, rollNumber, exam, status } = requestBody;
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
    if (password !== undefined) {
      if (!isValid(password) || !isValidPassword(password)) {
        return res.status(400).json({
          status: false,
          message: "Password must be 8-15 characters with at least one digit, one uppercase, one lowercase letter"
        });
      }
      // Hash the new password
      const saltRounds = 10;
      updateData.password = await bcrypt.hash(password, saltRounds);
    }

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
      message: "Candidate updated successfully by admin",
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

// Delete Candidate (Admin only)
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
      message: "Candidate deleted successfully by admin"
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

// ==================== ADMIN DASHBOARD STATISTICS ====================

// Get Admin Dashboard Statistics
const getAdminDashboardStats = async (req, res) => {
  try {
    // Get counts
    const totalCandidates = await Candidate.countDocuments();
    const totalExams = await Exam.countDocuments();
    const totalQuestions = await Question.countDocuments();
    const totalAdmins = await Admin.countDocuments();

    // Get candidate status distribution
    const pendingCandidates = await Candidate.countDocuments({ status: 'pending' });
    const inProgressCandidates = await Candidate.countDocuments({ status: 'in-progress' });
    const completedCandidates = await Candidate.countDocuments({ status: 'completed' });
    const disqualifiedCandidates = await Candidate.countDocuments({ status: 'disqualified' });

    // Get recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentCandidates = await Candidate.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    const recentExams = await Exam.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    // Get admin role distribution
    const superAdmins = await Admin.countDocuments({ role: 'superadmin' });
    const examAdmins = await Admin.countDocuments({ role: 'examadmin' });
    const proctors = await Admin.countDocuments({ role: 'proctor' });

    return res.status(200).json({
      status: true,
      message: "Admin dashboard statistics retrieved successfully",
      data: {
        overview: {
          totalCandidates,
          totalExams,
          totalQuestions,
          totalAdmins
        },
        candidateStatus: {
          pending: pendingCandidates,
          inProgress: inProgressCandidates,
          completed: completedCandidates,
          disqualified: disqualifiedCandidates
        },
        recentActivity: {
          candidates: recentCandidates,
          exams: recentExams
        },
        adminRoles: {
          superadmin: superAdmins,
          examadmin: examAdmins,
          proctor: proctors
        }
      }
    });

  } catch (error) {
    console.error("Error getting admin dashboard stats:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// ==================== ADMIN PROFILE MANAGEMENT ====================

// Get Admin Profile
const getAdminProfile = async (req, res) => {
  try {
    const adminId = req.admin?.adminId; // From JWT token

    if (!adminId) {
      return res.status(401).json({
        status: false,
        message: "Unauthorized access"
      });
    }

    const admin = await Admin.findById(adminId).select('-password');
    if (!admin) {
      return res.status(404).json({
        status: false,
        message: "Admin not found"
      });
    }

    return res.status(200).json({
      status: true,
      message: "Admin profile retrieved successfully",
      data: admin
    });

  } catch (error) {
    console.error("Error getting admin profile:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Update Admin Profile
const updateAdminProfile = async (req, res) => {
  try {
    const adminId = req.admin?.adminId; // From JWT token
    const requestBody = req.body;

    if (!adminId) {
      return res.status(401).json({
        status: false,
        message: "Unauthorized access"
      });
    }

    if (!isValidRequestBody(requestBody)) {
      return res.status(400).json({
        status: false,
        message: "Request body cannot be empty"
      });
    }

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({
        status: false,
        message: "Admin not found"
      });
    }

    const { name, email, password, profileImg } = requestBody;
    const updateData = {};

    // Validate and update name
    if (name !== undefined) {
      if (!isValid(name) || !isValidName(name)) {
        return res.status(400).json({
          status: false,
          message: "Valid name is required"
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
      const existingAdmin = await Admin.findOne({
        email: email.toLowerCase(),
        _id: { $ne: adminId }
      });
      if (existingAdmin) {
        return res.status(409).json({
          status: false,
          message: "Email already exists"
        });
      }
      updateData.email = email.toLowerCase().trim();
    }

    // Validate and update password
    if (password !== undefined) {
      if (!isValid(password) || !isValidPassword(password)) {
        return res.status(400).json({
          status: false,
          message: "Password must be 8-15 characters with at least one digit, one uppercase, one lowercase letter"
        });
      }
      // Hash the new password
      const saltRounds = 10;
      updateData.password = await bcrypt.hash(password, saltRounds);
    }

    // Update profile image
    if (profileImg !== undefined) {
      updateData.profileImg = profileImg;
    }

    // Update admin
    const updatedAdmin = await Admin.findByIdAndUpdate(
      adminId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    return res.status(200).json({
      status: true,
      message: "Admin profile updated successfully",
      data: updatedAdmin
    });

  } catch (error) {
    console.error("Error updating admin profile:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

module.exports = {
  // Authentication
  adminLogin,
  adminRegister,
  getAdminss,
  updateAdmins,
  getAllAdminss,
  // Admin Management
  getAllAdmins,
  getAdminById,
  updateAdmin,
  deleteAdmin,

  // Candidate Management (Admin only)
  createCandidate,
  getAllCandidates,
  updateCandidate,
  deleteCandidate,

  // Dashboard
  getAdminDashboardStats,

  // Profile Management
  getAdminProfile,
  updateAdminProfile
};
