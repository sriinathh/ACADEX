const nodemailer = require('nodemailer');

// Email transporter configuration
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'acadex@example.com',
    pass: process.env.EMAIL_PASSWORD || 'your-app-password'
  }
});

/**
 * Send hall ticket email to student
 * @param {Object} student - Student data
 * @param {Object} hallTicket - Hall ticket data
 * @param {Object} exam - Exam data
 */
async function sendHallTicketEmail(student, hallTicket, exam) {
  try {
    const mailOptions = {
      from: `"ACADEX Exam Portal" <${process.env.EMAIL_USER}>`,
      to: student.email,
      subject: `Hall Ticket Generated - ${exam.title || exam.name}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .ticket-box { background: white; border: 2px solid #667eea; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
            .label { font-weight: bold; color: #667eea; }
            .qr-section { text-align: center; margin: 20px 0; padding: 20px; background: #f0f0f0; border-radius: 8px; }
            .footer { text-align: center; color: #777; margin-top: 20px; font-size: 12px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 ACADEX - Hall Ticket Generated</h1>
              <p>Your hall ticket for ${exam.title || exam.name} is ready!</p>
            </div>
            
            <div class="content">
              <h2>Dear ${student.name},</h2>
              <p>Your hall ticket has been successfully generated for the upcoming examination.</p>
              
              <div class="ticket-box">
                <h3 style="color: #667eea; margin-top: 0;">📋 Exam Details</h3>
                <div class="info-row">
                  <span class="label">Exam:</span>
                  <span>${exam.title || exam.name}</span>
                </div>
                <div class="info-row">
                  <span class="label">Subject:</span>
                  <span>${exam.subject || 'N/A'}</span>
                </div>
                <div class="info-row">
                  <span class="label">Date:</span>
                  <span>${new Date(exam.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                <div class="info-row">
                  <span class="label">Time:</span>
                  <span>${exam.startTime || 'TBA'} - ${exam.endTime || 'TBA'}</span>
                </div>
                <div class="info-row">
                  <span class="label">Session:</span>
                  <span>${exam.session || 'N/A'}</span>
                </div>
              </div>

              <div class="ticket-box">
                <h3 style="color: #667eea; margin-top: 0;">🪑 Seating Information</h3>
                <div class="info-row">
                  <span class="label">Hall:</span>
                  <span>${hallTicket.hallId || hallTicket.roomNumber}</span>
                </div>
                <div class="info-row">
                  <span class="label">Bench Number:</span>
                  <span>${hallTicket.benchNumber}</span>
                </div>
                <div class="info-row">
                  <span class="label">Seat Number:</span>
                  <span>${hallTicket.seatNumber}</span>
                </div>
                <div class="info-row">
                  <span class="label">Roll Number:</span>
                  <span><strong>${student.rollNo}</strong></span>
                </div>
              </div>

              <div class="qr-section">
                <h3 style="color: #667eea;">📱 QR Code</h3>
                <p>Show this QR code at the exam hall for verification</p>
                <img src="${hallTicket.qrCodeUrl}" alt="QR Code" style="width: 200px; height: 200px; margin: 10px auto; display: block;" />
              </div>

              <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" class="button">
                  View Hall Ticket in Dashboard
                </a>
              </div>

              <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px;">
                <h4 style="margin-top: 0; color: #856404;">⚠️ Important Instructions:</h4>
                <ul style="margin: 0; padding-left: 20px;">
                  <li>Arrive at least 30 minutes before the exam</li>
                  <li>Bring your student ID card and this hall ticket</li>
                  <li>Electronic devices are not allowed in the exam hall</li>
                  <li>Follow all exam regulations strictly</li>
                  <li>Report to your assigned hall: <strong>${hallTicket.hallId}</strong></li>
                </ul>
              </div>
            </div>

            <div class="footer">
              <p>This is an automated email from ACADEX Exam Portal</p>
              <p>For queries, contact: examcell@acadex.edu | +91-XXXX-XXXXXX</p>
              <p>&copy; 2025 ACADEX. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Hall ticket email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send exam timetable notification to students
 * @param {Array} students - Array of students
 * @param {Array} exams - Array of exams
 */
async function sendExamTimetableNotification(students, exams) {
  const emailPromises = students.map(student => {
    const mailOptions = {
      from: `"ACADEX Exam Portal" <${process.env.EMAIL_USER}>`,
      to: student.email,
      subject: '📅 Exam Timetable Posted - ACADEX',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .exam-card { background: white; border-left: 4px solid #667eea; padding: 15px; margin: 10px 0; border-radius: 5px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📅 Exam Timetable Posted!</h1>
              <p>Your examination schedule is now available</p>
            </div>
            
            <div class="content">
              <h2>Dear ${student.name},</h2>
              <p>The examination timetable has been published. Please review your exam schedule below:</p>
              
              ${exams.map(exam => `
                <div class="exam-card">
                  <h3 style="margin-top: 0; color: #667eea;">${exam.subject || exam.title}</h3>
                  <p><strong>Course Code:</strong> ${exam.courseCode || 'N/A'}</p>
                  <p><strong>Date:</strong> ${new Date(exam.date).toLocaleDateString()}</p>
                  <p><strong>Time:</strong> ${exam.startTime} - ${exam.endTime}</p>
                  <p><strong>Session:</strong> ${exam.session || 'N/A'}</p>
                  <p><strong>Duration:</strong> ${exam.duration || 'N/A'}</p>
                  <p><strong>Max Marks:</strong> ${exam.maxMarks || 'N/A'}</p>
                </div>
              `).join('')}

              <div style="text-align: center; margin-top: 30px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" class="button">
                  View Full Timetable
                </a>
              </div>

              <div style="background: #d1ecf1; border-left: 4px solid #0c5460; padding: 15px; margin: 20px 0; border-radius: 5px;">
                <h4 style="margin-top: 0; color: #0c5460;">📌 Important:</h4>
                <ul style="margin: 0;">
                  <li>Hall tickets will be available 7 days before each exam</li>
                  <li>Check your eligibility status in the dashboard</li>
                  <li>Prepare well and follow the exam schedule</li>
                </ul>
              </div>
            </div>
          </div>
        </body>
        </html>
      `
    };

    return transporter.sendMail(mailOptions).catch(err => {
      console.error(`Failed to send email to ${student.email}:`, err);
      return { error: err.message };
    });
  });

  try {
    const results = await Promise.allSettled(emailPromises);
    const successful = results.filter(r => r.status === 'fulfilled').length;
    return { success: true, sent: successful, total: students.length };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Send bulk hall ticket emails
 * @param {Array} hallTicketsData - Array of {student, hallTicket, exam}
 */
async function sendBulkHallTicketEmails(hallTicketsData) {
  const emailPromises = hallTicketsData.map(data => 
    sendHallTicketEmail(data.student, data.hallTicket, data.exam)
  );

  try {
    const results = await Promise.allSettled(emailPromises);
    const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
    return { success: true, sent: successful, total: hallTicketsData.length };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  sendHallTicketEmail,
  sendExamTimetableNotification,
  sendBulkHallTicketEmails
};
