# Code Review: PPTX Export Feature

## Scope
- Files: `src/lib/pptx-exporter.ts` (new), `src/app/page.tsx` (modified)
- LOC: ~31 new/changed
- Focus: correctness, edge cases, security, code quality

## Overall Assessment

Clean, minimal implementation. Client-side only (no server-side security surface). TypeScript compiles with zero diagnostics. Two issues worth addressing -- one high, one medium.

## High Priority

### 1. Empty slides array not guarded

`exportSlidesToPptx([])` creates and downloads an empty PPTX with zero slides. Users can trigger this if all slides are deleted via `SlideList` (the delete handler allows removing every slide, and the export button remains visible as long as `slides.length > 0` was true on initial render -- a race with React batching is unlikely but the logical gap remains: there is no guard inside the exporter itself).

**Fix** -- add an early return in `pptx-exporter.ts`:

```ts
if (slides.length === 0) return;
```

Or disable the button when `slides.length === 0` (already partially handled by the ternary in `page.tsx`, but the exporter should be defensive regardless).

### 2. Filename should include project context

`"slides.pptx"` is generic. If a user exports multiple times across sessions, files overwrite silently in the downloads folder. Consider a timestamp or a sanitized snippet of the first slide text.

```ts
const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
await pres.writeFile({ fileName: `slides-${ts}.pptx` });
```

## Medium Priority

### 3. Error message cast is fragile

In `page.tsx` line 55:

```ts
setExportError((e as Error).message);
```

If the thrown value is not an `Error` (e.g. a string thrown by a dependency), `.message` is `undefined` and the user sees no feedback.

**Fix:**

```ts
setExportError(e instanceof Error ? e.message : "Export failed");
```

### 4. Inline async handler should be extracted

The `onClick` handler (lines 49-58) contains async logic with try/catch/finally. Extracting to a named function (`handleExport`) improves readability and testability, consistent with `handleStartOver` above it.

## Low Priority

### 5. `slide.text` could contain characters that render oddly in PPTX

pptxgenjs handles most Unicode, but extremely long single-line text (no whitespace) may overflow the text box despite `wrap: true`. This is an edge case with minimal real-world impact since English text contains spaces. No action needed now.

## Positive Observations

- Client-side only -- no secrets, no API keys, no server-side attack surface
- Proper loading state prevents double-click exports
- Error state is cleared on retry
- `pptxgenjs` dependency is already in `package.json` (v4.0.1)
- Notes field with slide number + duration is a useful Canva workflow detail
- File is well under the 200-line modularization threshold

## Recommended Actions

1. **[High]** Guard empty slides in `pptx-exporter.ts`
2. **[High]** Add timestamp to export filename
3. **[Medium]** Fix error cast to handle non-Error throws
4. **[Medium]** Extract inline onClick to named `handleExport` function

## Metrics

- Type Coverage: 100% (no `any` types)
- Linting Diagnostics: 0
- Build: compiles clean

## Unresolved Questions

None.
