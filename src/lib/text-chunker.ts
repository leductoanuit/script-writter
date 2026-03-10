export const DEFAULT_MAX_CHUNK_SIZE = 15000;

/**
 * Split long text into chunks at natural boundaries (paragraph > sentence > space).
 * Each chunk is ≤ maxChunkSize characters. Short text returns single-element array.
 */
export function splitTextIntoChunks(
  text: string,
  maxChunkSize = DEFAULT_MAX_CHUNK_SIZE
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChunkSize) return [trimmed];

  const chunks: string[] = [];
  let remaining = trimmed;

  while (remaining.length > 0) {
    if (remaining.length <= maxChunkSize) {
      chunks.push(remaining.trim());
      break;
    }

    const splitIndex = findBestSplitPoint(remaining, maxChunkSize);
    const chunk = remaining.slice(0, splitIndex).trim();
    if (chunk) chunks.push(chunk);
    remaining = remaining.slice(splitIndex).trim();
  }

  return chunks.filter(Boolean);
}

/**
 * Find the best split point within maxChunkSize, preferring:
 * 1. Last paragraph boundary (double newline)
 * 2. Last sentence-ending punctuation followed by whitespace
 * 3. Last space
 * 4. Hard cut at maxChunkSize (fallback for no-space text)
 */
function findBestSplitPoint(text: string, maxChunkSize: number): number {
  const searchRegion = text.slice(0, maxChunkSize);

  // Try paragraph boundary (last double newline)
  const paragraphIdx = searchRegion.lastIndexOf("\n\n");
  if (paragraphIdx > 0) return paragraphIdx + 2;

  // Try sentence boundary: punctuation + whitespace + uppercase letter (avoids splitting "Dr. Smith")
  for (let i = maxChunkSize - 1; i > 0; i--) {
    const ch = searchRegion[i];
    if (
      (ch === "." || ch === "!" || ch === "?") &&
      i + 1 < searchRegion.length &&
      /\s/.test(searchRegion[i + 1]) &&
      (i + 2 >= searchRegion.length || /[A-Z"'\u201C\u2018]/.test(searchRegion[i + 2]))
    ) {
      return i + 1;
    }
  }

  // Try last space
  const spaceIdx = searchRegion.lastIndexOf(" ");
  if (spaceIdx > 0) return spaceIdx + 1;

  // Hard cut (extremely rare: 15K+ chars with no spaces)
  return maxChunkSize;
}
