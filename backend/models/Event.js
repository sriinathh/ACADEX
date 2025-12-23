const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  date: { type: Date, required: true },
  eventDate: { type: Date },
  time: { type: String },
  venue: { type: String, default: '' },
  category: { type: String, default: 'other' },
  posterURL: { type: String, default: '' },
  documentURL: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  organizerName: { type: String },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rejectionReason: { type: String },
  registrations: [
    {
      studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      name: String,
      email: String,
      registeredAt: { type: Date, default: Date.now }
    }
  ],
  maxParticipants: { type: Number },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

EventSchema.index({ status: 1, date: -1 });
EventSchema.index({ createdBy: 1 });

// Helper: determine if a status value means "published"
const isPublishedStatus = (s) => {
  if (!s) return false;
  const v = String(s).toLowerCase();
  return v === 'published' || v === 'approved';
};

// Pre-save: capture previous status so post-save can detect transitions
EventSchema.pre('save', async function (next) {
  try {
    if (this.isNew) {
      this._prevStatus = null;
      return next();
    }
    try {
      const orig = await this.constructor.findById(this._id).select('status').lean();
      this._prevStatus = orig ? orig.status : null;
    } catch (e) {
      this._prevStatus = null;
    }
    return next();
  } catch (err) {
    return next(err);
  }
});

// Post-save: when event becomes published/approved, create notifications and send emails
EventSchema.post('save', function (doc) {
  (async () => {
    try {
      const prev = this._prevStatus;
      const curr = doc.status;
      const becamePublished = !isPublishedStatus(prev) && isPublishedStatus(curr);
      const wasAlreadyPublishedOnCreate = (prev === null) && isPublishedStatus(curr);

      if (!becamePublished && !wasAlreadyPublishedOnCreate) return;

      const Notification = require('./Notification');
      const User = require('./User');
      const mail = require('../utils/mail');
      const ioHelper = require('../utils/io');

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

      const registrations = Array.isArray(doc.registrations) ? doc.registrations : [];

      if (!registrations.length) {
        // nothing to notify
        return;
      }

      const now = new Date();
      const notifications = [];
      const emails = [];

      // Avoid duplicates: for each registration check if a notification for this event already exists
      for (const r of registrations) {
        try {
          const userId = r.studentId || null;
          // Skip if no user id
          if (!userId) continue;

          const exists = await Notification.exists({ userId, relatedId: doc._id, relatedModel: 'Event', type: 'event' });
          if (exists) continue;

          const title = `New event published: ${doc.title}`;
          const message = `New event published: ${doc.title}`;
          notifications.push({ userId, title, message, type: 'event', relatedId: doc._id, relatedModel: 'Event', isRead: false, createdAt: now });

          // Prepare email
          if (r.email) {
            const to = r.email;
            const subject = `New Event: ${doc.title}`;
            const html = `<div style="font-family: Arial, sans-serif; max-width:600px;">
              <h2>${doc.title}</h2>
              <p><strong>Date:</strong> ${doc.date ? new Date(doc.date).toLocaleString() : ''}</p>
              <p><strong>Venue:</strong> ${doc.venue || ''}</p>
              <p>Click to view event: <a href="${frontendUrl}/events/${doc._id}">${frontendUrl}/events/${doc._id}</a></p>
              <p>Thank you,<br/>Event Management System</p>
            </div>`;
            emails.push({ to, subject, html, text: `New event published: ${doc.title} - ${frontendUrl}/events/${doc._id}` });
          }
        } catch (e) {
          console.warn('notify: per-registration processing failed', e?.message || e);
        }
      }

      // Insert notifications in bulk
      let createdCount = 0;
      if (notifications.length) {
        try {
          await Notification.insertMany(notifications, { ordered: false });
          createdCount = notifications.length;
        } catch (insertErr) {
          // insertMany may throw for dup keys; try to count successfully inserted documents
          console.warn('Notification.insertMany partial failure', insertErr?.message || insertErr);
          // best-effort: count those that now exist
          const ids = await Promise.all(notifications.map(async (n) => {
            const ex = await Notification.findOne({ userId: n.userId, relatedId: n.relatedId, type: 'event' }).select('_id').lean();
            return ex ? 1 : 0;
          }));
          createdCount = ids.reduce((a,b) => a + b, 0);
        }
      }

      // Emit realtime notification events if io is available
      try {
        const io = ioHelper.getIo();
        if (io && notifications.length) {
          for (const n of notifications) {
            try {
              // emit to a user-specific room and a global notifications room
              io.to(`user:${n.userId}`).emit('notification:new', n);
            } catch (ee) { try { io.emit('notification:new', n); } catch (_) {} }
          }
        }
      } catch (emitErr) {
        console.warn('notify: realtime emit failed', emitErr?.message || emitErr);
      }

      // Send emails with simple retry logic (non-blocking)
      (async () => {
        let sent = 0;
        const sendWithRetry = async (mailOpts, attempts = 2) => {
          for (let i = 0; i <= attempts; i++) {
            try {
              await mail.sendEmail({ to: mailOpts.to, subject: mailOpts.subject, html: mailOpts.html, text: mailOpts.text });
              return true;
            } catch (e) {
              console.warn('sendEmail attempt failed', e?.message || e);
              // backoff
              await new Promise(r => setTimeout(r, 500 * (i + 1)));
            }
          }
          return false;
        };

        for (const m of emails) {
          try {
            const ok = await sendWithRetry(m, 2);
            if (ok) sent++;
          } catch (e) {
            console.warn('notify: email send error', e?.message || e);
          }
        }

        // Log summary
        console.log(`EventNotify: event=${doc._id} notifications_created=${createdCount} emails_sent=${sent}`);
      })();

    } catch (err) {
      console.error('Event post-save notification error', err?.message || err);
    }
  })();
});

module.exports = mongoose.model('Event', EventSchema);
