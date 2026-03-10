# Phase 1: Text Chunking Utility

## Context
- Parent plan: [plan.md](./plan.md)
- Related: `src/lib/gemini-client.ts` (consumer of chunks)

## Overview
- **Priority**: High (blocker for phases 2-3)
- **Status**: Complete
- **Description**: Create a utility that splits long text into chunks at natural boundaries

## Key Insights
- Gemini 2.5 Flash handles up to ~1M tokens but output quality degrades with very long input
- Splitting at paragraph boundaries preserves context best
- Sentence boundaries are fallback when paragraphs are too large
- Must never split mid-sentence

## Requirements
**Functional:**
- Split text into chunks of ≤15,000 characters
- Prefer splitting at double newline (paragraph boundary)
- Fallback: split at sentence-ending punctuation (`. `, `! `, `? `) followed by space/newline
- Last resort: split at last space before limit
- Return array of non-empty trimmed strings
- Text ≤15K returns single-element array (no splitting)

**Non-functional:**
- Pure function, no side effects
- No external dependencies

## Architecture
```
splitTextIntoChunks(text: string, maxChunkSize?: number): string[]
```
Simple greedy algorithm: accumulate text until near limit, then find best split point.

## Related Code Files
- **Create**: `src/lib/text-chunker.ts`

## Implementation Steps
1. Create `src/lib/text-chunker.ts`
2. Implement `splitTextIntoChunks(text, maxChunkSize = 15000)`
3. Algorithm:
   - If text.length ≤ maxChunkSize, return [text]
   - Find last double-newline (`\n\n`) before maxChunkSize position
   - If not found, find last sentence boundary (`.` or `!` or `?` followed by whitespace)
   - If not found, find last space
   - If nothing found, hard-cut at maxChunkSize (edge case: single 15K+ word)
   - Push chunk, continue with remainder
4. Export function

## Todo
- [ ] Create `src/lib/text-chunker.ts` with `splitTextIntoChunks()`
- [ ] Handle edge cases: empty text, single long word, text exactly at limit

## Success Criteria
- Chunks never exceed maxChunkSize
- No mid-sentence splits when possible
- Empty/whitespace-only chunks are excluded
- Single short text returns unchanged in array

## Risk Assessment
- **Low**: Pure utility function, no API calls, easy to test
- Edge case: text with no spaces/punctuation at all (extremely rare for English)

## Security Considerations
- None (pure string manipulation)

## Next Steps
- Phase 2 consumes this utility in `gemini-client.ts`
