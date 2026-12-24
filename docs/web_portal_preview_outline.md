# WWII 3D Tactical Battle Simulation — Web Portal Preview Outline (`v2.1` — Ready to Scaffold)

> [!NOTE]
> **Deployment Target:** `https://preview.gadgetwrangler.com/Nostalgia/` (static modular web build configured with base path `/Nostalgia/` so every route, stylesheet, and JSON fetch resolves cleanly inside the subdirectory).
> **Visual Aesthetic:** **Archival Field Manual / Topographic Map** — warm archival parchment surfaces, sepia/charcoal ink typography, subtle topographic contour elevation lines, classic military field-manual callout boxes, tabular monospace specs, and muted olive/ochre/slate tactical accents.
> **Single Source of Truth (Shared by Both Web Portal & Game Engine — 226/226 Units with Per-Unit `vision_profile`):**
> - [ww2_vehicles_and_aircraft.json](file:///home/antigravity/ww2_vehicles_and_aircraft.json) (`v1.3.0` — 76 ground vehicles & 71 aircraft, 100% `vision_profile` + `air_operations` coverage)
> - [ww2_infantry_and_support_units.json](file:///home/antigravity/ww2_infantry_and_support_units.json) (`v1.1.0` — 38 infantry/support profiles + 25 equipment cost entries, 100% `vision_profile` coverage)
> - [ww2_naval_units.json](file:///home/antigravity/ww2_naval_units.json) (`v1.1.0` — 41 coastal, riverine, amphibious, NGFS, carrier & submarine units, 100% `vision_profile` coverage)
> - [ww2_campaigns_and_battles.json](file:///home/antigravity/ww2_campaigns_and_battles.json) (`v1.1.0` — 8 national campaigns / 32 battles incl. 88 mapped airbases & offshore carrier task forces)
> - [ww2_game_mechanics.json](file:///home/antigravity/ww2_game_mechanics.json) (`v1.1.0` — concentric spotting rings, 35 vision classes across all 226 units, 4 terrain visibility presets, exposure modifiers, difficulty presets & armor/persistence rules)
> - `ww2_upgrade_paths.json` *(generated during scaffolding)* — validated era-gated (`1939–1945`) retrofit & doctrinal upgrade trees across all 8 nations
> - Design reference: [ww2_battle_sim_design_outline.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/da1aacfa-c85f-4920-a25e-0601ee8ae34b/ww2_battle_sim_design_outline.md) (`v1.8`)

---

## Portal Information Architecture & Scaffolding Layout

```mermaid
flowchart TD
    Hero["Field Manual Title Sheet & Tactical Overview"]
    Hero --> S1["1. Unit Information"]
    Hero --> S2["2. Game Mechanics"]
    Hero --> S3["3. Campaigns & Theater Atlas"]

    S1 --> S1A["1a. Multi-Domain Unit Encyclopedia"]
    S1 --> S1B["1b. Interactive Upgrade & Retrofit Paths"]
    S1 --> S1C["1c. Spotting & Visual Area Interactive Demo"]
    S1A --> Dossier["Unit Dossier & Side-by-Side Compare"]
    S1B --> Dossier
    S1C -.->|Reads Canonical Profiles| MechData["ww2_game_mechanics.json"]

    S2 --> M1["Combat, Armor & Subsystems"]
    S2 --> M2["Spotting Rings, Vision Arcs & Radio Nets"]
    S2 --> M3["Difficulty-Scaled Logistics & Support"]
    S2 --> M4["Asymmetric Economies & Enemy Capture"]
    S2 --> M5["Naval, Coastal & Air-Range Systems"]
    S2 --> M6["Between-Battle Persistence Loop"]

    S3 --> C1["8 National Campaign Tracks"]
    C1 --> C2["32 Battle Briefings (OOB, Airbases & Carriers)"]
    C2 -.->|Cross-Links| Dossier
```

### Target Project Structure (for `preview.gadgetwrangler.com/Nostalgia/`)
- Modular **Vite + TypeScript** (or lightweight vanilla TS/CSS) static site built with `base: '/Nostalgia/'` so running `npm run build` produces a drop-in `dist/` folder ready to upload directly into `/Nostalgia/`.
- **Canonical Shared Data Pipeline:** The portal loads the exact six canonical `ww2_*.json` files from a shared `data/` directory (symlinked/copied at build time from the master datasets without mutating schemas), guaranteeing 100% parity between the web portal and the future PC game engine.

### Visual System — Archival Field Manual / Topographic Map
- **Palette:** Warm field-manual parchment (`#F4EFE2` / `#EAE2CE`), aged map-board cream (`#FAF7F0`), charcoal/sepia ink (`#25201A` / `#4A4236`), contour-line sepia rules (`#C8BCA4`), olive-drab active tabs (`#4B5939`), ordnance rust highlights (`#9E3A26`), and crisp transparent Green → Red spotting probability overlays.
- **Typography:** Classic editorial serif / military manual display headers (e.g., *Special Elite* / *Libre Baskerville* / *IBM Plex Serif*), clean readable body sans, and tabular monospace (*IBM Plex Mono*) for armor millimeters, penetration, ranges, coordinates, and wartime currency costs.
- **Map Craft:** Subtle SVG topographic contour lines, compass rose scale markers, grid-square coordinate labels (`A1–F6`), and stamped manual classification tags (*FIELD MANUAL — BATTALION OPERATIONS*).

---

## Section 1: Unit Information

### 1a. Multi-Domain Unit Encyclopedia (Browse, Filter & Compare)
- **Four Domain Tabs:**
  1. **Ground Vehicles (76):** Light/Medium/Heavy Tanks, Tank Destroyers, SPGs, Recon/Armored Cars, Half-Tracks, Supply Trucks, Amphibious Carriers, and Armored Recovery Vehicles.
  2. **Infantry & Support Units (38 + 25 Equipment Items):** Line & Mechanized Infantry, Airborne/Amphibious/Elite Assault, Combat & Bridging Engineers, Heavy Weapons/AT/Artillery, Recon/Sniper/Signals, and Medical/Logistics/Maintenance, plus an expandable **Small-Arms & Equipment Cost Catalog**.
  3. **Aircraft (71):** Fighters, Bombers & Attack Aircraft, Transport/Patrol/Liaison—displaying `combat_radius_km`, nominal loiter time, runway basing tiers (`forward_grass_strip` → `heavy_bomber_airbase`), and **Carrier-Capable** badges.
  4. **Naval & Coastal Units (41):** Grouped by tactical deployment tier (**On-Map Beaching & Riverine Craft**, **On-Map Littoral Combatants**, **Near-Shore Escorts/Monitors**, **Offshore NGFS Cruisers & Battleships**, **Offshore Aircraft Carriers**, **Minesweepers & Submarines**).
- **Controls:** Filter by **Nation (8)**, **Category/Role**, **Service Year (`1939–1945`)**, **Carrier-Capable / Amphibious / On-Map** tags, instant search, and a **Side-by-Side 2-Unit Comparison Drawer**.
- **Unit Dossier Panel:** Full archival spec sheet (`service_years`, `variants`, `fronts_deployed`, verified wartime `unit_cost` + citations, armament/capacity, directional armor, maneuverability/draft/air operations, and clickable cross-links to compatible carriers/vehicles and campaign battles).

### 1b. Interactive Upgrade & Retrofit Paths (`ww2_upgrade_paths.json`)
- **Nation & Branch Selector:** Browse chronological `1939 → 1945` trees for all 8 nations across **Armor & Vehicles**, **Infantry & Support**, **Aircraft**, and **Naval Refits**.
- **Three Visually Distinct Upgrade Tracks:**
  1. **In-Hull Field Retrofits** *(solid ink arrows)*: Upgrading surviving battalion hulls between battles (e.g., `M4 (75 mm)` → `M4A3(76)W` → `M4A3E8 HVSS`; `Panzer IV D/F1` → `F2/G` → `H/J + Schürzen`; `T-34-76 (No Radio)` → `T-34-76 (1943 + Radio)` → `T-34-85`; `Churchill Mk III/IV` → `Mk VII` / `AVRE`; `Type 97 Chi-Ha` → `Shinhoto Chi-Ha`).
  2. **Doctrinal Next-Generation Branches** *(dashed tactical arrows)*: Role replacements (`M3 Stuart` → `M5` → `M24 Chaffee`; `M10` → `M18` / `M36`; `KV-1` → `IS-2` / `ISU-152`; `Tiger I` → `Tiger II`).
  3. **Infantry Modernization & Trophy (*Beutepanzer*) Track:** Early-war Rifle Squad → Mid-war AT/Automatic additions (BAR, Bazooka, PIAT, Panzerfaust) → Late-war Assault Squad (`StG 44`, `PPSh-41`, flamethrowers), plus a captured-equipment callout showing scarce enemy-caliber logistics.
- **Interactive Node Inspection:** Clicking a node highlights prerequisites/successors, displays unlock year & stat deltas (`+armor`, `+gun`, `+radio`), and opens the full Unit Dossier.

### 1c. Interactive Spotting & Visual Area Demo *(Powered by `ww2_game_mechanics.json`)*
A dedicated interactive **Topographic Field-of-View & Spotting Sandbox** right inside Section 1 (and also jumpable from individual Unit Dossiers):

- **Unit-Centered Topographic Canvas:**
  - Places the selected unit icon in the **exact center** of a scaled topographic map canvas (with compass bearings, meter scale ticks, and rotatable unit/turret heading).
- **Concentric Spotting Probability Circles (Green `100%` → Red `0%`):**
  - Renders 5 concentric transparent color bands stepping down cleanly by **25% per ring**:
    - **Innermost Circle (`100%`):** Transparent Green (`rgba(46, 139, 87, 0.34)`) — guaranteed spotting within unobstructed line of sight.
    - **2nd Band (`75%`):** Transparent Yellow-Green (`rgba(124, 179, 66, 0.28)`).
    - **3rd Band (`50%`):** Transparent Amber (`rgba(249, 168, 37, 0.24)`).
    - **4th Band (`25%`):** Transparent Orange-Red (`rgba(239, 108, 0, 0.20)`).
    - **Outside `25%` Ring (`0%`):** Transparent Red (`rgba(198, 40, 40, 0.14)`) — beyond visual spotting range (also tints tank blind-spot gaps outside active crew arcs).
- **Full 226-Unit Dynamic Selector + Quick-Pick Archetypes (All 4 Domains & 35 Vision Classes):**
  - Users can pick **any unit in the entire portal** (or click *"Inspect Spotting Demo"* directly from any Unit Dossier!)—the visualizer reads `unit.vision_profile` dynamically with zero hardcoded exceptions:
  1. **Infantry, Scouts & Heavy Weapons (38):** 360° gapless human-eye view area (outer Detection vs. inner positive Identification ring) + directional binocular/sniper/FO optic cones on scouts, snipers, and artillery batteries.
  2. **Tanks, Tank Destroyers & Casemates (41):** Toggle **Buttoned Up (Periscopes & Slits)** vs. **Unbuttoned (Turned Out)** across 1-man turrets (Char B1/R35), 2-man turrets (early T-34-76 with rear blind spots), 3-man cupolas (Sherman, Panther/Tiger Zeiss optics), open-top TDs (M10/M18/M36), and casemate assault guns (StuG III/Hetzer/Jagdpanther)—showing overlapping multi-crew arcs (`+15%` to `+30%` overlap bonus) and independent turret rotation.
  3. **Trucks, Half-Tracks, Jeeps, Armored Cars, SPGs & Recovery/Amphibious Vehicles (35):** Soft-skinned cargo trucks (`GMC CCKW`, `Opel Blitz`, `CMP`, `ZIS-5`) contrasting **Cab-Only** (`200°` front/sides with a `160°` rear canvas-bed blind spot) vs. **Rear Air-Guard Spotter**; half-tracks (`M3`, `Sd.Kfz. 251/250`) contrasting **Open-Top Patrol** vs. **Armored Cab Shutters Closed**; open **Jeeps/Motorcycles** (`360°` unenclosed); **Armored Cars** (including dual front+rear drivers on `Sd.Kfz. 234 Puma` & `AB 41`).
  4. **Aircraft (71):** Bubble-canopy vs. razorback single-seat fighters (`310°` vs. `240°`), twin-engine radar night fighters (`P-61`, `Beaufighter`, `Bf 110`), multi-crew bombers with overlapping nose/waist/tail arcs (`B-17`, `Lancaster`), maritime patrol radar flying boats (`PBY`, `Sunderland`), transports (`195°` cockpit with aft blind spot), and 360° greenhouse artillery spotters (`L-4 Grasshopper`, `Fi 156 Storch`, `Sikorsky R-4`).
  5. **Naval & Coastal Craft (41):** Beaching landing craft (`LCVP`, `LCM`, `LCA`, `Daihatsu` with raised-bow-ramp occlusion vs. `LST`/`LCT`/`MFP` elevated bridge), Soviet `Bronekater` river gunboat (buttoned-up T-34 turrets vs. unbuttoned watch), radar-equipped PT/MTB/S-Boot raiders, NGFS destroyers/cruisers/battleships/carriers, and submarines (`Gato`, `Type VIIC`) toggling **Surfaced Bridge Watch** vs. **Submerged Periscope Depth & Hydrophones**.
- **4 User-Selectable Campaign Terrains** *(grounded in `ww2_campaigns_and_battles.json`)*:
  1. **Desert (Open Plains)** *(North Africa: Compass, Gazala, El Alamein, Bir el Gubi, Bir Hakeim)* — wide unobstructed sightlines (`1.0×` range).
  2. **Forest (Dense Woodland)** *(Bastogne, Smolensk, Bagration, Sedan)* — clustered tree trunks casting shadow rays and sharply cutting spotting range (`0.42×`).
  3. **Normandy Bocage (Hedgerows & Sunken Lanes)** *(Normandy Beachhead, Cobra/Mortain, Villers-Bocage, Juno/Caen)* — earthen hedgerow walls casting sharp field-boundary LOS blocks while leaving sunken lanes and gate gaps open (`0.62×`).
  4. **Urban Ruins (Shattered Buildings & Streets)** *(Stalingrad, Ortona, Berlin, Kharkov, Monte Cassino)* — solid masonry ruins casting deep blind shadows with long street firing corridors (`0.48×`).
- **Interactive Target Probe & Exposure Toggles:**
  - Hover or drag a test **Enemy Contact Marker** anywhere on the map to read live calculated **Distance (m)**, **Active Crew Observers**, **Spotting Probability (%)**, **Detection vs. Identification status**, and **LOS Blocked / Clear**.
  - Toggle enemy action modifiers (**Stationary in Cover**, **Crossing Open Field**, **Skylighting on Ridge**, **Firing Small Arms**, **Firing Main Gun**) to watch effective spotting probability react live!

---

## Section 2: Game Mechanics Showcase

All cards and interactive widgets read directly from [ww2_game_mechanics.json](file:///home/antigravity/ww2_game_mechanics.json):

1. **3D Top-Down Command & Perspective Zoom (PC — PvE & Online PvP):** Order-based battalion command with close-up orbit camera (no direct driving).
2. **Directional Armor, Penetration & Subsystem Damage:** Visual diagram of sloped armor zones, shell penetration curves, and non-HP subsystem damage (blown tracks, jammed turret, engine fire, bailed-out recoverable hulls vs. ammo cook-off).
3. **Spotting Rings, Crew Vision & Variable Radio Nets:** Summarizes the `100% → 0%` concentric spotting rings, exposure modifiers, and interactive comparison between **Shared Allied Spotting (Standard)** vs. **Radio-Communicated Spotting (Realism)**—with a direct button to open the live Spotting Demo in Section 1c.
4. **Difficulty-Scaled Logistics & Physical On-Map Support:** Live **Standard / Veteran / Realism** preset switcher dynamically displaying Spotting, Ammo, Fuel, and Mechanical Wear rules alongside on-map Supply Trucks, Medics, Recovery Vehicles (`M32 TRV`, `FAMO`, `Bergepanther`), and Bridging Engineers.
5. **Asymmetric National Economies, Battlefield Capture & Depot Raids:** Faction doctrine breakdown + *Beutepanzer* capture cycle (scarce enemy-caliber ammo/parts offset by raiding enemy supply dumps).
6. **Coastal, Naval & Air-Range Support:** Explains on-map landing craft/river gunboats vs. offshore NGFS/carriers and includes a live **Air-Range & Base Distance Visualizer** driven by `combat_radius_km` vs. campaign airbase distances.
7. **Between-Battle Persistence Loop:** Clean 4-stage flow (**Recover → Repair → Upgrade → Resupply & Reinforce**).

---

## Section 3: Campaigns & Theater Atlas

- **8 National Campaign Tracks / 32 Chronological Battles:** Filterable by **Nation (8)**, **Theater** (Western Europe, Eastern Front, Mediterranean/North Africa, Pacific & Burma), and **Environment** (Inland, River Crossing, Coastal/Amphibious, Island).
- **Interactive Battle Briefing Sheet (Field-Manual Style):**
  - Operational metadata (dates, location, opponent, terrain/weather, historical summary, objectives, between-battle logistics hooks).
  - **Air Support & Base Proximity Panel:** Displays every friendly & enemy land airbase and offshore carrier task force from `air_support_environment` (`distance_to_battlefield_km`, `base_type`, carrier deck unlocks, weather/air superiority notes, and clickable `available_aircraft_ids`).
  - **Coastal / Riverine Naval Support Panel:** Automatically lists eligible ships from [ww2_naval_units.json](file:///home/antigravity/ww2_naval_units.json) for coastal, island, and river battles.
  - **Featured Order of Battle (OOB):** Clickable player and enemy vehicle, aircraft, and infantry cards linking straight into their Unit Dossiers and Spotting Demo in Section 1.

---

## Ready to Scaffold
Once you approve this finalized outline (`v2.0`), the next build steps will be:
1. Generate and cross-validate **`/home/antigravity/ww2_upgrade_paths.json`** (shared by both game & web portal).
2. Scaffold the Archival Field Manual / Topographic Map web portal configured for **`preview.gadgetwrangler.com/Nostalgia/`** (base path `/Nostalgia/`), wired directly to all six canonical `ww2_*.json` datasets—including the full interactive **Spotting & Visual Area Demo** (`100%` Green → `0%` Red concentric rings, multi-crew buttoned-up vs. unbuttoned arcs, and Desert / Forest / Normandy Bocage / Urban Ruins terrain switching).
3. Verify the production build (`npm run build`) and visually test every tab and interactive demo.
