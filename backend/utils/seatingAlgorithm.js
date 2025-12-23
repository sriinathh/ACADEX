/**
 * Seating Allocation Algorithm
 * Fairly allocates students to seats with randomization and spacing rules
 */

/**
 * Shuffle array using Fisher-Yates algorithm
 * Ensures fair randomization for seating allocation
 */
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generate available seat positions based on hall configuration and spacing rule
 * @param {Object} hall - Hall configuration object
 * @param {String} spacingRule - Spacing rule ('one-seat-gap', 'alternate-bench', 'normal')
 * @returns {Array} Array of available seat positions {bench, seat}
 */
function generateAvailableSeats(hall, spacingRule = 'one-seat-gap') {
  const { rows, cols, capacity } = hall;
  const seats = [];
  
  if (spacingRule === 'one-seat-gap') {
    // Skip every other seat for social distancing
    for (let bench = 1; bench <= rows; bench++) {
      for (let seat = 1; seat <= cols; seat += 2) {
        seats.push({ bench, seat });
      }
    }
  } else if (spacingRule === 'alternate-bench') {
    // Use alternate benches only
    for (let bench = 1; bench <= rows; bench += 2) {
      for (let seat = 1; seat <= cols; seat++) {
        seats.push({ bench, seat });
      }
    }
  } else {
    // Normal - use all seats
    for (let bench = 1; bench <= rows; bench++) {
      for (let seat = 1; seat <= cols; seat++) {
        seats.push({ bench, seat });
      }
    }
  }
  
  // Limit to hall capacity if specified
  return seats.slice(0, capacity || seats.length);
}

/**
 * Main allocation function
 * Allocates students to seats across multiple halls
 * @param {Array} students - Eligible students array
 * @param {Array} halls - Available halls array
 * @param {Object} options - Allocation options
 * @returns {Object} Allocation result with hall-wise distribution
 */
function allocateSeats(students, halls, options = {}) {
  const {
    spacingRule = 'one-seat-gap',
    branchMixing = true,
    randomize = true
  } = options;
  
  // Step 1: Randomize students if required (for fairness)
  const studentsToAllocate = randomize ? shuffleArray(students) : [...students];
  
  // Step 2: Prepare halls with available seats based on spacing rule
  const hallsWithSeats = halls.map(hall => ({
    ...hall,
    availableSeats: generateAvailableSeats(hall, spacingRule),
    allocatedStudents: []
  }));
  
  // Step 3: Allocate students to halls
  const allocations = [];
  let currentHallIndex = 0;
  let hallSeatIndex = 0;
  
  for (const student of studentsToAllocate) {
    const currentHall = hallsWithSeats[currentHallIndex];
    
    // Check if current hall has available seats
    if (hallSeatIndex >= currentHall.availableSeats.length) {
      // Move to next hall
      currentHallIndex++;
      hallSeatIndex = 0;
      
      // Check if we have more halls
      if (currentHallIndex >= hallsWithSeats.length) {
        console.warn('Not enough halls to accommodate all students');
        break;
      }
    }
    
    const currentHall2 = hallsWithSeats[currentHallIndex];
    const seatPosition = currentHall2.availableSeats[hallSeatIndex];
    
    // Create allocation record
    const allocation = {
      studentId: student._id || student.id,
      rollNo: student.rollNo,
      name: student.name,
      branch: student.branch || student.department,
      semester: student.semester,
      hallId: currentHall2.roomCode || currentHall2._id || currentHall2.hallId,
      hallName: currentHall2.roomCode || currentHall2.name || currentHall2.hallName,
      benchNumber: seatPosition.bench,
      seatNumber: seatPosition.seat
    };
    
    allocations.push(allocation);
    currentHall2.allocatedStudents.push(allocation);
    hallSeatIndex++;
  }
  
  // Step 4: Prepare result summary
  const result = {
    success: true,
    totalStudents: students.length,
    allocatedStudents: allocations.length,
    unallocatedStudents: students.length - allocations.length,
    halls: hallsWithSeats.map(h => ({
      hallId: h.roomCode || h._id || h.hallId,
      hallName: h.roomCode || h.name || h.hallName,
      capacity: h.capacity,
      allocated: h.allocatedStudents.length,
      students: h.allocatedStudents
    })),
    allocations
  };
  
  return result;
}

/**
 * Allocate late-registered students without reshuffling existing seats
 * @param {Array} lateStudents - Late-registered students
 * @param {Array} halls - Available halls with existing allocations
 * @param {Object} options - Allocation options
 * @returns {Object} Late allocation result
 */
function allocateLateStudents(lateStudents, halls, options = {}) {
  const { spacingRule = 'one-seat-gap' } = options;
  
  // Randomize late students for fairness
  const studentsToAllocate = shuffleArray(lateStudents);
  const allocations = [];
  
  // Find available seats in each hall
  for (const hall of halls) {
    const allSeats = generateAvailableSeats(hall, spacingRule);
    const occupiedSeats = new Set(
      hall.allocatedStudents?.map(a => `${a.benchNumber}-${a.seatNumber}`) || []
    );
    
    const availableSeats = allSeats.filter(
      seat => !occupiedSeats.has(`${seat.bench}-${seat.seat}`)
    );
    
    // Allocate students to available seats
    while (studentsToAllocate.length > 0 && availableSeats.length > 0) {
      const student = studentsToAllocate.shift();
      const seatPosition = availableSeats.shift();
      
      const allocation = {
        studentId: student._id || student.id,
        rollNo: student.rollNo,
        name: student.name,
        branch: student.branch || student.department,
        semester: student.semester,
        hallId: hall.roomCode || hall._id || hall.hallId,
        hallName: hall.roomCode || hall.name || hall.hallName,
        benchNumber: seatPosition.bench,
        seatNumber: seatPosition.seat,
        isLateAllocation: true
      };
      
      allocations.push(allocation);
    }
  }
  
  return {
    success: true,
    allocatedStudents: allocations.length,
    unallocatedStudents: studentsToAllocate.length,
    allocations
  };
}

module.exports = {
  allocateSeats,
  generateAvailableSeats,
  shuffleArray,
  allocateLateStudents
};
