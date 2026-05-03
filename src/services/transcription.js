const { AssemblyAI } = require('assemblyai');

const client = new AssemblyAI({ apiKey: process.env.ASSEMBLYAI_API_KEY });

async function transcribeAudio(audioUrl) {
  const transcript = await client.transcripts.transcribe({
    audio: audioUrl,
    speaker_labels: true,      // Speaker diarization — key feature
    speakers_expected: 4,      // Estimate, AssemblyAI auto-adjusts
    punctuate: true,
    format_text: true,
  });

  if (transcript.status === 'error') {
    throw new Error(`Transcription failed: ${transcript.error}`);
  }

  // Format with speaker labels
  const formatted = transcript.utterances.map(u => ({
    speaker: `Speaker ${u.speaker}`,
    text: u.text,
    start: u.start,
    end: u.end,
  }));

  return {
    raw: transcript.text,
    diarized: formatted,
    speakers: [...new Set(formatted.map(u => u.speaker))],
  };
}

module.exports = { transcribeAudio };