import { NextRequest, NextResponse } from "next/server";
import { synthesizeSpeech } from "@/lib/tts-client";
import { createQueue } from "@/lib/queue";
import JSZip from "jszip";

const MAX_SLIDES = 100;
const MAX_TEXT_PER_SLIDE = 5000;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawSlides = body?.slides;
    const voiceName = typeof body?.voice === "string" ? body.voice : "Kore";

    if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
      return NextResponse.json({ error: "No slides provided" }, { status: 400 });
    }
    if (rawSlides.length > MAX_SLIDES) {
      return NextResponse.json({ error: `Too many slides (max ${MAX_SLIDES})` }, { status: 400 });
    }

    // Validate and sanitize each slide
    const slides = rawSlides.map((s: unknown, i: number) => {
      const obj = s as Record<string, unknown>;
      const text = typeof obj?.text === "string" ? obj.text.trim() : "";
      if (!text) throw new Error(`Slide ${i + 1} has empty text`);
      if (text.length > MAX_TEXT_PER_SLIDE) {
        throw new Error(`Slide ${i + 1} exceeds ${MAX_TEXT_PER_SLIDE} character limit`);
      }
      return { slideNumber: i + 1, text, duration: Math.max(1, Math.round(Number(obj.duration) || 3)) };
    });

    const zip = new JSZip();
    const queue = createQueue(3);

    // Add slides.json to ZIP
    zip.file("slides.json", JSON.stringify(slides, null, 2));

    // Queue TTS for each slide, use array index for safe filenames
    const errors: string[] = [];
    const tasks = slides.map((slide, i) =>
      queue.add(async () => {
        try {
          const wav = await synthesizeSpeech(slide.text, voiceName);
          const filename = `slide-${String(i + 1).padStart(3, "0")}.wav`;
          zip.file(filename, wav);
        } catch (e) {
          errors.push(`Slide ${i + 1}: ${(e as Error).message}`);
        }
      })
    );

    await Promise.all(tasks);

    if (errors.length === slides.length) {
      return NextResponse.json(
        { error: "All slides failed to generate audio", details: errors },
        { status: 500 }
      );
    }

    // Include partial failure info in ZIP if some slides failed
    if (errors.length > 0) {
      zip.file("errors.txt", errors.join("\n"));
    }

    const zipBuffer = await zip.generateAsync({ type: "arraybuffer" });
    return new NextResponse(zipBuffer, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": "attachment; filename=slides-audio.zip",
      },
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
