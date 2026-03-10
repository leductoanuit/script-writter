"use server";

import { splitLongTextToSlides } from "@/lib/gemini-client";
import { Slide } from "@/types/slide";

const MAX_TEXT_LENGTH = 500_000;

export async function splitTextAction(text: string): Promise<{
  success: boolean;
  slides?: Slide[];
  error?: string;
}> {
  try {
    const trimmed = text.trim();
    if (!trimmed) return { success: false, error: "Text is empty" };
    if (trimmed.length > MAX_TEXT_LENGTH) {
      return { success: false, error: `Text too long (max ${MAX_TEXT_LENGTH.toLocaleString()} characters)` };
    }
    const slides = await splitLongTextToSlides(trimmed);
    return { success: true, slides };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}
