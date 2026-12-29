# WWII 3D Tactical Battle Simulation — Game Design Outline

> [!NOTE]
> **Status:** Living design outline (`v1.9`). Grounded in six validated relational JSON datasets (shared identically by the game engine and web portal):
> - [ww2_vehicles_and_aircraft.json](file:///home/antigravity/ww2_vehicles_and_aircraft.json) (147 ground vehicles & aircraft, incl. `air_operations` combat radii, basing tiers & carrier links on all 71 aircraft)
> - [ww2_infantry_and_support_units.json](file:///home/antigravity/ww2_infantry_and_support_units.json) (38 infantry, airborne, engineering, artillery, recon, medical & logistics units + 25-item equipment cost catalog)
> - [ww2_campaigns_and_battles.json](file:///home/antigravity/ww2_campaigns_and_battles.json) (8 national campaigns / 32 chronological battles, incl. 88 mapped land airbases & offshore carrier task forces)
> - [ww2_naval_units.json](file:///home/antigravity/ww2_naval_units.json) (41 amphibious, riverine, littoral, offshore gunfire support, carrier, minesweeping & submarine units)
> - [ww2_game_mechanics.json](file:///home/antigravity/ww2_game_mechanics.json) (canonical spotting rings, multi-crew vision arcs, terrain visibility profiles, exposure modifiers, difficulty presets & armor/persistence rules)

---

## 1. Platform, Scale & Camera Perspective
- **Target Platform:** **PC** (Windows / Linux / macOS desktop) with mouse-and-keyboard tactical command controls (drag-box selection, control groups, queued waypoints, tactical minimap, camera pan/rotate/zoom, and data-driven JSON architecture).
- **Battle Scale:** **Battalion-sized** combined-arms engagements (~30–80+ vehicles, infantry squads, weapons teams, artillery batteries, and support assets per side across multi-kilometer 3D battlefields).
- **3D Top-Down Tactical Camera:**
  - Full 3D terrain with elevation, line-of-sight occlusion, destructible cover, hedgerows, rivers/bridges, urban ruins, and dynamic weather.
  - Primary gameplay runs from an elevated **top-down / angled tactical view** for battalion-level situational awareness.
  - **Perspective Zoom (No Direct Driving):** Players can smoothly zoom in and orbit down near individual tanks, squads, or combat hotspots to inspect hull-down sightlines, armor facing, and battle damage—**without** manual driving or FPS aiming control.

---

## 2. Game Modes (Player vs. AI & Online PvP)
- **Single-Player vs. AI:**
  - **8 National Campaigns (32 Chronological Battles):** Lead a persistent battalion across the historical arcs in [ww2_campaigns_and_battles.json](file:///home/antigravity/ww2_campaigns_and_battles.json) (USA, UK, USSR, Germany, Japan, Italy, France, Canada).
  - **Custom Skirmish vs. AI:** Configurable era, map, nation matchup, asymmetric budgets, and difficulty presets.
- **Online Player vs. Player (PvP):**
  - 1v1 and team battalion clashes online, using era-gated matchups (`service_years`) and asymmetric faction economies.
  - Support for standalone skirmish matches and/or linked multi-battle online operations (final PvP persistence mode TBD).

---

## 3. Detailed Combat Simulation & Ballistics
- **Commander Order System:** Issue tactical orders (*Move*, *Attack-Move*, *Hold/Ambush*, *Hull-Down/Dig-In*, *Reverse*, *Flank*, *Suppress*, *Deploy Smoke*, *Mount/Dismount*, *Bridge/Breach*, *Tow/Recover*, *Resupply*, *Evacuate*, *Call Artillery/Air Support*). Unit AI handles local pathfinding, turret tracking, and firing drills.
- **Directional Armor & Penetration Physics:**
  - **Armor Geometry:** Distinct hull front/glacis, turret front/mantlet, hull/turret sides, rear, top roof, belly floor, and open-topped fighting compartment values derived from `defensive_capability.armor_mm`, factoring in **armor slope/obliquity** (effective line-of-sight thickness).
  - **Shell Penetration Curves:** Distance- and angle-dependent ballistic penetration across ammunition types (AP, APCBC, APCR/HVAP, APDS, HEAT, HE blast/spalling, and anti-tank rockets/grenades).
- **Granular Subsystem & Crew Damage States:**
  - Hits resolve against internal modules and crew rather than simple HP bars:
    - **Mobility kills:** Blown tracks/wheels, damaged suspension, knocked-out engine or transmission.
    - **Firepower kills:** Jammed turret ring, damaged main gun barrel/breech, shattered optics.
    - **Crew & internal states:** Stunned/suppressed crew, wounded/killed crewmen (reducing reload/traverse/driving efficiency), engine fires, forced **crew bail-out** (leaving an intact recoverable hull!), or catastrophic ammunition cook-off (total hull loss—mitigated by protective traits like M4 wet stowage).
  - **Terrain & Mobility Physics:** Ground pressure, mud/snow bogging, slopes, vertical obstacles, bridge tonnage limits (e.g., 69-tonne Tiger II vs. rural wooden bridges), and amphibious capabilities (`maneuverability.terrain_capability`).
- **Variable Spotting, Crew Vision Arcs & Radio-Relayed Intelligence** (driven by [ww2_game_mechanics.json](file:///home/antigravity/ww2_game_mechanics.json)):
  - **Concentric Spotting Probability Zones:** Modeled as concentric circles centered on each unit stepping down in 25% increments—**100%** (innermost circle, transparent Green) → **75%** → **50%** → **25%** → **0%** beyond the outer ring (transparent Red, no visual spotting).
  - **Unit- & Crew-Specific Visual Areas (Detection vs. Identification):**
    - **Infantry:** Continuous **360° gapless** view area (unenclosed); detects silhouettes/movement at long open range, while positively **identifying** unit type/model only at realistic human-eye range.
    - **Scouts / Recon / Forward Observers:** Pair 360° naked-eye awareness with **binoculars/optics** that extend both detection and positive identification range along their scan arc.
    - **Tanks & Armored Vehicles (Multi-Mode & Overlapping Crew Arcs):**
      - *Buttoned-Up (Periscopes & Slits):* Vehicle-specific limited view arcs and distances (e.g., German 360° 7-periscope cupola + Zeiss TZF gun sight vs. early T-34 2-man turret narrow slits and large rear/flank blind spots).
      - *Unbuttoned (Turned Out):* Commander (and optionally hatch-exposed crew) looks outside the hatch to open a much wider 360° view and longer range, while enclosed crew (gunner, driver, bow MG) stay vehicle-constrained; **overlapping crew view arcs** reinforce spotting probability inside overlap sectors.
  - **Terrain & 3D Line-of-Sight Attenuation:** Sightlines and spotting radii scale dynamically across campaign terrains—including **Desert** (open long-range sightlines), **Forest** (dense trees cutting visibility sharply), **Normandy Bocage** (hedgerow walls blocking sightlines between fields except along lanes/gaps), and **Urban Ruins** (solid masonry blocks casting hard shadow corridors).
  - **Action & Terrain Exposure Modifiers:** Units dynamically raise or lower their detection probability based on what they do and where they position themselves:
    - **Firing Weapons:** Firing sharply spikes visual and acoustic signature (muzzle flash, propellant smoke, tracers, and gun blast dust—especially high-velocity tank/AT guns and rocket launchers), rewarding *Hold Fire / Ambush* discipline until targets enter optimal kill zones.
    - **Crossing Open Ground & Movement:** Sprinting or driving across open fields, roads, or snow vastly increases spotting range—compounded by vehicle dust clouds, track kicks, and engine exhaust plumes—compared to stationary, prone, or entrenched units in hedgerows, woods, ruins, or craters.
    - **Skylighting on Ridges:** Cresting a hill or ridgeline with open sky behind the unit's silhouette ("skylighting") applies a major detection penalty to observers below, making **military-crest / reverse-slope / hull-down** positioning and using tree-line backdrops crucial in 3D terrain.
  - **Concealment & Obscuration Modifiers (Reducing Spotting Chance):** Environmental conditions, battlefield plumes, and defensive preparations actively suppress detection and identification:
    - **Weather:** Rain and snowfall trim visibility (`-15%` / `0.78×` range), while heavy fog, blizzards, and desert sandstorms sharply collapse sightlines (`-40%` / `0.38×` range) and restrict non-radar air support.
    - **Night / Darkness:** Cuts naked-eye and optical sighting dramatically (`-50%` / `0.28×` range), making muzzle flashes, star-shell flares, searchlights, and radar decisive.
    - **Smoke Screens (Unit-Generated, Artillery & Burning Wrecks):** Tank smoke dischargers, mortar/artillery smoke shells, infantry smoke pots, destroyer/PT smoke generators, and burning hulls cast dense drifting plumes (`-85%` / `0.15×` through plume) that block visual LOS for assaults and armored recovery extractions.
    - **Drifting Dust Clouds Kicked Up by Other Units:** Columns, fast supply convoys, and shell impacts raise hanging dust clouds downwind that degrade visibility (`-25%` / `0.62×`) and obscure friendly or enemy units operating behind/inside the haze.
    - **Camouflage (Paint, Foliage & Scrim):** Terrain-matched vehicle patterns, strapped foliage, and infantry scrim break up silhouettes (`-15%` / `0.82×` range) even on the move.
    - **Camouflage Netting (Static Positions):** Overhead netting over stationary tanks, AT guns, artillery, and forward depots sharply reduces ground and aerial detection (`-30%` / `0.60×`) until the unit moves or fires repeatedly.
    - **Dug-In / Entrenched Positions:** Foxholes, slit trenches, sandbagged AT pits, and hull-down vehicle revetments lower profile silhouette (`-35%` / `0.55×`), stacking powerfully with camo netting and *Hold Fire* ambush discipline.
  - **Default Setting — Shared Allied Spotting:** Whenever *any* friendly unit spots an enemy, that contact is immediately shared and revealed to all allied units across the map.
  - **Higher / Realism Setting — Radio-Communicated Spotting:** Spotted enemies are initially known only to the observing unit (and adjacent squads within voice/visual range). Sharing contacts across the battalion—or relaying targets to artillery batteries, air support, and offshore NGFS—requires **radio communication** (vehicle radios, `SCR-300`/`No. 19`/`Torn.Fu.` infantry sets, or nearby Signals/Command teams). This naturally highlights historical radio asymmetries (e.g., all-radio U.S./late-German platoons vs. early-war radio-less French/Soviet tanks relying on signal flags or platoon command vehicles) and makes protecting Signals teams and recon radios tactically vital.

---

## 4. Physical On-Map Support & Difficulty-Scaled Logistics
- **Active Battlefield Support Units:** Players physically deploy, route, and protect support assets *during* combat:
  - **Supply Trucks & Amphibious Carriers** (GMC CCKW, Studebaker US6, Opel Blitz/Maultier, CMP, DUKW): Ferry fuel, AP/HE/artillery shells, and small-arms ammo from rear depots to forward troops and batteries; vulnerable to ambush, flanking recon, and strafing.
  - **Combat Medics & Ambulances** (Aidmen, Dodge WC-54, MedSanBat, RAMC): Stabilize and extract wounded soldiers from the field—directly increasing **veteran return-to-duty rates** between battles.
  - **Armored Recovery Vehicles** (M32 TRV, FAMO Sd.Kfz. 9, Bergepanther, REME ARVs): Tow immobilized, bailed-out, or captured hulls off contested ground under fire or smoke cover.
  - **Combat & Bridging Engineers** (U.S. Combat Engineers, *Pioniere*, Royal Engineers / Churchill AVRE, *ShISBr*, *Kōhei*): Clear minefields, breach hedgerows/bunkers, lay defensive mines, and erect Bailey/Treadway pontoon bridges under fire.
- **Coastal, Island & Riverine Naval Integration** (driven by [ww2_naval_units.json](file:///home/antigravity/ww2_naval_units.json)):
  - **On-Map Beaching & Riverine Craft** (`draft_m` ≤ 2.4 m): Physical units directly ordered in playable surf zones, estuaries, and rivers—LCVPs, LCAs, LCMs, LCTs, LSTs, *Daihatsu* barges, German *Marinefährprahm* (MFP) gun barges, and Soviet Project 1124/1125 *Bronekater* armored river gunboats ferrying tanks, infantry, and trucks onto contested shores.
  - **On-Map Littoral Combatants:** Fast shallow-water skirmishers (Elco PT boats, Fairmile D MTBs/MGBs, German S-100 *Schnellboote*, Italian MAS 500s, LCT(R) rocket craft, LCI(G) gunboats) that screen landing waves, saturate beaches with rockets/40 mm fire, or ambush enemy barges and transports.
  - **Near-Shore & Offshore Naval Gunfire Support (NGFS):** Destroyers (*Fletcher*, *Tribal*, *Kagerō*, *Narvik*), shallow-draft 15-inch monitors (*Roberts*-class), cruisers (*Cleveland*, *Baltimore*, HMS *Belfast*, *Deutschland*, *Zara*), and battleships (USS *Texas*, *Iowa*, HMS *Warspite*, *Kongō*, *Yamato*, *Littorio*, *Richelieu*) called in by Forward Observers / Shore Fire Control Parties (SFCP) to smash coastal bunkers or shatter enemy counterattacks (e.g., Normandy, Sicily/Gela, Walcheren, Guadalcanal, Okinawa).
  - **Offshore Carrier Air Support & Sea-Lane Enablers:** Fleet and escort carriers (*Essex*, *Casablanca* CVE, *Illustrious*, *Shōkaku*) project embarked fighter CAP and dive/torpedo-bomber sorties over island maps, while *Algerine*/*Auk* minesweepers clear coastal approaches and submarines (*Gato*/*Balao*, Type VIIC) conduct recon or interdict coastal resupply.
- **Air Support Range, Base Locations & Carrier Availability** (driven by `air_operations` in [ww2_vehicles_and_aircraft.json](file:///home/antigravity/ww2_vehicles_and_aircraft.json) × `air_support_environment` in [ww2_campaigns_and_battles.json](file:///home/antigravity/ww2_campaigns_and_battles.json)):
  - **Range-Gated Availability:** A battle's selectable air support pool is determined dynamically by checking `combat_radius_km >= distance_to_battlefield_km` and matching `basing_capability` (`forward_grass_strip`, `improved_airfield`, `heavy_bomber_airbase`, `seaplane_base`, `fleet_carrier_task_force`, `escort_carrier_group`) against each active friendly base.
  - **Distance-Driven Tempo & Loiter Time:** Closer forward strips (e.g., Normandy ALGs at 15–30 km, Henderson Field at 5 km, Volga east-bank strips at 35 km) yield rapid call-in response, short rearming turnarounds, and full on-station loiter time; distant bases near max radius (e.g., Japanese A6M Zeros flying 1,040 km from Rabaul to Guadalcanal, or heavy bombers flying 350–410 km from UK bases) incur longer transit delays and sharply reduced loiter windows.
  - **Coastal & Island Carrier Unlocks:** When a map has `coastal_or_island_access: true` and an active offshore carrier task force, `carrier_capable` aircraft (F4F/FM-2 Wildcat, F6F Hellcat, F4U Corsair, SBD Dauntless, TBF/TBM Avenger, Fairey Swordfish, A6M Zero, D3A Val, B5N Kate) become available directly from offshore fleet/escort carriers—unlocking responsive close air support even when land airfields are distant or uncaptured (e.g., Okinawa, Guadalcanal, Sicily, Operation Compass). Inland maps restrict air support strictly to land airbases.
- **Difficulty-Scaled Logistics, Wear & Spotting Settings** *(individual toggles also configurable)*:

| Difficulty Tier | Spotting & Intel Sharing | Mid-Battle Ammunition | Mid-Battle Fuel | Mechanical Wear & Breakdowns |
| :--- | :--- | :--- | :--- | :--- |
| **Standard / Commander** | **Shared Spotting (Default):** Any friendly unit spotting an enemy reveals it to all allied units immediately | Generous reserves; only heavy artillery/rockets require resupply | Tracked between battles only | Cosmetic/minimal; repairs only from combat damage |
| **Veteran / Tactical** | **Shared or Hybrid (Toggleable):** Shared spotting by default, or optional radio-relay delay for indirect artillery/offshore targets | Full shell-type tracking (AP/HE/smoke); on-map supply trucks required for sustained fire | Active mid-battle fuel burn on vehicles; tankers/trucks needed on long engagements | Moderate wear on long off-road pushes; recoverable via field repairs |
| **Realism / Ironman** | **Radio-Communicated Spotting:** Contacts stay local until relayed over radio nets (vehicle radios, Signals teams, officers); radio-less units must rely on local LOS/visuals | Strict round-by-round supply (rare HVAP/APDS/Panzerfaust rationing); supply convoys critical | Realistic wartime range & high burn on heavy tanks (e.g., Char B1 bis, Tiger II) | Historical reliability & strain modeled (e.g., Panther/Tiger final-drive failures, bogging in mud), requiring active recovery vehicles |

---

## 5. Faction-Specific Asymmetric Economies & Battlefield Capture
- **Asymmetric National Economies:** Rather than homogenizing factions into identical mirrored rosters, each nation retains its historical economic and doctrinal identity (driven by native unit costs and TO&E profiles):
  - **United States:** Deep logistics, abundant motorization, rapid FM-radio/FDC massed artillery, reliable standardized medium armor, strong tactical air support, high medical return-to-duty.
  - **Soviet Union:** Low-cost mass-produced armor (T-34, SU-76M, IS-2/ISU-152) and SMG shock squads, lean rear tail, massive rocket/artillery saturation, armored *ShISBr* assault sappers.
  - **Germany:** Expensive, high-lethality heavy armor (Panther, Tiger I/II, Jagdpanther) and elite automatic/anti-tank infantry (MG 42, StG 44, PaK 40, 8.8 cm FlaK), constrained by higher unit cost, scarcer fuel/trucks, and complex heavy-tank recovery.
  - **United Kingdom & Commonwealth (incl. Canada):** 100%-motorized logistics (CMP/Bedford), rapid-fire 25-pdr & 17-pdr artillery, specialized engineering armor (Churchill AVRE, Sexton SPG), strong REME recovery.
  - **Japan, Italy & France:** Distinct asymmetric playstyles—austere jungle/night/fortress defense & light mobility (Japan), agile low-cost desert assault guns & recon (Italy), and heavy 1940 armor transitioning to Free French Allied mechanization (France).
- **Capture & Field Enemy Equipment (*Beutepanzer*, Trophy Weapons & Depot Raids):**
  - Abandoned, bailed-out, or immobilized enemy vehicles recovered by the player's recovery teams (or held on a captured field) can be **repaired and fielded** in subsequent battles alongside captured infantry weapons (e.g., Soviet PPSh-41s, German Panzerfausts/PaK 40s, captured Shermans/T-34s/Panthers).
  - **Scarce Enemy-Caliber Logistics:** Maintaining captured enemy equipment draws from **scarcer, costlier enemy-caliber ammunition and spare-parts pools**, making trophy vehicles and weapons high-value wildcards rather than effortless replacements for native production.
  - **Capturing Supplies at Enemy Bases & Depots:** Players can offset that scarcity by **overrunning enemy bases, forward supply dumps, and logistics convoys** during battles to seize enemy-caliber shells, spare parts, fuel, and weapons caches directly for their persistent force.

---

## 6. Between-Battle Persistence Loop
1. **Recover:** Tally surviving hulls, vehicles towed off-map by recovery teams during combat, and wrecks/enemy hulls left on ground controlled at battle's end.
2. **Repair:** Spend nation-specific funds, spare parts (native or salvaged enemy parts), and turnaround time to repair subsystem damage (tracks, engines, guns, turrets) on friendly and captured hulls.
3. **Upgrade:** Retrofit surviving hulls and infantry squads as `service_years` progress (e.g., M4 75 mm → 76 mm / HVSS; Panzer IV short → Ausf. H + *Schürzen*; rifle squads upgrading to BARs, Bazookas, StG 44s, or Panzerfausts).
4. **Resupply & Reinforce:** Restock specific shell types (combining native supply with captured enemy-base caches), fuel, demolition stores, and manpower—blending **recovered wounded veterans** (saved by on-map medics) with newly trained replacements.

---

## 7. Remaining Open Gameplay Questions

1. **Time Flow (PvE vs. Online PvP):**
   - Continuous real-time in Online PvP (with optional free tactical pause in Single-Player vs. AI)?
   - Simultaneous turn-based ("WeGo": plan orders for 30–60s, then watch the 3D resolution simultaneously)?
   - Or classic turn-based?
2. **Online PvP Progression:**
   - Standalone one-off battalion battles, **multi-battle persistent online operations** (carrying recovered/captured units across 3–5 linked games), or both?
3. **Aircraft Handling:**
   - **Off-map tactical call-ins** (recon flyovers, bombing/strafing runs, paratroop drops, air-supply/medevac purchased per sortie/mission) or **physically persistent air units** loitering/dogfighting above the 3D battlefield?
4. **Order Execution Delay:**
   - Separate from radio-relayed spotting, should player *orders* execute immediately across all settings, or also incur a realistic **command/radio delay** on higher difficulty tiers when units are out of radio/officer contact?
5. **Target PC Engine, Visual Style & v1.0 Scope:**
   - Preferred engine (**Godot 4**, **Unity**, **Unreal Engine 5**, or a browser/Three.js prototype first)?
   - Visual direction (gritty photorealistic WWII vs. clean readable stylized 3D)?
   - Initial v1.0 vertical slice (e.g., 2 nations + 1 campaign/skirmish map first before scaling to all 8 nations)?
