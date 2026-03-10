/**
 * Gemini TTS client — converts text to WAV audio using Gemini 2.5 Flash TTS.
 * Output: 24kHz, 16-bit, mono WAV.
 */

const GEMINI_TTS_MODEL = "gemini-2.5-flash-preview-tts";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

/** Build a 44-byte WAV header for raw PCM data (24kHz, 16-bit, mono) */
function createWavHeader(pcmByteLength: number): Buffer {
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmByteLength, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM sub-chunk size
  header.writeUInt16LE(1, 20); // Audio format: PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmByteLength, 40);
  return header;
}

/**
 * Generate speech audio from text using Gemini TTS.
 * @param text - The text to speak
 * @param voiceName - One of the 30 Gemini preset voices (default: "Kore")
 * @returns WAV audio buffer
 */
export async function synthesizeSpeech(
  text: string,
  voiceName = "Kore"
): Promise<Buffer> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

  const url = `${GEMINI_API_BASE}/${GEMINI_TTS_MODEL}:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Gemini TTS error (${res.status}): ${body.slice(0, 200)}`);
  }

  const json = await res.json();
  const audioBase64 =
    json?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!audioBase64) {
    throw new Error("No audio data in Gemini TTS response");
  }

  // Convert base64 PCM → WAV
  const pcm = Buffer.from(audioBase64, "base64");
  const wavHeader = createWavHeader(pcm.length);
  return Buffer.concat([wavHeader, pcm]);
}
