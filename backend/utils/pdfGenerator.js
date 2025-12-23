const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const QRCode = require('qrcode');

/**
 * Generate Hall Ticket PDF
 * @param {Object} hallTicket - Hall ticket data
 * @param {Object} student - Student data
 * @param {Object} exam - Exam data
 * @returns {Buffer} PDF buffer
 */
async function generateHallTicketPDF(hallTicket, student, exam) {
  try {
    // Create a new PDFDocument
    const pdfDoc = await PDFDocument.create();
    
    // Embed fonts
    const timesRomanFont = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const timesRomanBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    // Add a page (A4 size: 595 x 842 points)
    const page = pdfDoc.addPage([595, 842]);
    const { width, height } = page.getSize();
    
    // Generate QR code as PNG buffer
    const qrCodeDataUrl = await QRCode.toDataURL(hallTicket.qrData || 'default-qr');
    const qrCodeBytes = Buffer.from(qrCodeDataUrl.split(',')[1], 'base64');
    const qrCodeImage = await pdfDoc.embedPng(qrCodeBytes);
    
    const qrSize = 100;
    const margin = 50;
    
    // === HEADER SECTION ===
    let yPos = height - 60;
    
    // Institution logo placeholder (if available)
    // const logoImage = await pdfDoc.embedPng(logoBytes);
    // page.drawImage(logoImage, { x: margin, y: yPos, width: 60, height: 60 });
    
    // Header Background Box
    page.drawRectangle({
      x: margin - 10,
      y: yPos - 5,
      width: width - 2 * margin + 20,
      height: 70,
      color: rgb(0.95, 0.97, 1),
      borderColor: rgb(0.2, 0.3, 0.7),
      borderWidth: 2
    });
    
    // Title
    page.drawText('ACADEX', {
      x: width / 2 - 80,
      y: yPos + 35,
      size: 32,
      font: helveticaBold,
      color: rgb(0.2, 0.3, 0.7)
    });
    
    page.drawText('Academic Examination System', {
      x: width / 2 - 95,
      y: yPos + 15,
      size: 12,
      font: helvetica,
      color: rgb(0.4, 0.4, 0.4)
    });
    
    page.drawText('Examination Hall Ticket', {
      x: width / 2 - 70,
      y: yPos - 2,
      size: 10,
      font: helveticaBold,
      color: rgb(0.5, 0.5, 0.5)
    });
    
    yPos -= 80;
    
    // Draw horizontal line
    page.drawLine({
      start: { x: margin, y: yPos },
      end: { x: width - margin, y: yPos },
      thickness: 2,
      color: rgb(0.2, 0.3, 0.7)
    });
    
    yPos -= 35;
    
    // === EXAM TITLE BOX ===
    page.drawRectangle({
      x: margin - 5,
      y: yPos - 35,
      width: width - 2 * margin - qrSize - 20,
      height: 55,
      color: rgb(0.1, 0.2, 0.4),
      borderWidth: 0
    });
    
    page.drawText(exam.title || hallTicket.examTitle, {
      x: margin + 5,
      y: yPos - 5,
      size: 18,
      font: helveticaBold,
      color: rgb(1, 1, 1)
    });
    
    const courseText = `Course: ${exam.courseCode || exam.course || 'N/A'} - ${exam.courseName || exam.subject || ''}`.substring(0, 60);
    page.drawText(courseText, {
      x: margin + 5,
      y: yPos - 22,
      size: 10,
      font: helvetica,
      color: rgb(0.9, 0.9, 0.9)
    });
    
    yPos -= 45;
    
    // === QR CODE (Top Right) ===
    page.drawImage(qrCodeImage, {
      x: width - margin - qrSize,
      y: yPos - 20,
      width: qrSize,
      height: qrSize
    });
    
    page.drawText('Scan for Verification', {
      x: width - margin - qrSize + 5,
      y: yPos - 35,
      size: 8,
      font: helvetica,
      color: rgb(0.4, 0.4, 0.4)
    });
    
    // === STUDENT DETAILS SECTION ===
    const drawDetailRow = (label, value, y) => {
      page.drawText(label, {
        x: margin,
        y,
        size: 11,
        font: timesRomanBold,
        color: rgb(0.2, 0.2, 0.2)
      });
      
      page.drawText(`: ${value}`, {
        x: margin + 150,
        y,
        size: 11,
        font: timesRomanFont,
        color: rgb(0, 0, 0)
      });
    };
    
    page.drawText('STUDENT DETAILS', {
      x: margin,
      y: yPos,
      size: 13,
      font: helveticaBold,
      color: rgb(0.1, 0.1, 0.1)
    });
    
    yPos -= 25;
    
    drawDetailRow('Name', student.name || hallTicket.studentName, yPos);
    yPos -= 20;
    
    drawDetailRow('Roll Number', student.rollNo || hallTicket.rollNo, yPos);
    yPos -= 20;
    
    drawDetailRow('Department', student.department || '-', yPos);
    yPos -= 20;
    
    drawDetailRow('Semester', student.semester || '-', yPos);
    yPos -= 40;
    
    // === EXAMINATION DETAILS SECTION ===
    page.drawText('EXAMINATION DETAILS', {
      x: margin,
      y: yPos,
      size: 13,
      font: helveticaBold,
      color: rgb(0.1, 0.1, 0.1)
    });
    
    yPos -= 25;
    
    drawDetailRow('Examination', exam.title || hallTicket.examTitle, yPos);
    yPos -= 20;
    
    const examDate = exam.examDate || hallTicket.examDate;
    const formattedDate = examDate ? new Date(examDate).toLocaleDateString('en-IN', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }) : '-';
    
    drawDetailRow('Date', formattedDate, yPos);
    yPos -= 20;
    
    const timeRange = `${exam.startTime || hallTicket.startTime} - ${exam.endTime || hallTicket.endTime}`;
    drawDetailRow('Time', timeRange, yPos);
    yPos -= 20;
    
    drawDetailRow('Duration', exam.duration ? `${exam.duration} minutes` : '-', yPos);
    yPos -= 40;
    
    // === HALL ALLOCATION SECTION ===
    page.drawText('HALL ALLOCATION', {
      x: margin,
      y: yPos,
      size: 13,
      font: helveticaBold,
      color: rgb(0.1, 0.1, 0.1)
    });
    
    yPos -= 25;
    
    drawDetailRow('Hall / Room', hallTicket.hallId || hallTicket.roomNumber, yPos);
    yPos -= 20;
    
    drawDetailRow('Bench Number', String(hallTicket.benchNumber || '-'), yPos);
    yPos -= 20;
    
    drawDetailRow('Seat Number', hallTicket.seatNumber || '-', yPos);
    yPos -= 50;
    
    // === INSTRUCTIONS SECTION ===
    page.drawRectangle({
      x: margin - 10,
      y: yPos - 120,
      width: width - 2 * margin + 20,
      height: 130,
      color: rgb(0.95, 0.97, 1),
      borderColor: rgb(0.3, 0.4, 0.8),
      borderWidth: 1
    });
    
    page.drawText('INSTRUCTIONS', {
      x: margin,
      y: yPos,
      size: 12,
      font: helveticaBold,
      color: rgb(0.1, 0.1, 0.1)
    });
    
    yPos -= 20;
    
    const instructions = [
      '1. Arrive at the examination hall 30 minutes before the scheduled time.',
      '2. Bring this hall ticket and a valid photo ID card.',
      '3. The QR code on this ticket will be scanned for verification at the entrance.',
      '4. Mobile phones, smartwatches, and electronic devices are strictly prohibited.',
      '5. Follow all examination rules and instructions given by the invigilators.',
      '6. Do not write anything on this hall ticket.'
    ];
    
    instructions.forEach((instruction) => {
      page.drawText(instruction, {
        x: margin,
        y: yPos,
        size: 9,
        font: helvetica,
        color: rgb(0.2, 0.2, 0.2)
      });
      yPos -= 15;
    });
    
    yPos -= 30;
    
    // === FOOTER ===
    page.drawLine({
      start: { x: margin, y: yPos },
      end: { x: width - margin, y: yPos },
      thickness: 1,
      color: rgb(0.7, 0.7, 0.7)
    });
    
    yPos -= 20;
    
    page.drawText('This is a computer-generated hall ticket. No signature is required.', {
      x: margin,
      y: yPos,
      size: 8,
      font: helvetica,
      color: rgb(0.5, 0.5, 0.5)
    });
    
    page.drawText(`Generated on: ${new Date().toLocaleString('en-IN')}`, {
      x: width - margin - 180,
      y: yPos,
      size: 8,
      font: helvetica,
      color: rgb(0.5, 0.5, 0.5)
    });
    
    yPos -= 15;
    
    page.drawText('© ACADEX - Academic Examination System', {
      x: width / 2 - 100,
      y: yPos,
      size: 8,
      font: helvetica,
      color: rgb(0.5, 0.5, 0.5)
    });
    
    // Serialize the PDFDocument to bytes (a Uint8Array)
    const pdfBytes = await pdfDoc.save();
    
    return Buffer.from(pdfBytes);
    
  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error(`Failed to generate PDF: ${error.message}`);
  }
}

module.exports = {
  generateHallTicketPDF
};
