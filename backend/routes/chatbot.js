const express = require('express');
const router = express.Router();
const chatbotController = require('../controllers/chatbotController');
const mistralController = require('../controllers/mistralController');
const auth = require('../middleware/auth');

// Lightweight ping endpoint (no auth) to verify route registration
router.get('/ping', (req, res) => res.json({ ok: true, path: '/api/chatbot/ping' }));

// Temporary unprotected POST for debugging (helps determine if auth is blocking requests)
router.post('/chat-unprotected', chatbotController.chat);

// Debug: list available routes on this router (helps verify mounting)
router.get('/routes', (req, res) => {
	try {
		const list = [];
		router.stack.forEach((layer) => {
			if (layer.route && layer.route.path) {
				const methods = Object.keys(layer.route.methods || {}).map(m => m.toUpperCase()).join(',');
				list.push({ path: `/api/chatbot${layer.route.path}`, methods });
			}
		});
		return res.json({ routes: list });
	} catch (err) {
		console.error('Error listing chatbot routes:', err);
		return res.status(500).json({ error: err.message || String(err) });
	}
});

router.use(auth);

router.post('/chat', chatbotController.chat);
router.post('/mistral', mistralController.chat);
router.get('/history', chatbotController.getChatHistory);

module.exports = router;
