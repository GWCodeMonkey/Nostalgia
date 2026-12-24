# Nostalgia — WWII 3D Tactical Battalion Battle Simulation

**Nostalgia** is a PC 3D top-down World War II battalion-level tactical battle simulation (Single-Player Campaigns vs. AI and Online PvP) featuring order-based command with close-up 3D perspective zoom (no direct driving), directional sloped armor & subsystem damage, variable radio-relayed spotting, physical on-map support/recovery logistics, asymmetric national economies, battlefield enemy capture & supply-depot raids, and between-battle persistence.

This repository houses both the **canonical shared WWII JSON datasets** (consumed identically by the web portal and future PC game engine) and the **Archival Field Manual Web Portal** configured for static deployment at `https://preview.gadgetwrangler.com/Nostalgia/`.

---

## Repository Structure

```text
Nostalgia/
├── data/                                    # Single-source-of-truth canonical WWII JSON datasets (6 files)
│   ├── ww2_vehicles_and_aircraft.json       # 147 entries (76 ground vehicles, 71 aircraft; 100% vision_profile + air_operations)
│   ├── ww2_infantry_and_support_units.json  # 38 infantry/support profiles + 25-item equipment cost catalog
│   ├── ww2_naval_units.json                 # 41 coastal, riverine, amphibious, NGFS, carrier & submarine vessels
│   ├── ww2_campaigns_and_battles.json       # 8 national campaigns / 32 battles + 88 mapped airbases/carriers + 35 battle citations
│   ├── ww2_game_mechanics.json              # Spotting rings (100%→0%), 35 vision classes, 4 terrains, difficulty & armor rules
│   └── ww2_upgrade_paths.json               # 8 nations / 21 era-gated (1939–45) retrofit & next-gen upgrade trees (95 nodes)
├── docs/                                    # Living Game Design Outline & Web Portal Blueprint
│   ├── ww2_battle_sim_design_outline.md
│   └── web_portal_preview_outline.md
└── portal/                                  # Vite + React + TypeScript Archival Field Manual Web Portal (base: /Nostalgia/)
```

---

## Web Portal Features

1. **Section 1 — Unit Information**
   - **1a. Multi-Domain Unit Encyclopedia:** Browse, search, filter, and compare all **226 units** across Ground Vehicles, Infantry & Support, Aircraft, and Naval & Coastal domains, complete with clickable historical source citations.
   - **1b. Interactive Upgrade & Retrofit Paths:** Explore chronological `1939–1945` In-Hull Retrofits, Doctrinal Next-Generation branches, Naval Refits, and Captured Trophy (*Beutepanzer*) rules across all 8 nations.
   - **1c. Interactive 226-Unit Spotting & Visual Area Demo:** Unit-centered topographic canvas rendering concentric transparent Green (`100%`) → `75%` → `50%` → `25%` → Red (`0%`) spotting rings, Detection vs. Positive Identification thresholds, buttoned-up periscopes vs. unbuttoned overlapping crew arcs, and real 2D raycasted LOS occlusion across **Desert**, **Forest**, **Normandy Bocage**, and **Urban Ruins**.
2. **Section 2 — Game Mechanics Showcase:** Interactive Standard/Veteran/Realism difficulty switcher, Shared vs. Radio-Relayed spotting, action exposure modifiers (firing, crossing open fields, ridgeline skylighting), directional armor/subsystem damage, battlefield capture/depot raids, live Air-Range & Coastal Carrier Eligibility Simulator, and the 4-stage Between-Battle Persistence Loop.
3. **Section 3 — Campaigns & Theater Atlas:** All **8 national campaigns (32 chronological battles)** with mapped land airbase distances, offshore carrier task forces, eligible coastal/riverine naval ships, clickable Orders of Battle, and clickable historical source references.

---

## Build & Static Shared-Hosting Deployment (`preview.gadgetwrangler.com/Nostalgia/`)

The portal builds to **100% static files** (no VPS, Node runtime, or `.htaccess` rewrites required).

```bash
cd portal
npm ci
npm run build
```

`npm run build` automatically runs `scripts/sync-data.mjs` to copy all 6 canonical JSON files from `../data/` into `portal/public/data/` and compiles the production bundle into `portal/dist/` with Vite `base: '/Nostalgia/'`.

Upload the contents of `portal/dist/` (`index.html`, `favicon.svg`, `assets/`, and `data/`) directly into the `/Nostalgia/` directory on `preview.gadgetwrangler.com`.
