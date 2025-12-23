const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const roleMiddleware = require('../middleware/roleMiddleware');

// Public admin login if implemented in adminController
router.post('/login', adminController.adminLogin);

// Protect admin routes
router.use(auth);
router.use(roleMiddleware(['admin']));

router.get('/users', adminController.getAllUsers);
router.get('/users/:role', adminController.getUsersByRole);
router.delete('/delete/:id', adminController.deleteUser);
router.get('/dashboard', adminController.getDashboard);
router.post('/grant-role', adminController.grantRole);

module.exports = router;
