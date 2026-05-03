const { google, oauth2Client } = require('../config/google');

async function getUpcomingMeetings(tokens) {
  oauth2Client.setCredentials(tokens);
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin: new Date().toISOString(),
    maxResults: 10,
    singleEvents: true,
    orderBy: 'startTime',
    q: 'meet',  // Filter for Google Meet events
  });

  return res.data.items.filter(e => e.hangoutLink); // Only Meet events
}

async function getRecentlyEndedMeetings(tokens) {
  oauth2Client.setCredentials(tokens);
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  const now = new Date();
  const oneHourAgo = new Date(now - 60 * 60 * 1000);

  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin: oneHourAgo.toISOString(),
    timeMax: now.toISOString(),
    singleEvents: true,
    orderBy: 'startTime',
  });

  return res.data.items.filter(e => e.hangoutLink);
}

async function getEventAttendees(tokens, eventId) {
  oauth2Client.setCredentials(tokens);
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  const res = await calendar.events.get({ calendarId: 'primary', eventId });
  return res.data.attendees?.map(a => a.email) || [];
}

module.exports = { getUpcomingMeetings, getRecentlyEndedMeetings, getEventAttendees };