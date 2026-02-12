"use client";

import { useState } from "react";
import { Slide } from "@/types/slide";

/** All 30 Gemini TTS preset voices with gender (F = female, M = male) */
const VOICES: { name: string; gender: "F" | "M" }[] = [
  // Female voices
  { name: "Zephyr", gender: "F" },
  { name: "Kore", gender: "F" },
  { name: "Leda", gender: "F" },
  { name: "Aoede", gender: "F" },
  { name: "Callirrhoe", gender: "F" },
  { name: "Autonoe", gender: "F" },
  { name: "Despina", gender: "F" },
  { name: "Erinome", gender: "F" },
  { name: "Laomedeia", gender: "F" },
  { name: "Achernar", gender: "F" },
  { name: "Gacrux", gender: "F" },
  { name: "Pulcherrima", gender: "F" },
  { name: "Vindemiatrix", gender: "F" },
  { name: "Sulafat", gender: "F" },
  // Male voices
  { name: "Puck", gender: "M" },
  { name: "Charon", gender: "M" },
  { name: "Fenrir", gender: "M" },
  { name: "Orus", gender: "M" },
  { name: "Enceladus", gender: "M" },
  { name: "Iapetus", gender: "M" },
  { name: "Umbriel", gender: "M" },
  { name: "Algieba", gender: "M" },
  { name: "Algenib", gender: "M" },
  { name: "Rasalgethi", gender: "M" },
  { name: "Alnilam", gender: "M" },
  { name: "Schedar", gender: "M" },
  { name: "Achird", gender: "M" },
  { name: "Zubenelgenubi", gender: "M" },
  { name: "Sadachbia", gender: "M" },
  { name: "Sadaltager", gender: "M" },
];

interface AudioGeneratorProps {
  slides: Slide[];
}

export default function AudioGenerator({ slides }: AudioGeneratorProps) {
  const [voice, setVoice] = useState(VOICES[0].name);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    setError("");
    setDone(false);
    try {
      const res = await fetch("/api/generate-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slides, voice }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Generation failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "slides-audio.zip";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      // Delay revoke to ensure download starts
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {done && !error && (
        <p className="text-sm text-green-600">ZIP downloaded successfully!</p>
      )}

      {/* Voice selector */}
      <div className="flex items-center gap-3">
        <label htmlFor="voice-select" className="text-sm font-medium text-gray-700">
          Voice
        </label>
        <select
          id="voice-select"
          value={voice}
          onChange={(e) => setVoice(e.target.value)}
          disabled={generating}
          className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
        >
          {VOICES.map((v) => (
            <option key={v.name} value={v.name}>
              {v.name} ({v.gender === "F" ? "Female" : "Male"})
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={handleGenerate}
        disabled={generating || slides.length === 0}
        className="w-full rounded-lg bg-green-600 px-6 py-3 font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {generating
          ? `Generating audio for ${slides.length} slides...`
          : `Generate Audio (${slides.length} slides)`}
      </button>
    </div>
  );
}
