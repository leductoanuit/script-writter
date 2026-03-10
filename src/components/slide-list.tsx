"use client";

import { Slide } from "@/types/slide";
import SlidePreview from "./slide-preview";

interface SlideListProps {
  slides: Slide[];
  onUpdate: (slides: Slide[]) => void;
}

export default function SlideList({ slides, onUpdate }: SlideListProps) {
  const totalDuration = Math.round(slides.reduce((sum, s) => sum + s.duration, 0));

  const handleEdit = (index: number, updated: Slide) => {
    const next = [...slides];
    next[index] = updated;
    onUpdate(next);
  };

  const handleDelete = (index: number) => {
    const next = slides
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, slideNumber: i + 1 }));
    onUpdate(next);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[index], next[target]] = [next[target], next[index]];
    onUpdate(next.map((s, i) => ({ ...s, slideNumber: i + 1 })));
  };

  const handleAddSlide = () => {
    onUpdate([
      ...slides,
      { slideNumber: slides.length + 1, text: "New slide text...", duration: 3 },
    ]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">
          {slides.length} slides
        </h2>
        <span className="text-sm text-gray-500">
          Total: ~{Math.floor(totalDuration / 60)}m {totalDuration % 60}s
        </span>
      </div>

      <div className="space-y-2">
        {slides.map((slide, i) => (
          <SlidePreview
            key={`${slide.slideNumber}-${i}`}
            slide={slide}
            onEdit={(updated) => handleEdit(i, updated)}
            onDelete={() => handleDelete(i)}
            onMoveUp={() => handleMove(i, -1)}
            onMoveDown={() => handleMove(i, 1)}
            isFirst={i === 0}
            isLast={i === slides.length - 1}
          />
        ))}
      </div>

      <button
        onClick={handleAddSlide}
        className="w-full rounded-lg border-2 border-dashed border-gray-300 py-2 text-sm text-gray-500 transition hover:border-blue-400 hover:text-blue-600"
      >
        + Add Slide
      </button>
    </div>
  );
}
