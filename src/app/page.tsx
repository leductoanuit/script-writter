"use client";

import { useState } from "react";
import { Slide } from "@/types/slide";
import TextInput from "@/components/text-input";
import SlideList from "@/components/slide-list";
import AudioGenerator from "@/components/audio-generator";
import { exportSlidesToPptx } from "@/lib/pptx-exporter";

export default function Home() {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const handleSplit = (newSlides: Slide[]) => {
    setSlides(newSlides);
  };

  const handleExport = async () => {
    setExporting(true);
    setExportError("");
    try {
      await exportSlidesToPptx(slides);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const handleStartOver = () => {
    if (slides.length > 0 && !confirm("Discard current slides and start over?")) {
      return;
    }
    setSlides([]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            English Video Builder
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Paste English text &rarr; split into slides &rarr; generate TTS audio &rarr; download ZIP
          </p>
        </header>

        {slides.length === 0 ? (
          <TextInput onSplit={handleSplit} />
        ) : (
          <div className="space-y-6">
            <SlideList slides={slides} onUpdate={setSlides} />
            <AudioGenerator slides={slides} />

            {exportError && (
              <p className="text-sm text-red-600">{exportError}</p>
            )}
            <button
              onClick={handleExport}
              disabled={exporting}
              className="w-full rounded-lg border border-blue-600 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting ? "Exporting PPTX..." : "Export PPTX (for Canva)"}
            </button>

            <button
              onClick={handleStartOver}
              className="w-full rounded-lg border border-gray-300 py-2 text-sm text-gray-600 transition hover:bg-gray-100"
            >
              Start Over
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
