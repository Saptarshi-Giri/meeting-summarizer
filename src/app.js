require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cron = require('node-cron');

const authRoutes = require('./routes/auth');
const meetingRoutes = require('./routes/meetings');
const { getRecentlyEndedMeetings } = require('./services/calendar');

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/meetings', meetingRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Cron: every 15 minutes, check for meetings that just ended
// In production, replace with Google Calendar push notifications (webhook)
cron.schedule('*/15 * * * *', async () => {
  console.log('[CRON] Checking for ended meetings...');
  // Fetch users and check their calendars
  // For now, this is the polling fallback
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on http://localhost:${process.env.PORT}`);
});