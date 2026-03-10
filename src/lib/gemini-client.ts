import { GoogleGenerativeAI } from "@google/generative-ai";
import { Slide } from "@/types/slide";
import { splitTextIntoChunks } from "@/lib/text-chunker";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const SYSTEM_PROMPT = `You are an English teaching assistant. Split the given English text into logical slides for a learning video.

Rules:
- Each slide should contain approximately 15 words (max 20 words) that form a logical unit
- Estimate duration in seconds (roughly 1 second per 2-3 words)
- Return ONLY valid JSON array, no markdown

Output format:
[{"slideNumber": 1, "text": "...", "duration": 5}, ...]`;

/**
 * Parse (MM:SS) timestamps from text and split into timed segments.
 * Returns null if no timestamps found.
 */
function parseTimestampSegments(text: string): Slide[] | null {
  const pattern = /\((\d{1,2}):(\d{2})\)/g;
  const matches = [...text.matchAll(pattern)];
  if (matches.length === 0) return null;

  const segments: { text: string; startSec: number }[] = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const startSec = parseInt(m[1]) * 60 + parseInt(m[2]);
    const textStart = m.index! + m[0].length;
    const textEnd =
      i + 1 < matches.length ? matches[i + 1].index! : text.length;
    const segText = text.slice(textStart, textEnd).trim();
    if (segText) segments.push({ text: segText, startSec });
  }

  if (segments.length === 0) return null;

  return segments.map((seg, i) => {
    // Duration = gap to next timestamp, or estimate from word count for last segment
    const nextStart =
      i + 1 < segments.length
        ? segments[i + 1].startSec
        : seg.startSec + Math.ceil(seg.text.split(/\s+/).length / 2.5);
    return {
      slideNumber: i + 1,
      text: seg.text,
      duration: Math.max(1, nextStart - seg.startSec),
    };
  });
}

export async function splitTextToSlides(text: string): Promise<Slide[]> {
  // If input has (MM:SS) timestamps, use them directly as slide boundaries
  const timestamped = parseTimestampSegments(text);
  if (timestamped) return timestamped;

  // Fallback: let Gemini split the text
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const result = await model.generateContent([SYSTEM_PROMPT, text]);
  const response = result.response.text();
  // Strip markdown code fences if present
  const clean = response
    .replace(/```json?\n?/g, "")
    .replace(/```/g, "")
    .trim();
  const parsed = JSON.parse(clean);

  // Handle wrapped format: { "slides": [...] }
  const arr = Array.isArray(parsed) ? parsed : parsed?.slides;
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error("Gemini returned invalid slide format");
  }

  // Validate each slide at runtime
  return arr.map((item: unknown, i: number) => {
    const s = item as Record<string, unknown>;
    const slideText = typeof s.text === "string" ? s.text.trim() : "";
    if (!slideText) throw new Error(`Slide ${i + 1} has empty text`);
    return {
      slideNumber: i + 1,
      text: slideText,
      duration: Math.max(1, Math.round(Number(s.duration) || 3)),
    };
  });
}

/**
 * Handle long text by chunking, processing each chunk via Gemini,
 * and merging slides with sequential numbering.
 * Short text and timestamped text bypass chunking.
 */
export async function splitLongTextToSlides(text: string): Promise<Slide[]> {
  // Timestamps are parsed locally — no chunking needed
  const timestamped = parseTimestampSegments(text);
  if (timestamped) return timestamped;

  const chunks = splitTextIntoChunks(text);
  if (chunks.length <= 1) return splitTextToSlides(text);

  // Process chunks sequentially to avoid rate limiting
  const allSlides: Slide[] = [];
  for (const chunk of chunks) {
    const slides = await splitTextToSlides(chunk);
    allSlides.push(...slides);
  }

  // Renumber slides sequentially across all chunks
  return allSlides.map((slide, i) => ({
    ...slide,
    slideNumber: i + 1,
  }));
}
