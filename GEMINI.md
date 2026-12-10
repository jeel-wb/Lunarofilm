# GEMINI.md — Lunaro Films Master Corrective Rebuild Guide

## Priority Override & Strict Rules
- **Approved Brand Identity (LOCKED)**:
  - Colors: `--bg-color: #fdfcf8`, `--pastel-highlight: #f2e8dc`, `--accent-color: #d2b48c`, `--gold: #c5a059`, `--text-color: #4a4a4a`, `--dark: #1a1a1a`
  - Logo: `https://res.cloudinary.com/dgt2qa9fm/image/upload/v1783886823/logo-dark_iitq5w.png`
  - Static HTML/CSS/Vanilla JS (GitHub Pages compatible, exact filenames preserved)
- **Purged Reference-Only Images (NEVER USE)**:
  - `Pre_Wedding_dueyos.jpg` (seaside red-dress couple) — REMOVED EVERYWHERE
  - `Celebrations_zlcw8t.jpg` (outdoor maternity couple in light-blue dress) — REMOVED EVERYWHERE
  - `assets/images/hero-*.jpg` (4 AI-generated covers) — UNUSED
- **Verified Authentic Covers**:
  - Wedding: `v1796931318/LFP00812_silb3z.jpg`
  - Pre-Wedding: `v1783858306/020_ntk8ah.jpg`
  - Corporate: `v1783887498/Corporate_zmc1ds.jpg`
  - Celebrations/Events: `v1783886839/00_2_jowrqt.jpg`
- **Strict Placement Rule**:
  - New Cloudinary collections from `PREWEADING.txt` (171 unique URLs) appear as full galleries ONLY on `Wedding.html` and `Prewedding.html`.
  - `Wedding.html` has one dedicated parent `Mohit & Alpha` story section containing `Wedding`, `Sangeet` (with `Bollywood Night` sub-gallery), and `Haldi`.
  - `events.html` preserves ONLY its own 85 Celebrations photos & 3 reels (no Mohit & Alpha cross-links/duplications).
- **Scrolling & Performance**:
  - **Native browser scrolling** (Lenis disabled to eliminate wheel/trackpad lag).
  - Direct ScrollTrigger sync + offscreen Three.js render suspension.
  - Zero `[data-scrub]` paragraph fading — 100% readable body text at all scroll positions.
  - Zero foreground photo covering team members in About Us.

## Four-Reference Design Language Synthesis
1. **Ventra Marketing (`ventramarketing.co`)**: High-impact editorial display hierarchy, numbered portfolio index (`01`, `02`, `03`), decisive human-directed art direction.
2. **XQL Group (`xql.group`)**: Disciplined grid structure, clean section spacing, clear visual continuity, zero random element placement.
3. **Sony Walkman Experience (`sonywalkman.aiziza.com`)**: Immersive spatial storytelling, interactive chapter progression (`Prev / Next` + keyboard arrows), genuine depth perception and scroll-driven camera movement.
4. **Nama (`namawell.com/en-in`)**: Natural un-darkened photography clarity, generous whitespace, calm editorial restraint, practical usability.
