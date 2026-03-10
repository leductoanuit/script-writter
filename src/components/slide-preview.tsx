"use client";

import { useState, useEffect } from "react";
import { Slide } from "@/types/slide";

interface SlidePreviewProps {
  slide: Slide;
  onEdit: (updated: Slide) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
}

export default function SlidePreview({
  slide,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: SlidePreviewProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(slide.text);

  // Sync local text state when parent reorders/updates slides
  useEffect(() => {
    if (!editing) setText(slide.text);
  }, [slide.text, editing]);

  const handleSave = () => {
    setEditing(false);
    if (text.trim() !== slide.text) {
      onEdit({ ...slide, text: text.trim() });
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
          Slide {slide.slideNumber}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={onMoveUp}
            disabled={isFirst}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-30"
            aria-label="Move up"
            title="Move up"
          >
            ▲
          </button>
          <button
            onClick={onMoveDown}
            disabled={isLast}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-30"
            aria-label="Move down"
            title="Move down"
          >
            ▼
          </button>
          <button
            onClick={onDelete}
            className="rounded p-1 text-red-400 hover:bg-red-50 hover:text-red-600"
            aria-label="Delete slide"
            title="Delete slide"
          >
            ✕
          </button>
        </div>
      </div>

      {editing ? (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setText(slide.text);
              setEditing(false);
            }
          }}
          rows={3}
          autoFocus
          className="w-full rounded border border-blue-300 p-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
      ) : (
        <p
          onClick={() => setEditing(true)}
          className="cursor-pointer whitespace-pre-wrap text-sm text-gray-700 hover:bg-gray-50 rounded p-2"
        >
          {slide.text}
        </p>
      )}

      <div className="mt-2 text-xs text-gray-400">
        ~{slide.duration}s
      </div>
    </div>
  );
}
