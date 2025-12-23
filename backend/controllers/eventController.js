// controllers/eventController.js

exports.getDashboard = async (req, res) => {
  try {
    res.json({
      message: "Welcome to Events Organizer Dashboard",
      user: req.user,
      data: {
        events: [],
        registrations: [],
        participants: []
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching dashboard", error: err.message });
  }
};

// Stats summary for events
exports.getStats = async (req, res) => {
  try {
    const Event = require('../models/Event');

    // Total events
    const totalEvents = await Event.countDocuments({});

    // Approved events
    const approvedEvents = await Event.countDocuments({ status: 'Approved' });

    // Pending approvals
    const pendingApprovals = await Event.countDocuments({ status: 'Pending' });

    // Total registrations (sum of registration arrays length)
    const regAgg = await Event.aggregate([
      { $project: { regCount: { $size: { $ifNull: ["$registrations", []] } } } },
      { $group: { _id: null, totalRegistrations: { $sum: "$regCount" } } }
    ]);
    const totalRegistrations = (regAgg && regAgg[0] && regAgg[0].totalRegistrations) ? regAgg[0].totalRegistrations : 0;

    // Optional: registrations by day for charts (last 14 days)
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
    const regsByDayAgg = await Event.aggregate([
      { $unwind: { path: "$registrations", preserveNullAndEmptyArrays: false } },
      { $match: { "registrations.registeredAt": { $gte: fourteenDaysAgo } } },
      { $project: { day: { $dateToString: { format: "%Y-%m-%d", date: "$registrations.registeredAt" } } } },
      { $group: { _id: "$day", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).catch(() => []);

    const registrationsByDay = (regsByDayAgg || []).map(r => ({ day: r._id, count: r.count }));

    return res.json({ success: true, stats: { totalEvents, approvedEvents, pendingApprovals, totalRegistrations, registrationsByDay } });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch stats', error: err.message });
  }
};

const Event = require('../models/Event');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const fs = require('fs');
const path = require('path');
const { sendEmail } = require('../utils/mail');
let cloudinary;
try {
  cloudinary = require('cloudinary').v2;
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }
} catch (err) {
  console.warn('Cloudinary not configured (missing dependency or env). Install cloudinary or set CLOUDINARY_* env vars to enable uploads.');
}

// Create a new event (multipart/form-data expected)
exports.createEvent = async (req, res) => {
  try {
    // Debug logging to help diagnose 403/authorization issues
    try {
      console.log('createEvent called - user:', req.user ? { id: req.user.id, roles: req.user.roles } : null, 'authHeader:', !!req.headers.authorization);
    } catch (e) { /* ignore logging errors */ }

    const { title, description, date, time, venue, category } = req.body || {};
    const createdBy = req.user ? req.user.id : null;

    // parse and validate date, combine with time (if provided) to store full ISO datetime
    let parsedDate = date ? new Date(date) : null;
    if (!parsedDate || isNaN(parsedDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid or missing event date' });
    }
    // If a time string was provided (e.g. '05:30' or '05:30:00'), merge it into the parsed date
    if (time && typeof time === 'string' && time.trim()) {
      try {
        const parts = time.split(':').map(p => parseInt(p, 10));
        const hrs = Number.isFinite(parts[0]) ? parts[0] : 0;
        const mins = Number.isFinite(parts[1]) ? parts[1] : 0;
        parsedDate.setHours(hrs, mins, 0, 0);
      } catch (e) {
        // ignore and keep date-only
      }
    }

    const eventData = { title, description, date: parsedDate, eventDate: parsedDate, time, venue, category, createdBy };

    // Handle uploaded files (multer stores them in uploads/profilePics by default)
    if (req.files) {
      // Poster
      if (req.files.poster && req.files.poster[0]) {
        const p = req.files.poster[0].path;
        if (cloudinary) {
          const resp = await cloudinary.uploader.upload(p, { folder: 'events/posters' });
          eventData.posterURL = resp.secure_url;
        } else {
          eventData.posterURL = `/uploads/profilePics/${req.files.poster[0].filename}`;
        }
        // remove local file
        try { fs.unlinkSync(p); } catch (e) {}
      }

      // Document (PDF)
      if (req.files.document && req.files.document[0]) {
        const d = req.files.document[0].path;
        if (cloudinary) {
          const resp = await cloudinary.uploader.upload(d, { folder: 'events/docs', resource_type: 'auto' });
          eventData.documentURL = resp.secure_url;
        } else {
          eventData.documentURL = `/uploads/profilePics/${req.files.document[0].filename}`;
        }
        try { fs.unlinkSync(d); } catch (e) {}
      }
    }

    // determine user roles safely (unused here but kept for future checks)
    const userRoles = (req.user && Array.isArray(req.user.roles)) ? req.user.roles : (req.user && req.user.role ? [req.user.role] : []);

    // By default, newly created events are saved as Pending so managers can review them.
    // However, allow auto-approval for trusted roles (e.g. 'eventManager').
    const AUTO_APPROVE_ROLE = 'eventManager';
    const isAutoApprove = userRoles.includes(AUTO_APPROVE_ROLE);
    eventData.status = isAutoApprove ? 'Approved' : 'Pending';
    const isAdminCreator = userRoles.includes('admin') || isAutoApprove;

    // If auto-approving, set approval metadata so clients see it as approved
    if (isAutoApprove) {
      eventData.approvedBy = createdBy;
      eventData.approvedAt = new Date();
    }

    const ev = await Event.create(eventData);

    // If auto-approved, emit immediately so students see the event without manual approval
    if (isAutoApprove) {
      try {
        const io = req.app && req.app.get && req.app.get('io');
        const allowEmit = process.env.NODE_ENV === 'production' || process.env.ENABLE_EVENT_EMITS === 'true' || process.env.NODE_ENV === 'development';
        if (io && allowEmit) {
          const populated = await Event.findById(ev._id).populate('createdBy', 'name');
          try { io.to('events').emit('new-approved-event', populated); } catch (ee) { try { io.emit('new-approved-event', populated); } catch(_) {} }
        }
      } catch (emitErr) {
        console.warn('Auto-approve emit failed', emitErr?.message || emitErr);
      }
    }

    // Notify admins about new pending submission (non-blocking)
    (async () => {
      try {
        if (!isAdminCreator && eventData.status === 'Pending') {
          const admins = await User.find({ roles: 'admin' }).select('email name');
          const emails = admins.map(a => a.email).filter(Boolean);
          if (emails.length) {
            const subject = `New event submitted: ${ev.title}`;
            const text = `A new event has been submitted for approval:\n\nTitle: ${ev.title}\nDate: ${ev.date ? new Date(ev.date).toLocaleString() : 'N/A'}\nSubmitted by: ${req.user?.email || 'unknown'}\n\nApprove it at: http://localhost:3000/admin/events-approval`;
            await sendEmail({ to: emails.join(','), subject, text });
            console.log('Notified admins of new event submission');
          }
        }
      } catch (notifyErr) {
        console.error('Failed to notify admins about new event:', notifyErr?.message || notifyErr);
      }
    })();

    // Notify students about newly created event (non-blocking)
    (async () => {
      try {
        // Find users with student role
        const students = await User.find({ roles: 'student' }).select('_id name');
        if (!students || !students.length) return;

        const io = req.app && req.app.get && req.app.get('io');
        const notifications = students.map(s => ({
          userId: s._id,
          type: 'event:new',
          title: `New event: ${ev.title}`,
          message: `${ev.title} — ${ev.venue || 'TBA'} on ${ev.date ? new Date(ev.date).toLocaleString() : 'TBA'}`,
          meta: { eventId: ev._id }
        }));

        // Bulk insert notifications
        const inserted = await Notification.insertMany(notifications);

        // Emit realtime notification to each student room (if io present)
        if (io) {
          for (const n of inserted) {
            try {
              io.to(`user:${String(n.userId)}`).emit('notification:new', n);
            } catch (e) { try { io.emit('notification:new', n); } catch (_) {} }
          }
        }
      } catch (e) {
        console.warn('Failed to notify students about new event', e?.message || e);
      }
    })();

    return res.status(201).json({ success: true, event: ev });
  } catch (err) {
    console.error('createEvent error:', err.message || err);
    return res.status(500).json({ success: false, message: 'Failed to create event', error: err.message });
  }
};

// Get all events (admins/organizers may want full list)
exports.getEvents = async (req, res) => {
  try {
    // If query param ?mine=true return events by current user
    const q = {};
    if (req.query.mine === 'true' && req.user) q.createdBy = req.user.id;
    const events = await Event.find(q).populate('createdBy', 'name email').sort({ date: 1 });
    return res.json(events);
  } catch (err) {
    console.error('getEvents error:', err.message || err);
    return res.status(500).json({ message: 'Failed to fetch events', error: err.message });
  }
};

// Get approved events (public list for students)
exports.getApprovedEvents = async (req, res) => {
  try {
    // sort by date descending (newest first)
    const events = await Event.find({ status: 'Approved' }).populate('createdBy', 'name').sort({ date: -1 });
    return res.json(events);
  } catch (err) {
    console.error('getApprovedEvents error:', err.message || err);
    return res.status(500).json({ message: 'Failed to fetch approved events', error: err.message });
  }
};

// Get upcoming approved events (date >= today), sorted by date ascending
exports.getUpcomingEvents = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0,0,0,0);
    // Return only Approved events whose eventDate OR date is >= today
    // Project only the fields requested by frontend: title, venue, poster (posterURL), time, createdBy, registrations, eventDate
    const docs = await Event.find({
      status: 'Approved',
      $or: [ { eventDate: { $gte: today } }, { date: { $gte: today } } ]
    })
      .select('title venue posterURL time createdBy registrations eventDate date')
      .populate('createdBy', 'name')
      .sort({ eventDate: 1, date: 1 });

    // Map posterURL -> poster for backwards compatibility with clients expecting `poster` key
    const events = docs.map(d => ({
      _id: d._id,
      title: d.title,
      venue: d.venue,
      poster: d.posterURL || null,
      posterURL: d.posterURL || null,
      time: d.time || null,
      createdBy: d.createdBy || null,
      registrations: d.registrations || [],
      eventDate: d.eventDate || d.date || null,
      date: d.date || null,
      status: 'Approved'
    }));

    // Ensure this endpoint returns fresh data for clients: disable caching for this response.
    // This prevents clients from receiving 304 Not Modified when they need updated event lists.
    try {
      res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
      // Remove ETag for this response to avoid conditional 304 responses from matching ETags
      if (typeof res.removeHeader === 'function') {
        try { res.removeHeader('ETag'); } catch (e) { /* ignore if not present */ }
      }
    } catch (hdrErr) {
      console.warn('Failed to set cache headers for upcoming events', hdrErr?.message || hdrErr);
    }

    return res.json(events);
  } catch (err) {
    console.error('getUpcomingEvents error:', err.message || err);
    return res.status(500).json({ message: 'Failed to fetch upcoming events', error: err.message });
  }
};

// Dev helper: return the latest N events (all statuses) for debugging
exports.debugListEvents = async (req, res) => {
  try {
    const limit = Math.min(200, parseInt(req.query.limit) || 50);
    const events = await Event.find({}).sort({ createdAt: -1 }).limit(limit);
    return res.json({ success: true, count: events.length, events });
  } catch (err) {
    console.error('debugListEvents error:', err.message || err);
    return res.status(500).json({ success: false, message: 'Failed to list events', error: err.message });
  }
};

// Bulk-approve events matching filter (admin only)
exports.bulkApproveEvents = async (req, res) => {
  try {
    // By default approve Pending events whose date or eventDate is >= today
    const today = new Date();
    today.setHours(0,0,0,0);

    // Optional filter from client: can pass an array of ids or let server pick pending upcoming
    const { ids } = req.body || {};
    let candidates;
    if (Array.isArray(ids) && ids.length) {
      candidates = await Event.find({ _id: { $in: ids }, status: 'Pending' });
    } else {
      candidates = await Event.find({ status: 'Pending', $or: [ { eventDate: { $gte: today } }, { date: { $gte: today } } ] });
    }

    if (!candidates || !candidates.length) return res.json({ success: true, approved: 0, events: [] });

    const approvedList = [];
    const io = req.app && req.app.get && req.app.get('io');
    for (const ev of candidates) {
      ev.status = 'Approved';
      ev.approvedBy = req.user?.id || null;
      ev.approvedAt = new Date();
      await ev.save();

      const populated = await Event.findById(ev._id).populate('createdBy', 'name');
      // emit to events room for each approved event
      try {
        if (io) {
          io.to('events').emit('new-approved-event', populated);
        }
      } catch (emitErr) {
        try { if (io) io.emit('new-approved-event', populated); } catch (e) { /* swallow */ }
      }

      approvedList.push({ id: ev._id, title: ev.title });
    }

    // Create an audit log entry recording who ran bulk-approve and which events were affected
    try {
      const audit = new AuditLog({
        action: 'bulk-approve',
        actor: req.user?.id || null,
        details: { approvedCount: approvedList.length, events: approvedList.map(a => a.id) }
      });
      await audit.save();
    } catch (auditErr) {
      console.warn('Failed to save audit log for bulkApproveEvents', auditErr?.message || auditErr);
    }

    return res.json({ success: true, approved: approvedList.length, events: approvedList });
  } catch (err) {
    console.error('bulkApproveEvents error:', err?.message || err);
    return res.status(500).json({ success: false, message: 'Failed to bulk approve events', error: err?.message || String(err) });
  }
};

// Get single event by id (public)
exports.getEventById = async (req, res) => {
  try {
    const id = req.params.id;
    const ev = await Event.findById(id).populate('createdBy', 'name email');
    if (!ev) return res.status(404).json({ message: 'Event not found' });
    return res.json(ev);
  } catch (err) {
    console.error('getEventById error:', err.message || err);
    return res.status(500).json({ message: 'Failed to fetch event', error: err.message });
  }
};

// Dev-only: create an approved event without auth (useful for local testing)
exports.devCreateEvent = async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') return res.status(403).json({ success: false, message: 'Not allowed in production' });
    const { title, description, date, time, venue, category } = req.body || {};
    const parsedDate = date ? new Date(date) : null;
    if (!parsedDate || isNaN(parsedDate.getTime())) return res.status(400).json({ success: false, message: 'Invalid or missing date' });

    const eventData = { title: title || 'Dev Event', description: description || '', date: parsedDate, eventDate: parsedDate, time: time || '', venue: venue || '', category: category || 'Other', status: 'Approved', approvedAt: new Date() };
    const ev = await Event.create(eventData);
    const populated = await Event.findById(ev._id).populate('createdBy', 'name');

    // emit to connected clients in dev (to 'events' room if available)
    try {
      const io = req.app && req.app.get && req.app.get('io');
      const allowEmit = process.env.NODE_ENV === 'production' || process.env.ENABLE_EVENT_EMITS === 'true';
      if (io && allowEmit) {
        try { io.to('events').emit('new-approved-event', populated); } catch (ee) { io.emit('new-approved-event', populated); }
      }
    } catch (e) { console.warn('devCreateEvent emit failed', e?.message || e); }

    return res.status(201).json({ success: true, event: populated });
  } catch (err) {
    console.error('devCreateEvent error:', err?.message || err);
    return res.status(500).json({ success: false, message: 'Failed to create dev event', error: err?.message || String(err) });
  }
};

// Approve event (admin)
exports.approveEvent = async (req, res) => {
  try {
    const id = req.params.id;
    const ev = await Event.findByIdAndUpdate(id, { status: 'Approved', approvedBy: req.user?.id || null, approvedAt: new Date() }, { new: true });
    if (!ev) return res.status(404).json({ message: 'Event not found' });
    // Notify event creator and registrants about approval (non-blocking)
    (async () => {
      try {
        // populate createdBy to get email
        const populated = await Event.findById(ev._id).populate('createdBy', 'email name');
        const creatorEmail = populated.createdBy?.email || populated.email || null;
        if (creatorEmail) {
          const subject = `Your event has been approved: ${populated.title}`;
          const text = `Hello ${populated.createdBy?.name || ''},\n\nYour event \"${populated.title}\" has been approved and is now visible to users.\n\nEvent Date: ${populated.date ? new Date(populated.date).toLocaleString() : 'N/A'}`;
          await sendEmail({ to: creatorEmail, subject, text });
        }

        // notify registrants if any
        if (populated.registrations && populated.registrations.length) {
          const emails = populated.registrations.map(r => r.email).filter(Boolean);
          if (emails.length) {
            const subject = `Event approved: ${populated.title}`;
            const text = `The event \"${populated.title}\" you registered for has been approved.\n\nDate: ${populated.date ? new Date(populated.date).toLocaleString() : 'N/A'}`;
            // send in one call comma-separated
            await sendEmail({ to: emails.join(','), subject, text });
          }
        }
      } catch (notifyErr) {
        console.error('approveEvent notify error:', notifyErr?.message || notifyErr);
      }
    })();

    // Emit realtime event for newly approved event
    try {
      const io = req.app && req.app.get && req.app.get('io');
      const allowEmit = process.env.NODE_ENV === 'production' || process.env.ENABLE_EVENT_EMITS === 'true';
      if (io && allowEmit) {
        const populated = await Event.findById(ev._id).populate('createdBy', 'name');
        try {
          io.to('events').emit('new-approved-event', populated);
        } catch (ee) {
          io.emit('new-approved-event', populated);
        }
      }
    } catch (emitErr) {
      console.warn('Failed to emit new-approved-event on approve:', emitErr?.message || emitErr);
    }

    return res.json({ success: true, event: ev });
  } catch (err) {
    console.error('approveEvent error:', err.message || err);
    return res.status(500).json({ message: 'Failed to approve event', error: err.message });
  }
};

// Reject event (admin)
exports.rejectEvent = async (req, res) => {
  try {
    const id = req.params.id;
    const ev = await Event.findByIdAndUpdate(id, { status: 'Rejected' }, { new: true });
    if (!ev) return res.status(404).json({ message: 'Event not found' });
    return res.json({ success: true, event: ev });
  } catch (err) {
    console.error('rejectEvent error:', err.message || err);
    return res.status(500).json({ message: 'Failed to reject event', error: err.message });
  }
};

// My events (createdBy current user)
exports.getMyEvents = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const events = await Event.find({ createdBy: req.user.id }).sort({ createdAt: -1 });
    return res.json(events);
  } catch (err) {
    console.error('getMyEvents error:', err.message || err);
    return res.status(500).json({ message: 'Failed to fetch my events', error: err.message });
  }
};

// Delete an event by id
exports.deleteEvent = async (req, res) => {
  try {
    const { id } = req.params || {};
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const ev = await Event.findById(id);
    if (!ev) return res.status(404).json({ message: 'Event not found' });

    // Only organizer/creator or admin can delete
    const isOwner = String(ev.createdBy) === String(req.user.id);
    const isAdmin = (req.user.roles || []).includes('admin');
    if (!isOwner && !isAdmin) return res.status(403).json({ message: 'Forbidden' });

    await Event.findByIdAndDelete(id);
    return res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete event', error: err.message });
  }
};

// Update basic event fields (organizer or admin)
exports.updateEvent = async (req, res) => {
  try {
    const { id } = req.params || {};
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const ev = await Event.findById(id);
    if (!ev) return res.status(404).json({ message: 'Event not found' });

    const isOwner = String(ev.createdBy) === String(req.user.id);
    const isAdmin = (req.user.roles || []).includes('admin');
    if (!isOwner && !isAdmin) return res.status(403).json({ message: 'Forbidden' });

    const allowed = ['title','description','date','time','venue','category','maxParticipants'];
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) ev[k] = req.body[k];
    });

    ev.updatedAt = new Date();
    await ev.save();
    return res.json({ success: true, event: ev });
  } catch (err) {
    console.error('updateEvent error:', err.message || err);
    return res.status(500).json({ success: false, message: 'Failed to update event', error: err.message });
  }
};

// Register current user for an event
exports.registerForEvent = async (req, res) => {
  try {
    const { id } = req.params || {};
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const ev = await Event.findById(id);
    if (!ev) return res.status(404).json({ message: 'Event not found' });

    // Prevent duplicate registration
    const already = ev.registrations && ev.registrations.find(r => String(r.studentId) === String(req.user.id));
    if (already) return res.status(400).json({ message: 'Already registered' });

    // Check maxParticipants if set
    if (ev.maxParticipants && ev.registrations && ev.registrations.length >= ev.maxParticipants) {
      return res.status(400).json({ message: 'Event is full' });
    }

    const registration = {
      studentId: req.user.id,
      name: req.user.name || req.user.email || 'Student',
      email: req.user.email || ''
    };
    ev.registrations = ev.registrations || [];
    ev.registrations.push(registration);
    await ev.save();

    return res.json({ success: true, message: 'Registered', registration });
  } catch (err) {
    console.error('registerForEvent error:', err.message || err);
    return res.status(500).json({ success: false, message: 'Failed to register', error: err.message });
  }
};

// Get registrations for an event (admin/organizer)
exports.getRegistrations = async (req, res) => {
  try {
    const { id } = req.params || {};
    const ev = await Event.findById(id).populate('registrations.studentId', 'name email');
    if (!ev) return res.status(404).json({ message: 'Event not found' });
    return res.json({ success: true, registrations: ev.registrations || [] });
  } catch (err) {
    console.error('getRegistrations error:', err.message || err);
    return res.status(500).json({ success: false, message: 'Failed to fetch registrations', error: err.message });
  }
};

// Emit a registration count update for an event (organizers/admins)
exports.emitRegistrationUpdate = async (req, res) => {
  try {
    const { id } = req.params || {};
    const ev = await Event.findById(id).select('registrations');
    if (!ev) return res.status(404).json({ message: 'Event not found' });
    const count = (ev.registrations || []).length;
    try {
      const io = req.app && req.app.get && req.app.get('io');
      if (io) {
        io.to(`event:${id}`).emit('registration:update', { eventId: id, count });
      }
    } catch (e) {
      console.warn('emitRegistrationUpdate emit failed', e?.message || e);
    }
    return res.json({ success: true, eventId: id, count });
  } catch (err) {
    console.error('emitRegistrationUpdate error:', err?.message || err);
    return res.status(500).json({ success: false, message: 'Failed to emit registration update', error: err?.message || String(err) });
  }
};

// Post a chat message for an event room and emit to participants
exports.postChatMessage = async (req, res) => {
  try {
    const { id } = req.params || {};
    const { message } = req.body || {};
    if (!message || !message.trim()) return res.status(400).json({ message: 'Message required' });
    // Prepare payload
    const payload = {
      eventId: id,
      message: message.trim(),
      sender: req.user ? { id: req.user.id, name: req.user.name || req.user.email } : { id: null, name: 'Anonymous' },
      createdAt: new Date()
    };

    // Emit to the event room
    try {
      const io = req.app && req.app.get && req.app.get('io');
      if (io) {
        io.to(`event:${id}`).emit('chat:message', payload);
      }
    } catch (e) {
      console.warn('postChatMessage emit failed', e?.message || e);
    }

    return res.json({ success: true, message: 'Message sent', payload });
  } catch (err) {
    console.error('postChatMessage error:', err?.message || err);
    return res.status(500).json({ success: false, message: 'Failed to post chat message', error: err?.message || String(err) });
  }
};

// QR scan endpoint: mark attendance and emit event for live update
exports.postQrScan = async (req, res) => {
  try {
    const { id } = req.params || {};
    const { studentId, name, email } = req.body || {};
    if (!studentId) return res.status(400).json({ message: 'studentId required' });

    const ev = await Event.findById(id);
    if (!ev) return res.status(404).json({ message: 'Event not found' });

    ev.attendance = ev.attendance || [];
    // Prevent dupes
    const already = ev.attendance.find(a => String(a.studentId) === String(studentId));
    if (!already) {
      ev.attendance.push({ studentId, name: name || '', email: email || '', scannedAt: new Date() });
      await ev.save();
    }

    const attendanceCount = (ev.attendance || []).length;

    try {
      const io = req.app && req.app.get && req.app.get('io');
      if (io) {
        io.to(`event:${id}`).emit('qr-scan', { eventId: id, studentId, name, email, attendanceCount });
      }
    } catch (e) {
      console.warn('postQrScan emit failed', e?.message || e);
    }

    return res.json({ success: true, eventId: id, attendanceCount });
  } catch (err) {
    console.error('postQrScan error:', err?.message || err);
    return res.status(500).json({ success: false, message: 'Failed to process QR scan', error: err?.message || String(err) });
  }
};

// Send notification related to events
exports.notify = async (req, res) => {
  try {
    // TODO: implement notification sending
    return res.json({ success: true, message: 'Notification sent (stub)' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to send notification', error: err.message });
  }
};

// Community queries handlers
exports.getQueries = async (req, res) => {
  try {
    return res.json({ success: true, queries: [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch queries', error: err.message });
  }
};

exports.replyQuery = async (req, res) => {
  try {
    // TODO: store reply
    return res.json({ success: true, message: 'Reply submitted (stub)' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to reply', error: err.message });
  }
};
