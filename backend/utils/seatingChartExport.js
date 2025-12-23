const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const HallTicket = require('../models/HallTicket');
const Exam = require('../models/Exam');

/**
 * Generate seating chart data grouped by hall
 * @param {String} examId - Exam ID
 * @returns {Object} Seating chart data
 */
async function generateSeatingChartData(examId) {
  try {
    const exam = await Exam.findById(examId);
    if (!exam) {
      throw new Error('Exam not found');
    }
    
    // Get all hall tickets for this exam
    const hallTickets = await HallTicket.find({ examId })
      .populate('studentId', 'name rollNo department semester')
      .sort({ hallId: 1, benchNumber: 1, seatNumber: 1 });
    
    if (hallTickets.length === 0) {
      return {
        success: false,
        message: 'No seating allocations found for this exam'
      };
    }
    
    // Group by hall
    const hallsMap = {};
    
    hallTickets.forEach(ticket => {
      const hallId = ticket.hallId || ticket.roomNumber || 'Unknown';
      
      if (!hallsMap[hallId]) {
        hallsMap[hallId] = {
          hallId,
          hallName: ticket.building || hallId,
          students: [],
          totalSeats: 0
        };
      }
      
      hallsMap[hallId].students.push({
        studentName: ticket.studentName,
        rollNo: ticket.rollNo,
        department: ticket.studentId?.department,
        benchNumber: ticket.benchNumber,
        seatNumber: ticket.seatNumber,
        fullSeatNumber: ticket.seatNumber
      });
      
      hallsMap[hallId].totalSeats++;
    });
    
    const halls = Object.values(hallsMap);
    
    return {
      success: true,
      exam: {
        title: exam.title,
        date: exam.examDate || exam.date,
        startTime: exam.startTime,
        endTime: exam.endTime
      },
      halls,
      totalHalls: halls.length,
      totalStudents: hallTickets.length
    };
    
  } catch (err) {
    console.error('generateSeatingChartData error:', err);
    throw err;
  }
}

/**
 * Generate PDF seating chart for invigilators
 * @param {String} examId - Exam ID
 * @param {String} hallId - Optional specific hall ID
 * @returns {Buffer} PDF buffer
 */
async function generateSeatingChartPDF(examId, hallId = null) {
  try {
    const data = await generateSeatingChartData(examId);
    
    if (!data.success) {
      throw new Error(data.message);
    }
    
    // Filter by hall if specified
    const halls = hallId 
      ? data.halls.filter(h => h.hallId === hallId)
      : data.halls;
    
    if (halls.length === 0) {
      throw new Error('No halls found');
    }
    
    // Create PDF document
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    // Generate a page for each hall
    for (const hall of halls) {
      const page = pdfDoc.addPage([595, 842]); // A4 size
      const { width, height } = page.getSize();
      
      let yPosition = height - 50;
      
      // Title
      page.drawText('SEATING CHART - INVIGILATOR COPY', {
        x: 50,
        y: yPosition,
        size: 16,
        font: boldFont,
        color: rgb(0, 0, 0)
      });
      
      yPosition -= 30;
      
      // Exam details
      page.drawText(`Exam: ${data.exam.title}`, {
        x: 50,
        y: yPosition,
        size: 12,
        font: boldFont
      });
      
      yPosition -= 20;
      
      page.drawText(`Date: ${data.exam.date ? new Date(data.exam.date).toLocaleDateString() : 'TBD'}`, {
        x: 50,
        y: yPosition,
        size: 10,
        font
      });
      
      yPosition -= 15;
      
      page.drawText(`Time: ${data.exam.startTime || 'TBD'} - ${data.exam.endTime || 'TBD'}`, {
        x: 50,
        y: yPosition,
        size: 10,
        font
      });
      
      yPosition -= 30;
      
      // Hall details
      page.drawText(`Hall: ${hall.hallName}`, {
        x: 50,
        y: yPosition,
        size: 14,
        font: boldFont,
        color: rgb(0, 0.2, 0.8)
      });
      
      yPosition -= 20;
      
      page.drawText(`Total Students: ${hall.totalSeats}`, {
        x: 50,
        y: yPosition,
        size: 10,
        font
      });
      
      yPosition -= 30;
      
      // Table headers
      page.drawText('Bench-Seat', { x: 50, y: yPosition, size: 10, font: boldFont });
      page.drawText('Roll No', { x: 140, y: yPosition, size: 10, font: boldFont });
      page.drawText('Student Name', { x: 230, y: yPosition, size: 10, font: boldFont });
      page.drawText('Department', { x: 420, y: yPosition, size: 10, font: boldFont });
      
      yPosition -= 5;
      page.drawLine({
        start: { x: 50, y: yPosition },
        end: { x: 545, y: yPosition },
        thickness: 1,
        color: rgb(0, 0, 0)
      });
      
      yPosition -= 15;
      
      // Student data
      for (const student of hall.students) {
        if (yPosition < 50) {
          // Add new page if current page is full
          const newPage = pdfDoc.addPage([595, 842]);
          yPosition = height - 50;
          
          newPage.drawText(`Hall: ${hall.hallName} (continued)`, {
            x: 50,
            y: yPosition,
            size: 12,
            font: boldFont
          });
          
          yPosition -= 30;
        }
        
        const seatLabel = `${student.benchNumber}-${student.seatNumber}`;
        
        page.drawText(seatLabel, { x: 50, y: yPosition, size: 9, font });
        page.drawText(student.rollNo || 'N/A', { x: 140, y: yPosition, size: 9, font });
        
        const name = student.studentName || 'N/A';
        const displayName = name.length > 25 ? name.substring(0, 25) + '...' : name;
        page.drawText(displayName, { x: 230, y: yPosition, size: 9, font });
        
        page.drawText(student.department || 'N/A', { x: 420, y: yPosition, size: 9, font });
        
        yPosition -= 15;
      }
      
      // Footer
      page.drawText(`Generated on: ${new Date().toLocaleString()}`, {
        x: 50,
        y: 30,
        size: 8,
        font,
        color: rgb(0.5, 0.5, 0.5)
      });
      
      page.drawText('Invigilator Signature: __________________', {
        x: 350,
        y: 30,
        size: 8,
        font
      });
    }
    
    // Serialize PDF to bytes
    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
    
  } catch (err) {
    console.error('generateSeatingChartPDF error:', err);
    throw err;
  }
}

/**
 * Generate Excel/CSV seating chart data
 * @param {String} examId - Exam ID
 * @param {String} hallId - Optional specific hall ID
 * @returns {String} CSV string
 */
async function generateSeatingChartCSV(examId, hallId = null) {
  try {
    const data = await generateSeatingChartData(examId);
    
    if (!data.success) {
      throw new Error(data.message);
    }
    
    // Filter by hall if specified
    const halls = hallId 
      ? data.halls.filter(h => h.hallId === hallId)
      : data.halls;
    
    if (halls.length === 0) {
      throw new Error('No halls found');
    }
    
    // Generate CSV
    let csv = `SEATING CHART - ${data.exam.title}\n`;
    csv += `Date: ${data.exam.date ? new Date(data.exam.date).toLocaleDateString() : 'TBD'}\n`;
    csv += `Time: ${data.exam.startTime || 'TBD'} - ${data.exam.endTime || 'TBD'}\n\n`;
    
    for (const hall of halls) {
      csv += `\nHall: ${hall.hallName}\n`;
      csv += `Total Students: ${hall.totalSeats}\n\n`;
      csv += `Bench-Seat,Roll No,Student Name,Department\n`;
      
      for (const student of hall.students) {
        const seatLabel = `${student.benchNumber}-${student.seatNumber}`;
        const name = (student.studentName || 'N/A').replace(/,/g, ' ');
        const rollNo = student.rollNo || 'N/A';
        const dept = (student.department || 'N/A').replace(/,/g, ' ');
        
        csv += `${seatLabel},${rollNo},${name},${dept}\n`;
      }
      
      csv += `\n`;
    }
    
    csv += `\nGenerated on: ${new Date().toLocaleString()}\n`;
    
    return csv;
    
  } catch (err) {
    console.error('generateSeatingChartCSV error:', err);
    throw err;
  }
}

module.exports = {
  generateSeatingChartData,
  generateSeatingChartPDF,
  generateSeatingChartCSV
};
