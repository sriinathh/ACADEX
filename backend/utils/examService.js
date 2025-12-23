const Exam = require('../models/Exam');
const Payment = require('../models/Payment');
const EligibilityCheck = require('../models/EligibilityCheck');
const HallTicket = require('../models/HallTicket');
const SeatingAllocation = require('../models/SeatingAllocation');
const Room = require('../models/Room');
const User = require('../models/User');
const { allocateSeats } = require('./seatingAlgorithm');
const { generateHallTicketQR } = require('./qrGenerator');

/**
 * Finalize exam and trigger automated workflows
 * This should be called when admin finalizes an exam
 * @param {String} examId - Exam ID
 * @param {String} finalizedBy - User ID who finalized the exam
 * @returns {Object} Finalization result
 */
async function finalizeExam(examId, finalizedBy) {
  try {
    const exam = await Exam.findById(examId);
    
    if (!exam) {
      throw new Error('Exam not found');
    }
    
    if (exam.isFinalized) {
      return {
        success: false,
        message: 'Exam is already finalized'
      };
    }
    
    // Mark exam as finalized
    exam.isFinalized = true;
    exam.finalizedAt = new Date();
    exam.finalizedBy = finalizedBy;
    await exam.save();
    
    return {
      success: true,
      message: 'Exam finalized successfully',
      exam,
      note: 'Seating allocation will run automatically once students complete payment'
    };
    
  } catch (err) {
    console.error('finalizeExam error:', err);
    throw err;
  }
}

/**
 * Automated seating allocation trigger
 * This runs seating allocation for all paid students
 * @param {String} examId - Exam ID
 * @param {Object} options - Allocation options
 * @returns {Object} Allocation result
 */
async function runAutomatedSeatingAllocation(examId, options = {}) {
  try {
    const exam = await Exam.findById(examId);
    
    if (!exam) {
      throw new Error('Exam not found');
    }
    
    if (!exam.isFinalized) {
      return {
        success: false,
        message: 'Exam must be finalized before seating allocation'
      };
    }
    
    if (exam.seatingGenerated) {
      return {
        success: false,
        message: 'Seating allocation already completed for this exam'
      };
    }
    
    // Step 1: Get all students who have paid
    const paidPayments = await Payment.find({ 
      examId, 
      status: 'PAID' 
    }).populate('studentId');
    
    if (paidPayments.length === 0) {
      return {
        success: false,
        message: 'No paid students found for seating allocation'
      };
    }
    
    // Step 2: Get eligible students (paid + other eligibility criteria)
    const eligibleStudents = [];
    
    for (const payment of paidPayments) {
      const student = payment.studentId;
      if (!student) continue;
      
      // Check other eligibility criteria (attendance, detention, etc.)
      const isEligible = student.attendance >= 75; // Add more checks as needed
      
      if (isEligible) {
        eligibleStudents.push({
          _id: student._id,
          id: student._id,
          name: student.name,
          rollNo: student.rollNo,
          branch: student.department,
          department: student.department,
          semester: student.semester
        });
      }
    }
    
    if (eligibleStudents.length === 0) {
      return {
        success: false,
        message: 'No eligible students found after applying criteria'
      };
    }
    
    // Step 3: Get available halls/rooms
    const rooms = await Room.find({ isActive: true }).sort({ roomCode: 1 });
    
    if (rooms.length === 0) {
      return {
        success: false,
        message: 'No active rooms available for seating allocation'
      };
    }
    
    const halls = rooms.map(room => ({
      hallId: room._id.toString(),
      roomCode: room.roomCode,
      name: room.roomCode,
      rows: room.rows || 6,
      cols: room.cols || 8,
      capacity: room.capacity
    }));
    
    // Step 4: Run seating allocation algorithm
    const spacingRule = options.spacingRule || 'one-seat-gap';
    const allocationResult = allocateSeats(eligibleStudents, halls, {
      spacingRule,
      randomize: true,
      branchMixing: true
    });
    
    if (!allocationResult.success) {
      return {
        success: false,
        message: 'Seating allocation failed',
        error: allocationResult.message
      };
    }
    
    // Step 5: Save seating allocations to database
    const seatingRecords = [];
    for (const allocation of allocationResult.allocations) {
      const seating = await SeatingAllocation.findOneAndUpdate(
        { studentId: allocation.studentId, examId },
        {
          studentId: allocation.studentId,
          examId,
          rollNo: allocation.rollNo,
          studentName: allocation.name,
          roomNumber: allocation.hallId,
          building: allocation.hallName,
          benchNumber: allocation.benchNumber.toString(),
          seatNumber: allocation.seatNumber.toString(),
          row: allocation.benchNumber,
          column: allocation.seatNumber
        },
        { upsert: true, new: true }
      );
      seatingRecords.push(seating);
    }
    
    // Step 6: Mark seating as generated
    exam.seatingGenerated = true;
    await exam.save();
    
    // Step 7: Trigger hall ticket generation (optional - can be done separately)
    // await generateHallTicketsForExam(examId);
    
    return {
      success: true,
      message: 'Automated seating allocation completed successfully',
      totalStudents: eligibleStudents.length,
      allocatedStudents: allocationResult.allocatedStudents,
      unallocatedStudents: allocationResult.unallocatedStudents,
      halls: allocationResult.halls
    };
    
  } catch (err) {
    console.error('runAutomatedSeatingAllocation error:', err);
    throw err;
  }
}

/**
 * Generate hall tickets for all allocated students
 * @param {String} examId - Exam ID
 * @returns {Object} Generation result
 */
async function generateHallTicketsForExam(examId) {
  try {
    const exam = await Exam.findById(examId);
    
    if (!exam) {
      throw new Error('Exam not found');
    }
    
    if (!exam.seatingGenerated) {
      return {
        success: false,
        message: 'Seating allocation must be completed before generating hall tickets'
      };
    }
    
    if (exam.hallTicketsGenerated) {
      return {
        success: false,
        message: 'Hall tickets already generated for this exam'
      };
    }
    
    // Get all seating allocations
    const seatings = await SeatingAllocation.find({ examId })
      .populate('studentId', 'name email rollNo department semester profilePic');
    
    if (seatings.length === 0) {
      return {
        success: false,
        message: 'No seating allocations found'
      };
    }
    
    const generatedTickets = [];
    const errors = [];
    
    // Generate hall ticket for each seating allocation
    for (const seating of seatings) {
      try {
        const student = seating.studentId;
        if (!student) {
          errors.push({ 
            studentId: seating.studentId, 
            error: 'Student not found' 
          });
          continue;
        }
        
        // Check if hall ticket already exists
        let hallTicket = await HallTicket.findOne({ 
          studentId: student._id, 
          examId 
        });
        
        if (hallTicket) {
          // Update existing hall ticket
          hallTicket.hallId = seating.roomNumber;
          hallTicket.roomNumber = seating.roomNumber;
          hallTicket.building = seating.building;
          hallTicket.benchNumber = parseInt(seating.benchNumber);
          hallTicket.seatNumber = `${seating.benchNumber}-${seating.seatNumber}`;
        } else {
          // Create new hall ticket
          hallTicket = new HallTicket({
            studentId: student._id,
            examId,
            rollNo: student.rollNo,
            studentName: student.name,
            examTitle: exam.title,
            examDate: exam.examDate || exam.date,
            startTime: exam.startTime,
            endTime: exam.endTime,
            hallId: seating.roomNumber,
            roomNumber: seating.roomNumber,
            building: seating.building,
            benchNumber: parseInt(seating.benchNumber),
            seatNumber: `${seating.benchNumber}-${seating.seatNumber}`,
            examDetails: {
              subject: exam.courseName || exam.title,
              session: exam.session,
              duration: exam.duration
            }
          });
        }
        
        // Generate QR code with full details for Google Lens scanning
        const qrData = await generateHallTicketQR({
          studentId: student._id.toString(),
          examId: examId.toString(),
          hallId: seating.roomNumber,
          benchNumber: parseInt(seating.benchNumber),
          seatNumber: parseInt(seating.seatNumber),
          rollNo: student.rollNo,
          studentName: student.name,
          examTitle: exam.title || exam.courseName,
          examDate: exam.examDate || exam.date,
          branch: student.department || student.branch,
          semester: student.semester
        });
        
        hallTicket.qrData = qrData.qrData;
        hallTicket.qrCodeUrl = qrData.qrCode;
        hallTicket.status = 'generated';
        hallTicket.generatedAt = new Date();
        
        await hallTicket.save();
        generatedTickets.push(hallTicket);
        
      } catch (err) {
        errors.push({ 
          studentId: seating.studentId, 
          error: err.message 
        });
      }
    }
    
    // Mark hall tickets as generated
    exam.hallTicketsGenerated = true;
    await exam.save();
    
    // Emit real-time notification
    try {
      const io = require('./io').getIo();
      if (io) {
        io.emit('hall_tickets_generated', {
          examId,
          examTitle: exam.title,
          count: generatedTickets.length
        });
      }
    } catch (e) {
      console.warn('Could not emit hall_tickets_generated event', e?.message);
    }
    
    return {
      success: true,
      message: `Generated ${generatedTickets.length} hall tickets`,
      generated: generatedTickets.length,
      errors: errors.length,
      errorDetails: errors
    };
    
  } catch (err) {
    console.error('generateHallTicketsForExam error:', err);
    throw err;
  }
}

/**
 * Complete workflow: finalize exam → wait for payments → allocate seating → generate hall tickets
 * This is a convenience function that orchestrates the entire flow
 * @param {String} examId - Exam ID
 * @param {String} userId - User who initiated the workflow
 * @returns {Object} Workflow result
 */
async function completeExamWorkflow(examId, userId) {
  try {
    // Step 1: Finalize exam
    const finalizationResult = await finalizeExam(examId, userId);
    
    if (!finalizationResult.success) {
      return finalizationResult;
    }
    
    return {
      success: true,
      message: 'Exam finalized. Waiting for student payments before seating allocation.',
      workflow: {
        step: 'finalized',
        nextStep: 'payment_collection',
        note: 'Run seating allocation manually after sufficient payments are collected'
      }
    };
    
  } catch (err) {
    console.error('completeExamWorkflow error:', err);
    return {
      success: false,
      message: 'Workflow failed',
      error: err.message
    };
  }
}

module.exports = {
  finalizeExam,
  runAutomatedSeatingAllocation,
  generateHallTicketsForExam,
  completeExamWorkflow
};
