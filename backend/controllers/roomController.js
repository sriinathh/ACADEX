const Room = require('../models/Room');

/**
 * Get all rooms
 * GET /api/rooms
 */
exports.getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ isActive: true })
      .sort({ block: 1, floor: 1, roomCode: 1 });
    
    return res.json({
      success: true,
      rooms
    });
  } catch (err) {
    console.error('getAllRooms error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Get room by code
 * GET /api/rooms/:roomCode
 */
exports.getRoomByCode = async (req, res) => {
  try {
    const { roomCode } = req.params;
    
    const room = await Room.findOne({ roomCode });
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }
    
    return res.json({
      success: true,
      room
    });
  } catch (err) {
    console.error('getRoomByCode error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Create a new room
 * POST /api/rooms
 */
exports.createRoom = async (req, res) => {
  try {
    const { roomCode, block, floor, rows, cols, capacity, facilities } = req.body;
    
    // Validation
    if (!roomCode || !block || !rows || !cols || !capacity) {
      return res.status(400).json({
        success: false,
        message: 'Required fields: roomCode, block, rows, cols, capacity'
      });
    }
    
    // Check if room already exists
    const existing = await Room.findOne({ roomCode });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Room with this code already exists'
      });
    }
    
    // Create room
    const room = new Room({
      roomCode,
      block,
      floor,
      rows: parseInt(rows),
      cols: parseInt(cols),
      capacity: parseInt(capacity),
      facilities: facilities || [],
      createdBy: req.user?.id
    });
    
    await room.save();
    
    return res.json({
      success: true,
      message: 'Room created successfully',
      room
    });
  } catch (err) {
    console.error('createRoom error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to create room',
      error: err.message
    });
  }
};

/**
 * Update room
 * PUT /api/rooms/:id
 */
exports.updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const room = await Room.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }
    
    return res.json({
      success: true,
      message: 'Room updated successfully',
      room
    });
  } catch (err) {
    console.error('updateRoom error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Delete room (soft delete)
 * DELETE /api/rooms/:id
 */
exports.deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    
    const room = await Room.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }
    
    return res.json({
      success: true,
      message: 'Room deleted successfully'
    });
  } catch (err) {
    console.error('deleteRoom error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

module.exports = exports;
