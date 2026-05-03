const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

async function summarizeMeeting(transcript, meetingTitle, attendees) {
  const prompt = `
You are a professional meeting notes assistant. Analyze this meeting transcript and return ONLY valid JSON.

Meeting: "${meetingTitle}"
Attendees: ${attendees.join(', ')}

Transcript:
${transcript}

Return this exact JSON structure:
{
  "summary": "2-3 sentence executive summary",
  "decisions": [
    { "decision": "what was decided", "context": "brief context" }
  ],
  "action_items": [
    { "task": "what needs to be done", "owner": "person responsible (from attendees list)", "deadline": "deadline if mentioned or null", "priority": "high|medium|low" }
  ],
  "key_topics": ["topic1", "topic2"],
  "sentiment": "positive|neutral|mixed|tense",
  "follow_up_needed": true
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  // Strip markdown fences if present
  const clean = text.replace(/```json|```/g, '').trim();
  return JSON.parse(clean);
}

module.exports = { summarizeMeeting };