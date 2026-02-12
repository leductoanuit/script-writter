# Phase 1: PPTX Export Utility

## Context
- Parent: [plan.md](./plan.md)
- Slide type: `{ slideNumber: number, text: string, duration: number }`

## Overview
- **Priority**: High
- **Status**: Complete
- **Description**: Install pptxgenjs and create export function

## Key Insights
- pptxgenjs is client-side only, no server needed
- Canva imports PPTX and makes slides editable
- White background + centered text = best for Canva editing (user adds visuals)

## Requirements
- Generate PPTX from Slide[] array
- Each PPTX slide: white bg, text centered vertically and horizontally
- Slide notes: "Slide N | Duration: Xs" (for reference when editing)
- 16:9 aspect ratio (YouTube standard)
- Trigger browser download of .pptx file

## Related Code Files
- **Create**: `src/lib/pptx-exporter.ts`
- **Install**: `pptxgenjs`

## Implementation Steps
1. `npm install pptxgenjs`
2. Create `src/lib/pptx-exporter.ts`
3. Export function `exportSlidesToPptx(slides: Slide[]): Promise<void>`
4. Create PptxGenJS instance, set 16:9 layout
5. For each slide:
   - Add slide with white background
   - Add text box centered (width 80%, vertically centered)
   - Font: 24pt, dark gray, sans-serif
   - Add notes: slide number + duration
6. Call `pres.writeFile({ fileName: "slides.pptx" })`

## Todo
- [ ] Install pptxgenjs
- [ ] Create `src/lib/pptx-exporter.ts`

## Success Criteria
- Downloads valid .pptx file
- Opens correctly in Canva/PowerPoint/Google Slides
- Text readable and centered on each slide
