// Basic exam controller stubs for development
exports.getStats = async (req, res) => {
  try {
    res.json({ totalStudents: 1200, paymentsCompleted: 980, hallTickets: 900, seatingCharts: 12 });
  } catch (err) { res.status(500).json({ message: 'failed' }); }
};

exports.createOrder = async (req, res) => {
  try {
    // return a fake order
    res.json({ orderId: 'order_' + Date.now(), amount: req.body.amount || 10000, currency: 'INR' });
  } catch (err) { res.status(500).json({ message: 'failed' }); }
};

exports.verifyPayment = async (req, res) => {
  try { res.json({ success: true, paymentId: req.body.razorpayResponse?.razorpay_payment_id || 'pay_123' }); }
  catch (err) { res.status(500).json({ message: 'failed' }); }
};

exports.savePayment = async (req, res) => {
  try { res.json({ success: true }); } catch (err) { res.status(500).json({ message: 'failed' }); }
};

exports.generateHallticket = async (req, res) => {
  try { res.json({ success: true, hallticketId: 'ht_' + Date.now() }); } catch (err) { res.status(500).json({ message: 'failed' }); }
};

exports.getHallticketsForStudent = async (req, res) => {
  try { res.json([]); } catch (err) { res.status(500).json({ message: 'failed' }); }
};

exports.generateSeating = async (req, res) => {
  try { res.json({ success: true, seatingId: 'seat_' + Date.now(), rooms: [] }); } catch (err) { res.status(500).json({ message: 'failed' }); }
};

exports.getSeating = async (req, res) => { try { res.json({ seating: null }); } catch (err) { res.status(500).json({ message: 'failed' }); } };

exports.getRooms = async (req, res) => { try { res.json([]); } catch (err) { res.status(500).json({ message: 'failed' }); } };

exports.addSubject = async (req, res) => { try { res.json({ success: true }); } catch (err) { res.status(500).json({ message: 'failed' }); } };
exports.getSubjects = async (req, res) => { try { res.json([{ name: 'Maths' }, { name: 'Physics' }]); } catch (err) { res.status(500).json({ message: 'failed' }); } };

exports.addSchedule = async (req, res) => { try { res.json({ success: true }); } catch (err) { res.status(500).json({ message: 'failed' }); } };
exports.getSchedules = async (req, res) => { try { res.json([]); } catch (err) { res.status(500).json({ message: 'failed' }); } };

exports.aiPredict = async (req, res) => {
  try {
    res.json({ risk: 'Medium', avgScore: 13.8, recommendations: ['Increase study hours', 'Reduce absences', 'Attend practice tests'] });
  } catch (err) { res.status(500).json({ message: 'failed' }); }
};

exports.recentPayments = async (req, res) => {
  try { res.json([]); } catch (err) { res.status(500).json({ message: 'failed' }); }
};
