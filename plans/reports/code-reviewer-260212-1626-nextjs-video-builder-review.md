# Code Review Report -- YouTube English Video Builder

**Reviewer:** code-reviewer
**Date:** 2026-02-12
**Scope:** Full source review (13 files, ~360 LOC)
**Build status:** Passing

---

## Overall Assessment

Clean, well-structured Next.js 15 app with correct client/server separation. Code is concise and readable. Several medium-severity issues around input validation, error handling, and Gemini response parsing need attention before production use.

---

## Critical Issues

### C1. Gemini response parsed without validation (`src/lib/gemini-client.ts:22`)

```ts
return JSON.parse(clean) as Slide[];
```

**Problem:** `as Slide[]` is a compile-time-only cast. If Gemini returns malformed JSON, missing fields, or extra properties, the app silently accepts it. Downstream code (TTS, ZIP naming) will break or produce corrupt output.

**Impact:** Runtime crash or silent data corruption. Gemini is non-deterministic -- it can return `{"slides": [...]}` wrapper, extra keys, negative durations, empty text, etc.

**Fix:** Validate at runtime with a schema check:

```ts
function validateSlides(raw: unknown): Slide[] {
  if (!Array.isArray(raw)) throw new Error("Expected array from Gemini");
  return raw.map((item, i) => {
    if (typeof item.text !== "string" || !item.text.trim()) {
      throw new Error(`Slide ${i + 1}: missing or empty text`);
    }
    if (typeof item.duration !== "number" || item.duration <= 0) {
      throw new Error(`Slide ${i + 1}: invalid duration`);
    }
    return {
      slideNumber: i + 1, // re-number to guarantee sequential
      text: item.text.trim(),
      duration: Math.round(item.duration),
    };
  });
}
```

### C2. API route has no input validation on slide content (`src/app/api/generate-audio/route.ts:11`)

```ts
const { slides } = (await req.json()) as { slides: Slide[] };
```

**Problem:** The body is cast without validation. An attacker can POST:
- Slides with empty `text` (TTS call may error or return empty audio)
- Slides with extremely long `text` (TTS abuse, cost amplification)
- Slides with `slideNumber` values like `../../etc/passwd` (path traversal in zip filename)
- Non-slide objects entirely

**Impact:** Cost abuse, potential zip path traversal, server errors.

**Fix:** Validate each slide's text length (e.g., max 5000 chars), ensure slideNumber is a positive integer, sanitize filename construction:

```ts
const filename = `slide-${String(i + 1).padStart(3, "0")}.mp3`; // use index, not user-supplied slideNumber
```

---

## High Priority

### H1. No rate limiting on API route or server action

**Problem:** `/api/generate-audio` triggers N Google Cloud TTS calls per request with no rate limiting. A single user can trigger hundreds of TTS calls by posting 100 slides repeatedly.

**Fix:** Add rate limiting via `next-rate-limit`, Vercel edge middleware, or at minimum a server-side in-memory token bucket. Also consider authenticating the route.

### H2. No request body size limit on generate-audio route

**Problem:** `req.json()` will parse arbitrarily large bodies. An attacker can send a multi-MB JSON payload.

**Fix:** Add body size validation early:

```ts
const contentLength = parseInt(req.headers.get("content-length") || "0");
if (contentLength > 500_000) {
  return NextResponse.json({ error: "Request too large" }, { status: 413 });
}
```

### H3. Partial failure silently omitted from ZIP

**File:** `src/app/api/generate-audio/route.ts:42`

**Problem:** If some slides fail TTS but not all, the ZIP is returned with missing MP3s and no indication of which failed. `slides.json` lists all slides but some audio files are missing.

**Fix:** Either: (a) include an `errors.json` in the ZIP listing failures, (b) return partial errors in a response header, or (c) fail the entire request on any individual failure.

### H4. `file-saver` dependency unused

**File:** `package.json:13`

**Problem:** `file-saver` is listed as a dependency but never imported anywhere. The download logic in `audio-generator.tsx` uses a manual anchor click approach instead.

**Fix:** Remove unused dependency: `npm uninstall file-saver @types/file-saver`.

---

## Medium Priority

### M1. SlidePreview local state desyncs from prop on external updates

**File:** `src/components/slide-preview.tsx:27`

```ts
const [text, setText] = useState(slide.text);
```

**Problem:** `useState` initializer only runs on mount. If the parent re-orders slides or modifies slide text externally, the local `text` state becomes stale because `useState(slide.text)` does not re-run when `slide.text` changes.

**Fix:** Sync local state with prop changes:

```ts
useEffect(() => {
  setText(slide.text);
}, [slide.text]);
```

Or use `key={slide.slideNumber + slide.text}` on the parent to force remount on changes (less ideal).

### M2. Total duration display assumes integer durations

**File:** `src/components/slide-list.tsx:12,49`

```ts
const totalDuration = slides.reduce((sum, s) => sum + s.duration, 0);
// ...
~{Math.floor(totalDuration / 60)}m {totalDuration % 60}s
```

**Problem:** If Gemini returns fractional durations (e.g., `4.5`), the modulo operation produces `4.5s` display and the minutes calculation is slightly off.

**Fix:** Round: `const totalDuration = Math.round(slides.reduce(...))`.

### M3. `handleStartOver` confirmation fires even when user just split new text

**File:** `src/app/page.tsx:17`

**Problem:** When the user is in the slide view and clicks "Start Over", the confirmation dialog is good. But the `handleSplit` callback in `TextInput` is only reachable when `slides.length === 0` (due to the ternary in the JSX), so the confirm guard is fine. No actual bug, but the flow means users cannot re-split without first clicking "Start Over" -- this is a UX concern, not a code bug.

### M4. Missing `aria-label` attributes on icon-only buttons

**File:** `src/components/slide-preview.tsx:42-64`

**Problem:** Move up/down/delete buttons use Unicode characters (`triangle-up`, `triangle-down`, `x`) as labels. Screen readers cannot interpret these. The `title` attribute helps on hover but is not a substitute for `aria-label`.

**Fix:** Add `aria-label` to each button:

```tsx
<button aria-label="Move slide up" ...>
```

---

## Low Priority

### L1. Key prop uses index in SlideList

**File:** `src/components/slide-list.tsx:55`

```tsx
key={`${slide.slideNumber}-${i}`}
```

Including the index partially mitigates React reconciliation issues, but since `slideNumber` is re-assigned on every reorder/delete, the key changes on every mutation. This forces full remounts. A stable `id` field (e.g., UUID) on the Slide type would be better for performance with larger lists.

### L2. CSS dark mode variables defined but UI uses hardcoded light colors

**File:** `src/app/globals.css:15-20` vs all components

Dark mode CSS variables (`--background: #0a0a0a`) are defined but every component uses hardcoded Tailwind classes like `bg-white`, `text-gray-900`, `border-gray-300`. Dark mode will show a dark background with light-themed components on top.

**Fix:** Either remove the dark mode CSS block or apply Tailwind dark variants to components.

### L3. Gemini model version hardcoded

**File:** `src/lib/gemini-client.ts:17`

```ts
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
```

Should be configurable via environment variable for flexibility.

---

## Edge Cases Found

1. **Empty Gemini response:** If Gemini returns `""` or just whitespace, `JSON.parse` throws -- caught by the server action's try/catch, but error message will be cryptic ("Unexpected end of JSON input").
2. **Gemini returns wrapped JSON:** `{"slides": [...]}` instead of `[...]` -- `JSON.parse` succeeds but downstream code expects an array, causing `slides.map is not a function`.
3. **User edits slide text to empty string:** `handleSave` trims and compares, but allows saving an empty string (` `.trim() === `""`) which would then go to TTS as empty text.
4. **Concurrent ZIP generation:** Multiple users generating audio simultaneously share no state conflicts (good), but the queue concurrency of 3 is per-request. 10 simultaneous requests = 30 concurrent TTS API calls.
5. **Very long single-slide text:** No per-slide text length limit. Google Cloud TTS has a 5000-byte limit per request; texts exceeding this will fail silently per slide.

---

## Positive Observations

- Clean server/client boundary: API keys stay server-side, no `NEXT_PUBLIC_` leaks
- `.env*` properly gitignored
- TypeScript strict mode enabled
- Server action correctly validates text length before hitting Gemini
- Queue-based TTS concurrency avoids overwhelming Google Cloud API
- Proper error handling with try/catch in all async paths
- Good component decomposition: each component has single responsibility
- `slideNumber` re-indexing on delete/reorder prevents gaps
- Download cleanup with `URL.revokeObjectURL` prevents memory leaks

---

## Recommended Actions (Prioritized)

1. **Validate Gemini output at runtime** -- prevents crash on malformed LLM response (C1)
2. **Validate API route input** -- sanitize slide text length, use index-based filenames (C2)
3. **Add rate limiting** to `/api/generate-audio` (H1)
4. **Add per-slide text length cap** (5000 chars) in both server action and API route (H2/edge case 5)
5. **Handle partial TTS failures visibly** -- include error manifest in ZIP (H3)
6. **Remove unused `file-saver` dependency** (H4)
7. **Fix SlidePreview state desync** with `useEffect` (M1)
8. **Add `aria-label` to icon buttons** (M4)

---

## Metrics

| Metric | Value |
|--------|-------|
| Files reviewed | 13 |
| Lines of code | ~360 |
| TypeScript strict | Yes |
| Type coverage | High (all interfaces typed, strict mode) |
| Test coverage | 0% (no tests exist) |
| Linting issues | 0 (build passes) |
| IDE diagnostics | 0 |
| Security issues | 2 critical, 2 high |
| Unused dependencies | 1 (`file-saver`) |

---

## Unresolved Questions

1. Is this app intended for public deployment or internal/local use only? Rate limiting priority depends on this.
2. Should authentication be added before the API route, or is this a single-user tool?
3. Is there a Google Cloud TTS billing budget/alert configured? The lack of rate limiting could cause unexpected charges.
4. Should the app support languages other than `en-US` in the future? The TTS voice is currently hardcoded.
