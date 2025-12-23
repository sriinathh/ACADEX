// Dev helper: approve all pending events with date >= today
const mongoose = require('mongoose');
const Event = require('../models/Event');

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/zignasa';

(async function main(){
  try{
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('✅ MongoDB connected:', uri);

    const today = new Date();
    today.setHours(0,0,0,0);

    const pending = await Event.find({ status: 'Pending', date: { $gte: today } });
    console.log('Pending upcoming events found:', pending.length);

    for(const ev of pending){
      ev.status = 'Approved';
      ev.approvedBy = ev.createdBy || null;
      ev.approvedAt = new Date();
      await ev.save();
      console.log('Approved:', ev._id.toString(), 'title:', ev.title, 'date:', ev.date);
    }

    await mongoose.disconnect();
    console.log('Done.');
    process.exit(0);
  }catch(err){
    console.error('Error approving events:', err);
    process.exit(1);
  }
})();
