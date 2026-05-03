const express = require('express');
const router = express.Router();
const { oauth2Client, SCOPES, google } = require('../config/google');
const db = require('../db/database');

router.get('/login', (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });
  res.redirect(url);
});

router.get('/callback', async (req, res) => {
  const { code } = req.query;
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
  const { data } = await oauth2.userinfo.get();

  db.prepare(`
    INSERT INTO users (email, access_token, refresh_token)
    VALUES (?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET access_token=excluded.access_token, refresh_token=excluded.refresh_token
  `).run(data.email, tokens.access_token, tokens.refresh_token);

  // Store in session (simplified — use express-session in prod)
  res.json({ message: 'Auth success', email: data.email, tokens });
});

module.exports = router;