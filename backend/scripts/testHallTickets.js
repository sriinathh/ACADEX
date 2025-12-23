const mongoose = require('mongoose');
require('dotenv').config();

const HallTicket = require('../models/HallTicket');

async function main() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/acadex');
    console.log('Connected to MongoDB');
    
    // Find all hall tickets
    const tickets = await HallTicket.find({}).limit(5);
    console.log(`\nFound ${tickets.length} hall tickets:\n`);
    
    tickets.forEach((t, i) => {
      console.log(`--- Ticket ${i + 1} ---`);
      console.log('_id:', t._id);
      console.log('hallId:', t.hallId);
      console.log('qrData:', t.qrData);
      console.log('rollNo:', t.rollNo);
      console.log('studentName:', t.studentName);
      console.log('status:', t.status);
      console.log('');
    });
    
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

main();
