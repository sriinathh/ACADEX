#!/usr/bin/env node
// Approve an event by id (dev helper)
// Usage: node scripts/approveEvent.js <eventId>
// Optionally set APPROVER_ID env to record who approved it.

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Event = require('../models/Event');

async function run() {
  const args = process.argv.slice(2);
  if (!args[0]) {
    console.error('Usage: node scripts/approveEvent.js <eventId>');
    process.exit(1);
  }
  const id = args[0];
  try {
    await connectDB();
    const update = { status: 'Approved', approvedAt: new Date() };
    if (process.env.APPROVER_ID) update.approvedBy = process.env.APPROVER_ID;
    const ev = await Event.findByIdAndUpdate(id, update, { new: true });
    if (!ev) {
      console.error('Event not found:', id);
      process.exit(2);
    }
    console.log('Event approved:', ev._id.toString());
    console.log(JSON.stringify(ev, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Failed to approve event:', err.message || err);
    process.exit(3);
  }
}

run();
