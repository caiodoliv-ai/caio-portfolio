# Design system

## Brand platform

| | |
|---|---|
| **Claim** | *Always in motion.* |
| **Positioning** | I lead integrated marketing that connects brand and performance, aligning teams, partners and data around one goal. |
| **Proof** | Two industries (sport retail, aviation), one method · €2M+ budgets · 6+ cross-functional teams led · 100K+ audience · 5+ partners · C-level reporting · 4 languages |
| **Unspoken goal** | Show readiness to lead a team through scope and proof, never by asking for it. |
| **Story** | Born where the sun rises first (João Pessoa) → made Italy home (2002) → the path so far → how I lead (BMX) → right now |
| **Personality** | Warm, precise, curious, energetic. Human before corporate. |

**Guardrails**
- Industry-neutral language: no aviation metaphors, no airport codes, no "flights".
- No job-hunting signals in public: no "open to work", target cities or "your company".
- Movement is a personal trait (curiosity, adaptability, energy), not a travel theme.

## Colour tokens (`:root` in `assets/css/main.css`)

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#F4F1EA` | Page background (warm ivory) |
| `--paper-2` | `#EBE6DB` | Globe base, placeholders |
| `--card` | `#FBF9F4` | Cards |
| `--line` | `#DDD6C8` | Rules and borders |
| `--ink` | `#1F1E1B` | Text, dark cards |
| `--ink-2` | `#4A463F` | Body text |
| `--muted` | `#8A8378` | Labels, meta |
| `--clay` | `#C8643B` | The only accent: links, italics, markers, buttons |
| `--clay-2` | `#E08A62` | Accent on dark backgrounds |
| `--night` | `#1B1A17` | The single dark scene (Origins) |

Use the accent sparingly: one italic word per heading, one primary button per view.

## Typography

| Role | Font | Notes |
|---|---|---|
| Headings, editorial text | **Newsreader** (serif) | Regular weight; italics in `--clay` for the key word |
| Body, UI | **Inter** | 15–17px body |
| Labels, data, meta | **JetBrains Mono** | Uppercase, 10–12px, letter-spacing .1–.16em |

All three load from Google Fonts. If they fail, the stack falls back to Georgia / system-ui / ui-monospace.

## Components

- **Eyebrow** — mono label above headings (`.eyebrow`), numbered `0X · Section`.
- **Spec card** (`.spec`) — career card: number + dates, role, company, three key values (`.kv`), bullets. The current role uses the dark variant.
- **Stat** (`.stat`) — big serif number with accent `+`, mono label.
- **Principle** (`.pr`) — number, "On the track" line, "At work" line.
- **Signal** (`.sig`) — category, title, one line, optional link.
- **Placeholder** (`.ph`) — dashed accent box. Must not reach production.
- **Buttons** — `.btn.clay` (primary), `.btn.line` (secondary), pill-shaped. On hover a colour fill sweeps up from the bottom.
- **Closing collage** (`.hello-cta`, section 09) — "Let's talk.": on hover the words move apart and self-drawn stickers (portrait, BMX plate, BR→IT stamp, greetings, €3M+ ticket, paper plane, *Always in motion* badge) pop in between and drift with the pointer. On touch screens it opens by itself when it scrolls into view (`assets/js/hover.js`).

## Motion principles

1. **Motion tells the story.** Every animation shows progress in the narrative (the route draws, the rider runs, the principles change). No decoration-only motion.
2. **One protagonist per scene.** The globe in Origins, the rider in How I lead.
3. **Scroll is the timeline.** Scenes are scrubbed by scroll, not played automatically. One exception: the hero story, where the globe's dots regroup into a BMX, a pen nib and a paper plane. It has chapter and pause buttons and returns to the globe as soon as the visitor scrolls.
4. **Short.** Full scroll should take 60–90 seconds.
5. **Hover answers the hand.** Hover feedback (fill-sweep buttons, lifting cards, sliding radar rows, underline draws) is the one allowed non-narrative motion: it confirms what can be touched. Hover rules live under `(hover:hover) and (pointer:fine)` only.
6. **Respect the reader.** `prefers-reduced-motion` and failed script loads get a complete static layout.

## Imagery

- Self-drawn SVG only (monogram, rider, track, radar). No stock icons.
- **Dot language.** Illustrations speak the hero's language: round dots, not solid strokes. The BMX scene uses dotted strokes (`stroke-dasharray: 0 N` with round caps) for the track, rider and flags, a dot grid for the ground, and the clay dots revealed behind the rider. Neutral dots `#BDB4A5`, accent `--clay`, ink for the wheels.
- **3D BMX track** (`assets/js/bmx-3d.js`): where WebGL works, the SVG is replaced by a dotted three.js scene built from the same track profile: extruded dotted track with side walls, gates at the three checkpoints, dot-grid ground, the hero's dotted BMX with a dotted rider. Scroll moves the rider, turns the wheels, colours the ridden dots clay and swings the camera. The SVG remains the fallback.
- Photos to add: portrait (warm natural light, 4:5) and optionally a BMX race photo.
- No company logos.


## Benchmarks

- **ramp.design**: object story in the hero, clean animated work grid, photo sphere ("Beyond the work").
- **elenaborisova.life**: scattered headline letters that find their order. Ours settle by themselves, so the headline is readable without scrolling.

Take the idea, never the code or assets.
