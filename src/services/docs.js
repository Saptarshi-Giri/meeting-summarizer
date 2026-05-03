const { google, oauth2Client } = require('../config/google');

async function createMeetingDoc(tokens, meetingData) {
  oauth2Client.setCredentials(tokens);
  const docs = google.docs({ version: 'v1', auth: oauth2Client });
  const drive = google.drive({ version: 'v3', auth: oauth2Client });

  // Create blank doc
  const doc = await docs.documents.create({
    requestBody: { title: `Meeting Notes — ${meetingData.title}` },
  });

  const docId = doc.data.documentId;

  // Build content with batchUpdate
  const content = buildDocContent(meetingData);
  await docs.documents.batchUpdate({
    documentId: docId,
    requestBody: { requests: content },
  });

  // Get shareable link
  await drive.permissions.create({
    fileId: docId,
    requestBody: { role: 'reader', type: 'anyone' },
  });

  return `https://docs.google.com/document/d/${docId}`;
}

function buildDocContent(data) {
  const lines = [
    `Meeting Notes: ${data.title}\n`,
    `Date: ${new Date(data.start_time).toLocaleString()}\n`,
    `Attendees: ${data.attendees}\n\n`,
    `SUMMARY\n`,
    `${data.summary.summary}\n\n`,
    `DECISIONS\n`,
    ...data.summary.decisions.map(d => `• ${d.decision}\n`),
    `\nACTION ITEMS\n`,
    ...data.summary.action_items.map(a =>
      `• [${a.priority.toUpperCase()}] ${a.task} — Owner: ${a.owner}${a.deadline ? ` — Due: ${a.deadline}` : ''}\n`
    ),
    `\nKEY TOPICS\n`,
    `${data.summary.key_topics.join(', ')}\n`,
  ];

  // Convert to Google Docs insertText requests
  let index = 1;
  return lines.map(text => {
    const req = { insertText: { location: { index }, text } };
    index += text.length;
    return req;
  });
}

module.exports = { createMeetingDoc };