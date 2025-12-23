const mongoose = require('mongoose');
const Event = require('../models/Event');

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/zignasa';

(async function(){
  try{
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to', uri);
    const today = new Date();
    today.setHours(0,0,0,0);
    console.log('Today (local midnight):', today.toISOString());

    const pending = await Event.find({ status: 'Pending' }).sort({ createdAt: -1 });
    console.log('Total pending events:', pending.length);
    pending.forEach(ev => {
      console.log('ID:', ev._id.toString(), 'title:', ev.title, 'date:', ev.date, 'dateUTC:', ev.date ? ev.date.toISOString() : 'null', 'ts:', ev.date ? ev.date.getTime() : 'null');
    });

    await mongoose.disconnect();
    process.exit(0);
  }catch(e){
    console.error(e);
    process.exit(1);
  }
})();
