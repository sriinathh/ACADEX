const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
  // Check if email is configured
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('⚠️  Email not configured. Set EMAIL_USER and EMAIL_PASS in .env');
    return null;
  }

  return nodemailer.createTransporter({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Send email function
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createTransporter();
    
    if (!transporter) {
      console.log('📧 Email would be sent to:', to);
      console.log('Subject:', subject);
      console.log('Body:', text || html);
      return { success: true, message: 'Email not configured (dev mode)' };
    }

    const mailOptions = {
      from: `IAEMS <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log('✅ Email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    return { success: false, error: error.message };
  }
};

// Template: Event Approved
const sendEventApprovedEmail = async (studentEmail, eventTitle, eventDate) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #10b981;">Event Approved! 🎉</h2>
      <p>Hello,</p>
      <p>Good news! The event "<strong>${eventTitle}</strong>" has been approved and is now open for registration.</p>
      <p><strong>Event Date:</strong> ${new Date(eventDate).toLocaleDateString()}</p>
      <p>Login to your student dashboard to register for this event.</p>
      <hr style="border: 1px solid #e5e7eb; margin: 20px 0;">
      <p style="color: #6b7280; font-size: 12px;">
        This is an automated email from IAEMS. Please do not reply.
      </p>
    </div>
  `;

  return await sendEmail({
    to: studentEmail,
    subject: `Event Approved: ${eventTitle}`,
    html,
    text: `Event "${eventTitle}" has been approved! Event Date: ${new Date(eventDate).toLocaleDateString()}`
  });
};

// Template: Syllabus Uploaded
const sendSyllabusUploadedEmail = async (studentEmail, courseName, facultyName) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #10b981;">New Syllabus Uploaded 📚</h2>
      <p>Hello,</p>
      <p>A new syllabus has been uploaded for your course:</p>
      <p><strong>Course:</strong> ${courseName}</p>
      <p><strong>Uploaded by:</strong> ${facultyName}</p>
      <p>Login to your student dashboard to view the syllabus.</p>
      <hr style="border: 1px solid #e5e7eb; margin: 20px 0;">
      <p style="color: #6b7280; font-size: 12px;">
        This is an automated email from IAEMS. Please do not reply.
      </p>
    </div>
  `;

  return await sendEmail({
    to: studentEmail,
    subject: `New Syllabus: ${courseName}`,
    html,
    text: `New syllabus uploaded for ${courseName} by ${facultyName}. Login to view.`
  });
};

// Template: Hall Ticket Generated
const sendHallTicketEmail = async (studentEmail, studentName, examTitle, examDate) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #10b981;">Hall Ticket Generated 🎫</h2>
      <p>Hello ${studentName},</p>
      <p>Your hall ticket for the following exam is now available:</p>
      <p><strong>Exam:</strong> ${examTitle}</p>
      <p><strong>Date:</strong> ${new Date(examDate).toLocaleDateString()}</p>
      <p>Login to your student dashboard to download your hall ticket.</p>
      <p style="color: #dc2626; font-weight: bold;">
        ⚠️ Please download and bring your hall ticket on the exam day.
      </p>
      <hr style="border: 1px solid #e5e7eb; margin: 20px 0;">
      <p style="color: #6b7280; font-size: 12px;">
        This is an automated email from IAEMS. Please do not reply.
      </p>
    </div>
  `;

  return await sendEmail({
    to: studentEmail,
    subject: `Hall Ticket Available: ${examTitle}`,
    html,
    text: `Hall ticket for ${examTitle} on ${new Date(examDate).toLocaleDateString()} is now available. Login to download.`
  });
};

// Template: Welcome Email
const sendWelcomeEmail = async (userEmail, userName, userRole) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #10b981;">Welcome to IAEMS! 👋</h2>
      <p>Hello ${userName},</p>
      <p>Your account has been successfully created with the following role(s): <strong>${userRole}</strong></p>
      <p>You can now login to access your personalized dashboard.</p>
      <p>If you have multiple roles, you'll be able to select your active role after login.</p>
      <hr style="border: 1px solid #e5e7eb; margin: 20px 0;">
      <p style="color: #6b7280; font-size: 12px;">
        This is an automated email from IAEMS. Please do not reply.
      </p>
    </div>
  `;

  return await sendEmail({
    to: userEmail,
    subject: 'Welcome to IAEMS',
    html,
    text: `Welcome ${userName}! Your IAEMS account (${userRole}) has been created. Login to get started.`
  });
};

module.exports = {
  sendEmail,
  sendEventApprovedEmail,
  sendSyllabusUploadedEmail,
  sendHallTicketEmail,
  sendWelcomeEmail
};
