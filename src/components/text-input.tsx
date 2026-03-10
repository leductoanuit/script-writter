"use client";

import { useState } from "react";
import { splitTextAction } from "@/app/actions/split-text-action";
import { DEFAULT_MAX_CHUNK_SIZE } from "@/lib/text-chunker";
import { Slide } from "@/types/slide";

interface TextInputProps {
  onSplit: (slides: Slide[]) => void;
}

export default function TextInput({ onSplit }: TextInputProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSplit = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await splitTextAction(text);
      if (result.success && result.slides) {
        onSplit(result.slides);
      } else {
        setError(result.error || "Failed to split text");
      }
    } catch {
      setError("Connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste your English text here..."
        rows={12}
        className="w-full rounded-lg border border-gray-300 bg-white p-4 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
        disabled={loading}
      />
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">{text.length} characters</span>
        <button
          onClick={handleSplit}
          disabled={loading || !text.trim()}
          className="rounded-lg bg-blue-600 px-6 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? Math.ceil(text.length / DEFAULT_MAX_CHUNK_SIZE) > 1
              ? `Splitting... (~${Math.ceil(text.length / DEFAULT_MAX_CHUNK_SIZE)} chunks)`
              : "Splitting..."
            : "Split into Slides"}
        </button>
      </div>
    </div>
  );
}
