# 🚶 IWT — Japanese Interval Walking Training

A clean, mobile-first web app to guide you through **Japanese Interval Walking Training (IWT)**, proven to improve metabolic health, VO₂ max, and blood pressure.

## Features

- ⚡ **Interval Timer** — 3 min FAST / 3 min SLOW × 5 cycles (30 min)
- 🔔 **Audio + Voice Cues** — Web Audio API beeps + speech synthesis ("Walk fast!", "Slow down")
- 📳 **Vibration** — Haptic feedback on phase transitions (mobile)
- 📊 **Dashboard** — Today's sessions, total minutes, streak, weekly count
- 🎯 **Daily Goal** — Visual progress bar for daily target
- ⚙️ **Customizable** — Adjust fast/slow duration and number of cycles
- 💾 **localStorage** — All data persisted locally, no backend needed
- 🌑 **Dark mode** — Default dark theme with glassmorphism

## Tech Stack

- **Astro** + **React** (islands architecture)
- **TailwindCSS v4** (via `@tailwindcss/vite`)
- **Web Audio API** (no external audio files)
- **localStorage** (no backend)

## Getting Started

```bash
bun install && bun dev
```

Open [http://localhost:4321](http://localhost:4321)

## Project Structure

```
src/
├── components/
│   ├── App.tsx           # Root orchestrator component
│   ├── IWTTimer.tsx      # Main timer with animated SVG ring
│   └── Dashboard.tsx     # Stats dashboard
├── layouts/
│   └── Layout.astro      # HTML shell with meta tags
├── lib/
│   ├── audio.ts          # Web Audio API synthesizer
│   ├── storage.ts        # localStorage CRUD + streak logic
│   └── utils.ts          # cn(), formatTime(), formatDuration()
├── pages/
│   └── index.astro       # Entry page
└── styles/
    └── global.css        # Design tokens + animations
```

## About IWT

Developed by Professor Hiroshi Nose at Shinshu University, Japan.
Alternate **3 minutes fast walking (≥70% max HR)** with **3 minutes slow walking (≤40% max HR)** for 5 cycles = 30 minutes total. Studies show significant improvements in VO₂ max, blood pressure, and metabolic syndrome markers within 5 months.
