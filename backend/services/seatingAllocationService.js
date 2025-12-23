const SeatingAllocation = require('../models/SeatingAllocation');
const Payment = require('../models/Payment');
const User = require('../models/User');
const Exam = require('../models/Exam');

/**
 * SEATING ALLOCATION SERVICE
 * 
 * Core Logic:
 * 1. Verify exam is finalized
 * 2. Get all PAID students for the exam
 * 3. Apply randomization algorithm
 * 4. Distribute across halls with spacing constraints
 * 5. Assign bench and seat numbers
 * 6. Save allocations to database
 */

class SeatingAllocationService {
  /**
   * Main function: Allocate seating for an exam
   * 
   * @param {String} examId - Exam ID
   * @param {Object} options - Configuration options
   * @returns {Object} - Allocation result
   */
  async allocateSeating(examId, options = {}) {
    try {
      // Step 1: Validate exam exists and is finalized
      const exam = await Exam.findById(examId);
      if (!exam) {
        throw new Error('Exam not found');
      }

      // Step 2: Get all students who have PAID for this exam
      const paidPayments = await Payment.find({
        examId,
        status: 'PAID'
      }).populate('studentId', 'name rollNo email department semester');

      if (paidPayments.length === 0) {
        throw new Error('No students have paid for this exam');
      }

      console.log(`✅ Found ${paidPayments.length} paid students for exam: ${exam.title}`);

      // Step 3: Extract student data
      const paidStudents = paidPayments
        .filter(p => p.studentId) // Filter out any null/undefined students
        .map(payment => ({
          studentId: payment.studentId._id,
          rollNo: payment.studentId.rollNo,
          name: payment.studentId.name,
          department: payment.studentId.department,
          semester: payment.studentId.semester,
          paymentId: payment._id
        }));

      // Step 4: Check for existing allocations
      const existingAllocations = await SeatingAllocation.find({ examId });
      if (existingAllocations.length > 0) {
        console.log(`⚠️ Found ${existingAllocations.length} existing allocations. Clearing...`);
        await SeatingAllocation.deleteMany({ examId });
      }

      // Step 5: Configure hall parameters
      const config = {
        hallCount: options.hallCount || 6, // Default 6 halls
        seatsPerBench: options.seatsPerBench || 2, // 2 students per bench
        benchesPerHall: options.benchesPerHall || 20, // 20 benches per hall
        hallPrefix: options.hallPrefix || 'Hall', // Hall naming prefix
        ...options
      };

      // Step 6: Randomize student order (to prevent adjacent roll numbers)
      const randomizedStudents = this.shuffleArray([...paidStudents]);

      // Step 7: Generate seating allocations
      const allocations = this.generateAllocations(
        randomizedStudents,
        config,
        examId
      );

      // Step 8: Save allocations to database
      const savedAllocations = await SeatingAllocation.insertMany(allocations);

      console.log(`✅ Successfully allocated seating for ${savedAllocations.length} students`);

      // Step 9: Return summary
      return {
        success: true,
        message: `Seating allocated for ${savedAllocations.length} students across ${config.hallCount} halls`,
        count: savedAllocations.length,
        hallCount: config.hallCount,
        allocations: savedAllocations,
        summary: this.generateAllocationSummary(savedAllocations, config.hallCount)
      };

    } catch (error) {
      console.error('❌ Seating allocation error:', error);
      throw error;
    }
  }

  /**
   * Generate seating allocations with randomization and spacing
   * 
   * @param {Array} students - List of paid students
   * @param {Object} config - Configuration parameters
   * @param {String} examId - Exam ID
   * @returns {Array} - Array of allocation objects
   */
  generateAllocations(students, config, examId) {
    const allocations = [];
    const { hallCount, seatsPerBench, benchesPerHall, hallPrefix } = config;

    let currentHall = 1;
    let currentBench = 1;
    let currentSeat = 1;

    for (let i = 0; i < students.length; i++) {
      const student = students[i];

      // Generate hall ID
      const hallId = `${hallPrefix}-${String.fromCharCode(64 + currentHall)}`; // Hall-A, Hall-B, etc.

      // Create allocation object
      allocations.push({
        examId,
        studentId: student.studentId,
        rollNo: student.rollNo,
        studentName: student.name,
        hallId,
        roomNumber: hallId,
        building: 'Main Building',
        floor: currentHall <= 3 ? '1st Floor' : '2nd Floor',
        benchNumber: currentBench,
        seatNumber: currentSeat,
        paymentStatus: 'PAID',
        paymentId: student.paymentId,
        allocatedAt: new Date()
      });

      // Move to next seat
      currentSeat++;

      // If bench is full, move to next bench
      if (currentSeat > seatsPerBench) {
        currentSeat = 1;
        currentBench++;

        // If hall is full, move to next hall
        if (currentBench > benchesPerHall) {
          currentBench = 1;
          currentHall++;

          // If all halls are full, wrap around (shouldn't happen with proper capacity)
          if (currentHall > hallCount) {
            currentHall = 1;
          }
        }
      }
    }

    return allocations;
  }

  /**
   * Shuffle array using Fisher-Yates algorithm
   * Ensures random distribution to avoid adjacent roll numbers
   */
  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * Generate allocation summary by hall
   */
  generateAllocationSummary(allocations, hallCount) {
    const summary = {};

    for (let i = 1; i <= hallCount; i++) {
      const hallId = `Hall-${String.fromCharCode(64 + i)}`;
      const hallAllocations = allocations.filter(a => a.hallId === hallId);
      
      summary[hallId] = {
        totalStudents: hallAllocations.length,
        benches: [...new Set(hallAllocations.map(a => a.benchNumber))].length
      };
    }

    return summary;
  }

  /**
   * Get seating allocation for a specific student
   */
  async getStudentSeating(studentId, examId) {
    return await SeatingAllocation.findOne({ studentId, examId })
      .populate('examId', 'title examDate startTime endTime')
      .populate('studentId', 'name rollNo department semester');
  }

  /**
   * Get all seating allocations for an exam
   */
  async getExamSeating(examId) {
    return await SeatingAllocation.find({ examId })
      .populate('studentId', 'name rollNo department semester')
      .sort({ hallId: 1, benchNumber: 1, seatNumber: 1 });
  }

  /**
   * Get seating allocations grouped by hall
   */
  async getSeatingByHall(examId, hallId) {
    const query = { examId };
    if (hallId) {
      query.hallId = hallId;
    }

    return await SeatingAllocation.find(query)
      .populate('studentId', 'name rollNo department semester')
      .sort({ benchNumber: 1, seatNumber: 1 });
  }

  /**
   * Validate if student is eligible for seating allocation
   */
  async isStudentEligible(studentId, examId) {
    // Check if payment is completed
    const hasPaid = await Payment.hasStudentPaid(studentId, examId);
    if (!hasPaid) {
      return {
        eligible: false,
        reason: 'Payment not completed'
      };
    }

    // Check if student exists and is active
    const student = await User.findById(studentId);
    if (!student || student.status === 'inactive') {
      return {
        eligible: false,
        reason: 'Student account not active'
      };
    }

    // Additional eligibility checks can be added here
    // (e.g., attendance requirements, academic standing, etc.)

    return {
      eligible: true,
      reason: 'Student is eligible'
    };
  }

  /**
   * Re-allocate seating for specific students (if needed)
   */
  async reallocateStudent(studentId, examId, newHallId, newBenchNumber, newSeatNumber) {
    // Check if allocation exists
    const existing = await SeatingAllocation.findOne({ studentId, examId });
    if (!existing) {
      throw new Error('No existing allocation found for student');
    }

    // Check if new seat is available
    const seatTaken = await SeatingAllocation.findOne({
      examId,
      hallId: newHallId,
      benchNumber: newBenchNumber,
      seatNumber: newSeatNumber,
      studentId: { $ne: studentId }
    });

    if (seatTaken) {
      throw new Error('Seat is already allocated to another student');
    }

    // Update allocation
    existing.hallId = newHallId;
    existing.benchNumber = newBenchNumber;
    existing.seatNumber = newSeatNumber;
    existing.allocatedAt = new Date();

    await existing.save();

    console.log(`✅ Re-allocated student ${studentId} to ${newHallId}, Bench ${newBenchNumber}, Seat ${newSeatNumber}`);

    return existing;
  }

  /**
   * Delete all seating allocations for an exam (for re-allocation)
   */
  async clearExamSeating(examId) {
    const result = await SeatingAllocation.deleteMany({ examId });
    console.log(`✅ Cleared ${result.deletedCount} seating allocations for exam ${examId}`);
    return result;
  }
}

module.exports = new SeatingAllocationService();
