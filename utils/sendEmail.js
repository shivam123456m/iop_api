// const nodemailer = require('nodemailer');

// const sendEmail = async ({ to, subject, html }) => {
//     const transporter = nodemailer.createTransport({


//         host: 'smtpout.secureserver.net',
//         port: 465, // Adjust port if needed
//         auth: {
//             user: process.env.SENDER_EMAIL,
//             pass: process.env.SENDER_EMAIL_PASSWORD
//         }

//         // service: 'Gmail', // or use any other email service
//         // auth: {
//         //     user: process.env.SENDER_EMAIL,
//         //     pass: process.env.SENDER_EMAIL_PASSWORD,
//         // },
//     });

//     const mailOptions = {
//         from: process.env.SENDER_EMAIL,
//         to,
//         subject,
//         html,
//     };

//     await transporter.sendMail(mailOptions);
// };

// module.exports = sendEmail;


const sgMail = require('@sendgrid/mail');


// Set SendGrid API Key
sgMail.setApiKey(process.env.SENDGRID_API_KEY);
// Function to send email
const sendEmail = async ({ to, subject, html }) => {
    const msg = {
        to, // recipient
        from: process.env.SENDER_EMAIL, // verified sender email from SendGrid
        subject, // email subject
        html, // email content in HTML
    };
    try {
        // Send the email
        await sgMail.send(msg);
        // console.log('Email sent successfully');
    } catch (error) {
        console.error('Error sending email:', error.response ? error.response.body : error.message);

        // Optional: Throw an error if you want to handle it elsewhere
        // throw new Error('Failed to send email');
        return {
            message: "Failed to send email",
            success: false,
        };
    }
};
module.exports = sendEmail;



