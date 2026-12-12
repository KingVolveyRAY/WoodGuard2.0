# DESIGN.md: WoodGuard 2.0 Design Direction

**Design Read:** Real-time IoT botanical patrol dashboard for Indonesian nursery operators and robotics engineers, in a Progressive Botanical Glassmorphism style, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

## 1. Brand Soul & Identity
WoodGuard 2.0 monitors living plants with an automated wheeled patrol robot (ESP32 + DHT11 + capacitive soil probe + relay water pump + ESP32-CAM pest detector). The interface must feel like a living modern conservatory control deck: calm enough for rapid sensor reading, yet vibrant and physically responsive so operators immediately feel the system is active.

Mascot companion: **Wogu**, a compact teak-and-emerald wheeled garden rover with a glowing mint visor and sprout antenna.

## 2. Color System (3 Core + 1 Semantic Alert)
Palette stays strictly grounded in botanical timber and forest canopy tones (never generic purple/blue gradients):

| Token | Light Mode (Botanical Mist) | Dark Mode (Nocturnal Conservatory) | Role |
|---|---|---|---|
| `--bg-canvas` | `#F2F6F3` | `#07110D` | Page canvas behind ambient light pools |
| `--surface-glass` | `rgba(255, 255, 255, 0.76)` | `rgba(14, 29, 23, 0.72)` | Primary frosted glass cards |
| `--surface-elevated` | `rgba(255, 255, 255, 0.90)` | `rgba(19, 39, 31, 0.84)` | Modals, floating shrunk navbar, active pills |
| `--ink-primary` | `#0E1F18` | `#ECF7F1` | Headings and primary values (>14:1 contrast) |
| `--ink-secondary` | `#395448` | `#9AB9AA` | Labels, metadata, helper copy (>6.5:1 contrast) |
| `--brand-emerald` | `#059669` | `#10B981` | Canopy core: healthy plants, patrol active, primary actions |
| `--brand-teak` | `#B45309` | `#F59E0B` | Warm teak wood core: dry soil alerts, temperature warmth, wood identity |
| `--brand-alert` | `#DC2626` | `#F87171` | Semantic danger: pest detected, offline, interlock blocked |
| `--border-glass` | `rgba(14, 31, 24, 0.10)` | `rgba(236, 247, 241, 0.12)` | Crisp glass rim hairline |

## 3. Typography (Purposeful Pairing)
- **Headings (`--font-display`)**: `Bricolage Grotesque` (weights 600, 700, 800). Organic yet engineered proportions that distinguish WoodGuard from standard SaaS templates.
- **UI & Body (`--font-sans`)**: `Plus Jakarta Sans` (weights 400, 500, 600, 700). Clean readability for Bahasa Indonesia interface copy and dense status rows.
- **Sensor Readouts (`--font-mono`)**: `JetBrains Mono` with `font-variant-numeric: tabular-nums`, strictly used on live numeric readouts (`28.4°C`, `42%`, `P02`, WIB timestamps) so changing figures never cause layout jitter.

## 4. Progressive Glassmorphism & Motion Choreography (R-31 Reasons)
Every visual technique maps to a clear UX goal and obeys user direction (override recorded for progressive glassmorphism + ambient highlights per explicit product owner request):
1. **Ambient Botanical Light Field**: Two slow-drifting radial pools (canopy emerald + warm teak sunlight) behind the canvas keep the workspace alive without distracting from data contrast. Pauses automatically under `prefers-reduced-motion`.
2. **Adaptive Sinking Glass Navbar**: Starts anchored full-width at page top and smoothly morphs into a compact floating frosted pill when scrolled past 32px, keeping live connection status, page navigation, and light/dark toggle accessible while freeing viewport height.
3. **GSAP + ScrollTrigger Word-by-Word Headings**: Section headings split into individual word spans with overflow-hidden masks that glide upward as each section enters the viewport, establishing clear operational chapter breaks.
4. **Motion Card Entrances & Specular Glint**: Cards enter with spring physics via `motion/react` and display a subtle diagonal glass glint sweep plus micro-lift on pointer hover, giving tactile confirmation of interactive targets.
5. **Lenis Smooth Scroll**: Synchronized directly to `gsap.ticker` with `lagSmoothing(0)` so scroll momentum and ScrollTrigger markers remain frame-locked.
6. **Phosphor Iconography**: `@phosphor-icons/react` (regular and duotone weights) provides cohesive industrial-botanical icons instead of thin generic templates.

## 5. Layout Rhythm & Multi-Page Architecture
Varied section composition (RHYTHM 3) avoiding monotonous uniform grids:
- `/` **Dashboard Utama**: Asymmetric Operational Hero (Live Patrol Command Deck + Mascot Companion Status) -> 4-metric Sensor Telemetry Strip (varied visual gauges + sparklines) -> Split Live Vision + Interactive Patrol Route Track -> Plant Monitoring Cards Grid -> Interactive Environmental Charts (1J / 24J / 7H) + Live Event Stream.
- `/tanaman/[code]` **Detail Tanaman**: Plant header & real-time health summary, historical trend chart, readings log table, and plant-specific pest detections.
- `/hama` **Riwayat Deteksi Hama**: Filterable pest gallery with SVG bounding box overlays, confidence meters, mock simulation controls, and pagination.
- `/patroli` **Riwayat Patroli**: Mission log table + expandable station-by-station inspection stop breakdown.
- `/pengaturan` **Pengaturan & Kalibrasi**: Soil dry/wet live calibration using current `soil_raw`, threshold sliders, pump safety parameters, drag/button route ordering, plants CRUD, patrol schedule, camera host, and Telegram notification configuration + live test trigger.

## 6. Hard-Gate Quality Commitments
- Zero em dash (`—`) characters in UI copy (use hyphens, colons, or commas).
- Zero fabricated numbers, claims, or testimonials; every metric comes from live Neon Lakebase Postgres data.
- Full Empty, Loading, and Error states on every asynchronous module.
- WCAG AA contrast (>=4.5:1 normal text, >=3:1 large text/icons) validated in both Light and Dark themes.
- Full keyboard accessibility (`Tab`, `Enter`, `Space`, `Escape`) with visible focus rings and >=44px mobile tap targets.
