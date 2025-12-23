const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

// Email transporter configuration
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Email service configuration error:', error.message);
  } else {
    console.log('✅ Email service ready');
  }
});

// Email retry queue for failed deliveries
const emailRetryQueue = [];

/**
 * Send Payment Confirmation Email
 */
async function sendPaymentConfirmation(payment, student, exam) {
  const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9fafb; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
    .content { background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .success-icon { font-size: 48px; margin-bottom: 10px; }
    .details { background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
    .detail-label { font-weight: 600; color: #6b7280; }
    .detail-value { color: #111827; }
    .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="success-icon">✅</div>
      <h1 style="margin: 0;">Payment Successful!</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">Your exam fee has been processed</p>
    </div>
    <div class="content">
      <p>Dear <strong>${student.name}</strong>,</p>
      <p>We have successfully received your payment for the examination fee. Your hall ticket will be generated shortly.</p>
      
      <div class="details">
        <h3 style="margin-top: 0; color: #667eea;">Payment Details</h3>
        <div class="detail-row">
          <span class="detail-label">Transaction ID:</span>
          <span class="detail-value">${payment.razorpayPaymentId}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Amount Paid:</span>
          <span class="detail-value">₹${payment.amount}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Payment Date:</span>
          <span class="detail-value">${new Date(payment.paidAt).toLocaleString('en-IN')}</span>
        </div>
      </div>

      <div class="details">
        <h3 style="margin-top: 0; color: #667eea;">Exam Details</h3>
        <div class="detail-row">
          <span class="detail-label">Exam:</span>
          <span class="detail-value">${exam.title}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Date:</span>
          <span class="detail-value">${new Date(exam.examDate).toLocaleDateString('en-IN')}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Time:</span>
          <span class="detail-value">${exam.startTime} - ${exam.endTime}</span>
        </div>
      </div>

      <p><strong>Next Steps:</strong></p>
      <ul>
        <li>Your hall ticket will be generated within 24 hours</li>
        <li>You will receive another email with your hall ticket attached</li>
        <li>You can also download it from your student dashboard</li>
      </ul>

      <p style="margin-top: 30px;">If you have any questions, please contact the examination office.</p>
      
      <div class="footer">
        <p>This is an automated email. Please do not reply.</p>
        <p>&copy; ${new Date().getFullYear()} ACADEX - Academic Examination System</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;

  const mailOptions = {
    from: `"ACADEX - Examination Cell" <${process.env.EMAIL_USER}>`,
    to: student.email,
    subject: `✅ Payment Successful - ${exam.title}`,
    html: emailHtml
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Payment confirmation email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send payment confirmation:', error.message);
    // Add to retry queue
    emailRetryQueue.push({ type: 'payment', data: { payment, student, exam }, attempts: 1 });
    return { success: false, error: error.message };
  }
}

/**
 * Send Hall Ticket Email with PDF Attachment
 */
async function sendHallTicketEmail(hallTicket, student, exam, pdfBuffer) {
  const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9fafb; }
    .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
    .content { background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .ticket-icon { font-size: 48px; margin-bottom: 10px; }
    .alert { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .details { background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
    .detail-label { font-weight: 600; color: #6b7280; }
    .detail-value { color: #111827; }
    .instructions { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="ticket-icon">🎫</div>
      <h1 style="margin: 0;">Hall Ticket Ready!</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">Your examination hall ticket is attached</p>
    </div>
    <div class="content">
      <p>Dear <strong>${student.name}</strong>,</p>
      <p>Your hall ticket for <strong>${exam.title}</strong> has been generated successfully.</p>
      
      <div class="alert">
        <strong>⚠️ Important:</strong> Please download and print the attached hall ticket. You must bring a printed copy to the examination hall.
      </div>

      <div class="details">
        <h3 style="margin-top: 0; color: #10b981;">Examination Details</h3>
        <div class="detail-row">
          <span class="detail-label">Roll Number:</span>
          <span class="detail-value">${hallTicket.rollNo}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Exam:</span>
          <span class="detail-value">${exam.title}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Date:</span>
          <span class="detail-value">${new Date(exam.examDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Time:</span>
          <span class="detail-value">${exam.startTime} - ${exam.endTime}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Hall:</span>
          <span class="detail-value">${hallTicket.hallId}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Seat:</span>
          <span class="detail-value">${hallTicket.seatNumber}</span>
        </div>
      </div>

      <div class="instructions">
        <h4 style="margin-top: 0; color: #3b82f6;">Instructions:</h4>
        <ul style="margin: 0; padding-left: 20px;">
          <li>Arrive at the examination hall <strong>30 minutes before</strong> the scheduled time</li>
          <li>Bring your <strong>hall ticket and valid ID card</strong></li>
          <li>The QR code on your hall ticket will be scanned for verification</li>
          <li>Mobile phones and electronic devices are <strong>strictly prohibited</strong></li>
          <li>Follow all examination rules and regulations</li>
        </ul>
      </div>

      <p><strong>Attachment:</strong> HallTicket_${hallTicket.rollNo}_${exam.title.replace(/\s+/g, '_')}.pdf</p>

      <p style="margin-top: 30px; color: #16a34a; font-weight: 600;">Best wishes for your examination!</p>
      
      <div class="footer">
        <p>For any queries, contact the examination office.</p>
        <p>This is an automated email. Please do not reply.</p>
        <p>&copy; ${new Date().getFullYear()} ACADEX - Academic Examination System</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;

  const mailOptions = {
    from: `"ACADEX - Examination Cell" <${process.env.EMAIL_USER}>`,
    to: student.email,
    subject: `🎫 Hall Ticket - ${exam.title} - ${new Date(exam.examDate).toLocaleDateString('en-IN')}`,
    html: emailHtml,
    attachments: [
      {
        filename: `HallTicket_${hallTicket.rollNo}_${exam.title.replace(/\s+/g, '_')}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }
    ]
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Hall ticket email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send hall ticket email:', error.message);
    // Add to retry queue
    emailRetryQueue.push({ 
      type: 'hallticket', 
      data: { hallTicket, student, exam, pdfBuffer }, 
      attempts: 1,
      lastAttempt: new Date()
    });
    return { success: false, error: error.message };
  }
}

/**
 * Send Exam Reminder Email
 */
async function sendExamReminder(student, exam, hallTicket, daysBefore) {
  const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9fafb; }
    .header { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
    .content { background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .reminder-icon { font-size: 48px; margin-bottom: 10px; }
    .countdown { background: #fef3c7; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
    .countdown-number { font-size: 48px; font-weight: bold; color: #f59e0b; }
    .details { background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .checklist { background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .checklist-item { padding: 8px 0; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="reminder-icon">⏰</div>
      <h1 style="margin: 0;">Exam Reminder</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">Your examination is approaching</p>
    </div>
    <div class="content">
      <p>Dear <strong>${student.name}</strong>,</p>
      
      <div class="countdown">
        <div class="countdown-number">${daysBefore}</div>
        <div style="color: #92400e; font-weight: 600;">Day${daysBefore > 1 ? 's' : ''} to go!</div>
      </div>

      <p>This is a reminder that your examination for <strong>${exam.title}</strong> is scheduled in ${daysBefore} day${daysBefore > 1 ? 's' : ''}.</p>

      <div class="details">
        <h3 style="margin-top: 0; color: #f59e0b;">Examination Details</h3>
        <p><strong>Exam:</strong> ${exam.title}</p>
        <p><strong>Date:</strong> ${new Date(exam.examDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <p><strong>Time:</strong> ${exam.startTime} - ${exam.endTime}</p>
        <p><strong>Hall:</strong> ${hallTicket.hallId}</p>
        <p><strong>Seat:</strong> ${hallTicket.seatNumber}</p>
      </div>

      <div class="checklist">
        <h4 style="margin-top: 0; color: #3b82f6;">Pre-Exam Checklist:</h4>
        <div class="checklist-item">✓ Print your hall ticket</div>
        <div class="checklist-item">✓ Keep your ID card ready</div>
        <div class="checklist-item">✓ Prepare required stationery</div>
        <div class="checklist-item">✓ Review examination rules</div>
        <div class="checklist-item">✓ Plan to arrive 30 minutes early</div>
      </div>

      <p style="margin-top: 30px; color: #16a34a; font-weight: 600;">Good luck with your preparation!</p>
      
      <div class="footer">
        <p>This is an automated reminder. Please do not reply.</p>
        <p>&copy; ${new Date().getFullYear()} ACADEX - Academic Examination System</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;

  const mailOptions = {
    from: `"ACADEX - Examination Cell" <${process.env.EMAIL_USER}>`,
    to: student.email,
    subject: `⏰ Exam Reminder - ${exam.title} in ${daysBefore} day${daysBefore > 1 ? 's' : ''}`,
    html: emailHtml
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Exam reminder email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send exam reminder:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Retry failed email deliveries
 */
async function retryFailedEmails(maxAttempts = 3) {
  const failedEmails = emailRetryQueue.filter(item => item.attempts < maxAttempts);
  
  for (const item of failedEmails) {
    console.log(`🔄 Retrying email delivery (attempt ${item.attempts + 1})...`);
    
    let result;
    if (item.type === 'payment') {
      result = await sendPaymentConfirmation(item.data.payment, item.data.student, item.data.exam);
    } else if (item.type === 'hallticket') {
      result = await sendHallTicketEmail(item.data.hallTicket, item.data.student, item.data.exam, item.data.pdfBuffer);
    }

    if (result.success) {
      // Remove from retry queue
      const index = emailRetryQueue.indexOf(item);
      emailRetryQueue.splice(index, 1);
      console.log('✅ Email retry successful');
    } else {
      item.attempts += 1;
      item.lastAttempt = new Date();
    }

    // Wait 2 seconds between retries
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  return {
    totalRetried: failedEmails.length,
    stillFailed: emailRetryQueue.filter(item => item.attempts >= maxAttempts).length
  };
}

/**
 * Get failed email queue
 */
function getFailedEmailQueue() {
  return emailRetryQueue.map(item => ({
    type: item.type,
    attempts: item.attempts,
    lastAttempt: item.lastAttempt,
    recipient: item.data.student?.email,
    exam: item.data.exam?.title
  }));
}

module.exports = {
  sendPaymentConfirmation,
  sendHallTicketEmail,
  sendExamReminder,
  retryFailedEmails,
  getFailedEmailQueue
};
