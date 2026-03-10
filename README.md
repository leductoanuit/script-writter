# YouTube English Video Builder

A Next.js 15 application for creating English learning video content by converting text to slides with auto-generated audio.

## Features

- **Text to Slides**: Paste English text and automatically split into presentation slides using Google Gemini API
- **Audio Generation**: Generate TTS audio for each slide using Gemini 2.5 Flash TTS (30 voice options)
- **Batch Processing**: Queue-based audio generation with concurrency control (max 3 concurrent)
- **PPTX Export**: Export slides as a PowerPoint file for visual editing in Canva before video export
- **ZIP Download**: Download a ZIP file containing slides.json and WAV audio files
- **Real-time Preview**: Live slide preview as you build content

## Tech Stack

- **Framework**: Next.js 16.1.6 with TypeScript
- **Styling**: Tailwind CSS v4
- **APIs**:
  - Google Gemini API (@google/generative-ai v0.24.1) for slide generation
  - Google Gemini 2.5 Flash TTS for speech audio generation
- **Libraries**:
  - p-queue v9.1.0 for concurrent task management
  - jszip v3.10.1 for ZIP creation
  - pptxgenjs v4.0.1 for PPTX file generation

## Getting Started

### Prerequisites
- Node.js 18+
- Google Gemini API key (used for both slide generation and TTS)

### Installation

```bash
npm install
```

### Configuration

Set environment variables in `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build & Production

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Main application page
│   ├── actions/
│   │   └── split-text-action.ts     # Server action for text splitting
│   └── api/
│       └── generate-audio/
│           └── route.ts        # API endpoint for audio generation
├── components/
│   ├── text-input.tsx          # Text input component
│   ├── slide-list.tsx          # Slide list component
│   ├── slide-preview.tsx       # Single slide preview
│   └── audio-generator.tsx     # Audio generation UI
├── lib/
│   ├── gemini-client.ts        # Gemini API wrapper
│   ├── tts-client.ts           # Gemini TTS wrapper (text → WAV)
│   ├── pptx-exporter.ts        # PPTX export (client-side)
│   └── queue.ts                # Queue management with p-queue
└── types/
    └── slide.ts                # Slide TypeScript definitions
```

## How It Works

1. User pastes English text into the text input
2. Server action calls Gemini API to split text into slides
3. Each slide is rendered with live preview
4. User can export slides as PPTX for visual editing in Canva
5. User initiates audio generation
6. User selects a voice from 30 Gemini TTS presets
7. Server generates TTS audio for each slide via Gemini API (concurrency: 3)
8. ZIP file with slides.json and WAV audio files is downloaded

## Key Design Decisions

- **Server Actions**: API keys kept server-side for security
- **Queue Management**: p-queue with concurrency 3 prevents TTS rate limiting
- **Client-side ZIP**: JSZip bundles files without server storage overhead
- **Simple Schema**: Slides use minimal structure: slideNumber, text, duration
- **Local Storage**: No cloud persistence needed for temporary files
