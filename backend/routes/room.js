const express = require('express');
const router = express.Router();

const roomController = require('../controllers/roomController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Get all rooms
router.get('/', roomController.getAllRooms);

// Get room by code
router.get('/:roomCode', roomController.getRoomByCode);

// Create new room
router.post('/', roomController.createRoom);

// Update room
router.put('/:id', roomController.updateRoom);

// Delete room
router.delete('/:id', roomController.deleteRoom);

module.exports = router;
