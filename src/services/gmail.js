const { google, oauth2Client } = require('../config/google');

async function sendMeetingNotes(tokens, { to, meetingTitle, summary, docUrl, actionItems }) {
  oauth2Client.setCredentials(tokens);
  const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

  const actionRows = actionItems.map(a =>
    `<tr><td>${a.task}</td><td>${a.owner}</td><td>${a.deadline || 'TBD'}</td><td>${a.priority}</td></tr>`
  ).join('');

  const html = `
<h2>Meeting Notes: ${meetingTitle}</h2>
<p>${summary.summary}</p>

<h3>Decisions Made</h3>
<ul>${summary.decisions.map(d => `<li>${d.decision}</li>`).join('')}</ul>

<h3>Action Items</h3>
<table border="1" cellpadding="6" style="border-collapse:collapse">
  <tr><th>Task</th><th>Owner</th><th>Deadline</th><th>Priority</th></tr>
  ${actionRows}
</table>

<p><a href="${docUrl}">View full meeting notes in Google Docs</a></p>
  `;

  const message = [
    `To: ${to.join(', ')}`,
    `Subject: Meeting Notes — ${meetingTitle}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/html; charset=utf-8`,
    ``,
    html,
  ].join('\n');

  const encoded = Buffer.from(message).toString('base64url');

  await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw: encoded },
  });
}

module.exports = { sendMeetingNotes };