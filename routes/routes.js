const express = require('express');
const app = express()
const router = express.Router();
const path = require('path');
const rateLimit = require('express-rate-limit');

//------------------------------------------------------------------------------------------------------------------------------------------------------


//   limit to the users
const ApiAuthLimit = rateLimit({
    // windowMs: 15 * 60 * 1000, // 15 minutes
    windowMs: 60 * 60 * 1000, // 1 hrs
    // max: 100, // limit each IP to 100 requests per windowMs
    max: 800, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
});

const fileSize = (req, res, next) => {
    // const maxFileSize = 1000 * 1024; // 1 MB
    const maxFileSize = 10 * 1000 * 1024; // 10 MB
    const files = req.files;
    // console.log(files, "Files")
    for (const file of files) {
        // Check file size
        if (file.size > maxFileSize) {
            return res.status(400).json({
                status: false,
                message: `File ${file.originalname} exceeds the maximum allowed size of 10 MB.`,
            });
        }
    }
    next();
};

module.exports = router;

