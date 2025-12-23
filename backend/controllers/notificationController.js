const Notification = require('../models/Notification');

exports.sendNotification = async (req, res) => {
  try {
    const { userId, type, title, message, meta } = req.body;
    const n = await Notification.create({ userId, type, title, message, meta });
    const io = req.app.get('io');
    if (io && userId) io.to(`user:${userId}`).emit('notification:new', n);
    res.json(n);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

exports.getForUser = async (req, res) => {
  try {
    const userId = req.user.id;
    const items = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(50);
    res.json(items);
  } catch (err) { res.status(500).json({ error: err.message }); }
};
