const db = require('../db/database');
const { transcribeAudio } = require('../services/transcription');
const { summarizeMeeting } = require('../services/summarizer');
const { createMeetingDoc } = require('../services/docs');
const { sendMeetingNotes } = require('../services/gmail');
const { getEventAttendees } = require('../services/calendar');

async function processMeeting(meetingId, audioUrl, tokens) {
  const meeting = db.prepare('SELECT * FROM meetings WHERE id = ?').get(meetingId);

  try {
    // 1. Update status
    db.prepare("UPDATE meetings SET status='transcribing' WHERE id=?").run(meetingId);

    // 2. Transcribe with speaker diarization
    console.log('[1/5] Transcribing audio...');
    const transcription = await transcribeAudio(audioUrl);
    const formattedTranscript = transcription.diarized
      .map(u => `${u.speaker}: ${u.text}`)
      .join('\n');

    db.prepare("UPDATE meetings SET transcript=?, status='summarizing' WHERE id=?")
      .run(formattedTranscript, meetingId);

    // 3. Fetch attendees from Calendar
    console.log('[2/5] Fetching attendees...');
    const attendees = meeting.calendar_event_id
      ? await getEventAttendees(tokens, meeting.calendar_event_id)
      : JSON.parse(meeting.attendees || '[]');

    // 4. Summarize with Gemini
    console.log('[3/5] Summarizing with Gemini...');
    const summary = await summarizeMeeting(formattedTranscript, meeting.title, attendees);

    db.prepare("UPDATE meetings SET summary=?, status='creating_doc' WHERE id=?")
      .run(JSON.stringify(summary), meetingId);

    // 5. Save action items to DB (for follow-up tracker)
    const insertItem = db.prepare(
      'INSERT INTO action_items (meeting_id, description, owner, deadline) VALUES (?,?,?,?)'
    );
    summary.action_items.forEach(item => {
      insertItem.run(meetingId, item.task, item.owner, item.deadline);
    });

    // 6. Create Google Doc
    console.log('[4/5] Creating Google Doc...');
    const docUrl = await createMeetingDoc(tokens, {
      title: meeting.title,
      start_time: meeting.start_time,
      attendees: attendees.join(', '),
      summary,
    });

    db.prepare("UPDATE meetings SET doc_url=?, status='sending' WHERE id=?")
      .run(docUrl, meetingId);

    // 7. Email all attendees
    console.log('[5/5] Sending emails...');
    await sendMeetingNotes(tokens, {
      to: attendees,
      meetingTitle: meeting.title,
      summary,
      docUrl,
      actionItems: summary.action_items,
    });

    db.prepare("UPDATE meetings SET status='done' WHERE id=?").run(meetingId);
    console.log(`[DONE] Meeting ${meetingId} fully processed.`);

  } catch (err) {
    console.error('[ERROR]', err.message);
    db.prepare("UPDATE meetings SET status='error' WHERE id=?").run(meetingId);
    throw err;
  }
}

module.exports = { processMeeting };