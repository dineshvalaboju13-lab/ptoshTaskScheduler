const express = require('express');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

const app = express();

// Enable CORS for all routes
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'x-api-key'],
  credentials: true
}));

app.use(bodyParser.json());

const storage = require('./storage');

// initialize storage (connect to mongo if configured)
storage.init().catch(() => {});

app.post('/appointments', async (req, res) => {
  const rule = req.body;
  const id = uuidv4();
  rule.id = id;
  const saved = await storage.createAppointment(rule);
  res.status(201).json(saved);
});

app.get('/appointments', async (req, res) => {
  const list = await storage.listAppointments();
  res.json(list);
});

// admin: export raw appointments
const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

function requireAdminKey(req, res, next) {
  if (!ADMIN_API_KEY) return next();
  const key = req.header('x-api-key') || req.query.api_key;
  if (key === ADMIN_API_KEY) return next();
  return res.status(401).json({ error: 'unauthorized' });
}

app.get('/appointments/export', requireAdminKey, async (req, res) => {
  const list = await storage.listAppointments();
  res.setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(list));
});

// admin: clear all appointments (dangerous)
app.delete('/appointments', requireAdminKey, async (req, res) => {
  const list = await storage.listAppointments();
  for (const a of list) {
    if (a && a.id) await storage.deleteAppointment(a.id);
  }
  res.status(204).end();
});

// timezone-aware slot generation using Luxon
const { DateTime } = require('luxon');

function generateSlots(rule, maxSlots = 500) {
  const slots = [];
  const tz = rule.timezone || DateTime.local().zoneName;
  const [startH, startM] = rule.startTime.split(':').map(Number);
  const [endH, endM] = rule.endTime.split(':').map(Number);
  const startParts = rule.startDate.split('-').map(Number);
  if (startParts.length < 3) return slots;
  let cursor = DateTime.fromObject({ year: startParts[0], month: startParts[1], day: startParts[2], hour: startH, minute: startM }, { zone: tz });
  const maxOccurrences = rule.endCondition === 'AFTER_OCCURRENCES' ? (rule.occurrences || 0) : Infinity;
  const untilDate = rule.endCondition === 'ON_DATE' && rule.endDate ? DateTime.fromISO(rule.endDate, { zone: tz }).endOf('day') : null;
  let produced = 0;

  const pushSlot = (dt) => {
    const s = dt.set({ hour: startH, minute: startM }).toUTC().toISO();
    const e = dt.set({ hour: endH, minute: endM }).toUTC().toISO();
    slots.push({ start: s, end: e });
    produced++;
  };

  const safePushCheck = (d) => {
    if (produced >= maxSlots) return false;
    if (untilDate && d > untilDate) return false;
    if (produced >= maxOccurrences) return false;
    return true;
  };

  const freq = rule.frequency;
  const interval = Math.max(1, rule.interval || 1);
  const weekdaySet = new Set((rule.weekdays || []).map((d) => d % 7));

  if (freq === 'DAILY') {
    while (safePushCheck(cursor)) {
      pushSlot(cursor);
      cursor = cursor.plus({ days: interval });
    }
  } else if (freq === 'WEEKLY') {
    let weekCursor = cursor;
    while (safePushCheck(weekCursor)) {
      for (let d = 0; d < 7 && safePushCheck(weekCursor); d++) {
        const mapped = (weekCursor.weekday % 7);
        if (weekdaySet.size === 0 || weekdaySet.has(mapped)) {
          const occ = weekCursor.set({ hour: startH, minute: startM });
          if (untilDate && occ > untilDate) return slots;
          pushSlot(occ);
        }
        weekCursor = weekCursor.plus({ days: 1 });
      }
      weekCursor = weekCursor.plus({ days: (interval - 1) * 7 });
    }
  } else if (freq === 'MONTHLY') {
    let monthCursor = cursor;
    while (safePushCheck(monthCursor)) {
      if (rule.monthDay && rule.monthDay > 0) {
        let candidate = monthCursor.set({ day: 1 }).set({ day: Math.min(rule.monthDay, 31) });
        if (candidate.month !== monthCursor.month) candidate = candidate.endOf('month');
        candidate = candidate.set({ hour: startH, minute: startM });
        if (candidate >= cursor && safePushCheck(candidate)) pushSlot(candidate);
      } else if (rule.monthNth) {
        const { week, weekday } = rule.monthNth;
        const firstOfMonth = monthCursor.set({ day: 1 });
        const firstWeekday = (firstOfMonth.weekday % 7);
        const offset = (weekday - firstWeekday + 7) % 7;
        const date = 1 + offset + (week - 1) * 7;
        let candidate = monthCursor.set({ day: date });
        if (candidate.month === monthCursor.month) {
          candidate = candidate.set({ hour: startH, minute: startM });
          if (candidate >= cursor && safePushCheck(candidate)) pushSlot(candidate);
        }
      }
      monthCursor = monthCursor.plus({ months: interval });
    }
  }

  return slots;
}

app.get('/appointments/:id/slots', async (req, res) => {
  const id = req.params.id;
  const rule = await storage.getAppointment(id);
  if (!rule) return res.status(404).json({ error: 'not found' });
  const slots = generateSlots(rule, 1000);
  res.json(slots);
});

app.delete('/appointments/:id', async (req, res) => {
  const id = req.params.id;
  const ok = await storage.deleteAppointment(id);
  if (!ok) return res.status(404).json({ error: 'not found' });
  res.status(204).end();
});

// expose generateSlots and app for tests without starting the server
module.exports = { generateSlots, app };

if (require.main === module) {
  const port = process.env.PORT || 3333;
  app.listen(port, () => console.log('Backend listening on', port));
}

