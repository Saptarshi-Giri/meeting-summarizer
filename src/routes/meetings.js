const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { processMeeting } = require('../jobs/meetingProcessor');
const { getUpcomingMeetings } = require('../services/calendar');

// GET /meetings — list all processed meetings
router.get('/', (req, res) => {
  const meetings = db.prepare('SELECT * FROM meetings ORDER BY created_at DESC').all();
  res.json(meetings);
});

// GET /meetings/:id/action-items
router.get('/:id/action-items', (req, res) => {
  const items = db.prepare('SELECT * FROM action_items WHERE meeting_id = ?').all(req.params.id);
  res.json(items);
});

// POST /meetings/process — manually trigger processing
router.post('/process', async (req, res) => {
  const { audioUrl, title, tokens } = req.body;

  if (!audioUrl || !tokens) {
    return res.status(400).json({ error: 'audioUrl and tokens required' });
  }

  const result = db.prepare(
    "INSERT INTO meetings (title, status) VALUES (?, 'queued')"
  ).run(title || 'Untitled Meeting');

  res.json({ meetingId: result.lastInsertRowid, status: 'queued' });

  // Run pipeline async (don't await — respond immediately)
  processMeeting(result.lastInsertRowid, audioUrl, tokens).catch(console.error);
});

// GET /meetings/upcoming — fetch from Google Calendar
router.get('/upcoming', async (req, res) => {
  const { tokens } = req.query;
  const meetings = await getUpcomingMeetings(JSON.parse(tokens));
  res.json(meetings);
});

// PATCH /meetings/action-items/:id/resolve
router.patch('/action-items/:id/resolve', (req, res) => {
  db.prepare('UPDATE action_items SET resolved = 1 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;