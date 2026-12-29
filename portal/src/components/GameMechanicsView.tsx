import { useState } from 'react'
import type { PortalDatasets, VehicleOrAircraftEntry } from '../types/ww2'

interface Props {
  datasets: PortalDatasets
  onJumpToSpottingDemo: (unitId?: string) => void
  onSelectUnit: (unitId: string) => void
}

export function GameMechanicsView({ datasets, onJumpToSpottingDemo, onSelectUnit }: Props) {
  const mech = datasets.mechanics
  const [difficultyId, setDifficultyId] = useState<string>(mech.difficulty_presets[1].id)
  const [spottingModeId, setSpottingModeId] = useState<string>(
    mech.spotting_and_vision.intel_sharing_modes[0].mode_id
  )
  const [airDistKm, setAirDistKm] = useState<number>(180)
  const [isCoastal, setIsCoastal] = useState<boolean>(true)

  const selectedDiff = mech.difficulty_presets.find((d) => d.id === difficultyId) || mech.difficulty_presets[0]
  const selectedSpotMode =
    mech.spotting_and_vision.intel_sharing_modes.find((m) => m.mode_id === spottingModeId) ||
    mech.spotting_and_vision.intel_sharing_modes[0]

  const aircraftList = datasets.vehiclesAndAircraft.entries.filter(
    (e): e is VehicleOrAircraftEntry => e.domain === 'aircraft' && Boolean(e.air_operations)
  )

  const eligibleAircraft = aircraftList.filter((a) => {
    const ops = a.air_operations!
    if (ops.combat_radius_km < airDistKm) return false
    if (!isCoastal && ops.basing_capability.every((b) => b.includes('carrier') || b.includes('seaplane'))) {
      return false
    }
    return true
  })

  const carrierUnlocked = isCoastal
    ? aircraftList.filter((a) => a.air_operations?.carrier_capable)
    : []

  return (
    <div>
      <div className="section-header">
        <div>
          <span className="manual-code">FM 100-5 · SECTION II · CORE SIMULATION RULES</span>
          <h2 className="section-title">Tactical Mechanics & Battlefield Logistics</h2>
          <p className="section-subtitle">
            All parameters below are loaded directly from the canonical shared <code>ww2_game_mechanics.json</code>{' '}
            dataset used identically by the PC simulation engine and this portal.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => onJumpToSpottingDemo()}>
          Launch Interactive Spotting Demo →
        </button>
      </div>

      {/* DIFFICULTY-SCALED LOGISTICS & SPOTTING SWITCHER */}
      <div className="sheet" data-folder-tab="FILE G-4 · LOGISTICS & DIFFICULTY" style={{ marginBottom: '1.15rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <div>
            <span className="manual-code">CONFIGURABLE SIMULATION TIERS</span>
            <h3>Difficulty-Scaled Logistics, Wear & Spotting</h3>
          </div>
          <div className="segmented-group" style={{ maxWidth: '460px' }}>
            {mech.difficulty_presets.map((d) => (
              <button
                key={d.id}
                id={`mech-diff-${d.id}`}
                className={`seg-btn ${difficultyId === d.id ? 'active' : ''}`}
                onClick={() => setDifficultyId(d.id)}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>

        <div className="dossier-grid" style={{ marginBottom: 0 }}>
          <div className="dossier-block">
            <h4>Spotting & Intel Sharing</h4>
            <p style={{ margin: 0, fontSize: '0.86rem' }}>{selectedDiff.spotting_mode}</p>
          </div>
          <div className="dossier-block">
            <h4>Mid-Battle Ammunition</h4>
            <p style={{ margin: 0, fontSize: '0.86rem' }}>{selectedDiff.mid_battle_ammo}</p>
          </div>
          <div className="dossier-block">
            <h4>Mid-Battle Fuel</h4>
            <p style={{ margin: 0, fontSize: '0.86rem' }}>{selectedDiff.mid_battle_fuel}</p>
          </div>
          <div className="dossier-block">
            <h4>Mechanical Wear & Recovery</h4>
            <p style={{ margin: 0, fontSize: '0.86rem' }}>{selectedDiff.mechanical_wear}</p>
          </div>
        </div>
      </div>

      <div className="mechanics-grid">
        {/* VARIABLE SPOTTING & EXPOSURE MODIFIERS */}
        <article className="sheet" data-folder-tab="FILE G-2 · RECON & RADIO NETS">
          <span className="manual-code">INTELLIGENCE & RECONNAISSANCE</span>
          <h3>Variable Spotting & Radio-Relayed Intel</h3>
          <div className="segmented-group" style={{ margin: '0.6rem 0' }}>
            {mech.spotting_and_vision.intel_sharing_modes.map((m) => (
              <button
                key={m.mode_id}
                className={`seg-btn ${spottingModeId === m.mode_id ? 'active' : ''}`}
                onClick={() => setSpottingModeId(m.mode_id)}
              >
                {m.mode_id === 'shared_allied_spotting' ? 'Shared Spotting (Default)' : 'Radio-Relayed (Realism)'}
              </button>
            ))}
          </div>
          <p>{selectedSpotMode.description}</p>

          <table className="data-table">
            <thead>
              <tr>
                <th>Unit Action / Exposure</th>
                <th>Spotting Delta</th>
                <th>Range Mult.</th>
              </tr>
            </thead>
            <tbody>
              {mech.spotting_and_vision.action_and_terrain_exposure_modifiers.map((ex) => (
                <tr key={ex.id}>
                  <td>
                    <strong>{ex.action}</strong>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', color: ex.spotting_chance_delta_pct > 0 ? 'var(--rust)' : 'var(--olive)' }}>
                    {ex.spotting_chance_delta_pct > 0 ? `+${ex.spotting_chance_delta_pct}%` : `${ex.spotting_chance_delta_pct}%`}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{ex.effective_detection_range_multiplier}×</td>
                </tr>
              ))}
            </tbody>
          </table>

          {mech.spotting_and_vision.concealment_and_obscuration_modifiers && (
            <div style={{ marginTop: '0.9rem' }}>
              <div className="field-label" style={{ marginBottom: '0.35rem' }}>
                Concealment & Battlefield Obscuration (Reduces Spotting)
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Obscurant / Concealment</th>
                    <th>Spotting Delta</th>
                    <th>Range Mult.</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...mech.spotting_and_vision.concealment_and_obscuration_modifiers.environmental_obscurants.filter(
                      (i) => i.spotting_chance_delta_pct < 0
                    ),
                    ...mech.spotting_and_vision.concealment_and_obscuration_modifiers.localized_battlefield_plumes,
                    ...mech.spotting_and_vision.concealment_and_obscuration_modifiers.unit_concealment_modifiers,
                  ].map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.name}</strong>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--olive)' }}>
                        {item.spotting_chance_delta_pct}%
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{item.effective_detection_range_multiplier}×</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        {/* DIRECTIONAL ARMOR & SUBSYSTEM DAMAGE */}
        <article className="sheet" data-folder-tab="FILE ORD-9 · ARMOR & BALLISTICS">
          <span className="manual-code">BALLISTICS & MODULE DAMAGE (NO ARCADE HP)</span>
          <h3>Directional Armor & Granular Subsystems</h3>
          <p>
            Every shell resolves penetration against sloped line-of-sight armor thickness across six distinct hit zones—producing
            recoverable disabled hulls rather than abstract hit-point deletions.
          </p>
          <div style={{ marginBottom: '0.65rem' }}>
            <div className="field-label">Hit Locations</div>
            <div className="chip-list">
              {mech.directional_armor_and_subsystems.armor_zones.map((z) => (
                <span key={z} className="tag">
                  {z}
                </span>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: '0.75rem' }}>
            <div className="field-label">Modeled Ammunition Curves</div>
            <div className="chip-list">
              {mech.directional_armor_and_subsystems.shell_types.map((s) => (
                <span key={s} className="tag tag-ochre">
                  {s}
                </span>
              ))}
            </div>
          </div>
          {mech.directional_armor_and_subsystems.damage_states.map((ds) => (
            <div key={ds.category} style={{ marginBottom: '0.4rem', fontSize: '0.84rem' }}>
              <strong>{ds.category}:</strong> {ds.examples.join(' · ')}
            </div>
          ))}
        </article>
      </div>

      {/* ASYMMETRIC CAPTURE & AIR-RANGE CALCULATOR */}
      <div className="mechanics-grid">
        <article className="sheet" data-folder-tab="FILE G-4 · CAPTURE & DEPOT RAIDS">
          <span className="manual-code">ASYMMETRIC ECONOMIES & BEUTEPANZER</span>
          <h3>Battlefield Capture & Enemy Depot Raids</h3>
          <p>
            <strong>Field Capture:</strong> {mech.asymmetric_capture_and_logistics.battlefield_capture}
          </p>
          <p>
            <strong>Scarcer Enemy-Caliber Logistics:</strong> {mech.asymmetric_capture_and_logistics.enemy_caliber_scarcity}
          </p>
          <p style={{ marginBottom: 0 }}>
            <strong>Overrunning Enemy Bases:</strong> {mech.asymmetric_capture_and_logistics.enemy_base_depot_raids}
          </p>
          <div className="meta-note">
            Physical on-map support units (M32 TRV, FAMO, Bergepanther, GMC CCKW, Opel Blitz, Combat Medics, Bridging Engineers) must be deployed and protected during combat.
          </div>
        </article>

        <article className="sheet" data-folder-tab="FILE A-3 · AIR RANGE & CARRIERS">
          <span className="manual-code">LIVE AIR-RANGE & COASTAL CARRIER SIMULATOR</span>
          <h3>Air Support Eligibility vs. Base Distance</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center', margin: '0.6rem 0' }}>
            <div className="field-group grow">
              <label className="field-label" htmlFor="air-dist-slider">
                Nearest Friendly Land Airbase Distance: <strong>{airDistKm} km</strong>
              </label>
              <input
                id="air-dist-slider"
                type="range"
                min={15}
                max={1200}
                step={15}
                value={airDistKm}
                onChange={(e) => setAirDistKm(Number(e.target.value))}
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={isCoastal} onChange={(e) => setIsCoastal(e.target.checked)} />
              Coastal / Island Map (Offshore Carriers)
            </label>
          </div>
          <p style={{ fontSize: '0.84rem' }}>
            <strong>{eligibleAircraft.length}</strong> of {aircraftList.length} aircraft can reach a battlefield{' '}
            <code>{airDistKm} km</code> from a land base (<code>combat_radius_km &gt;= {airDistKm}</code>).
            {isCoastal
              ? ` Offshore carriers also unlock ${carrierUnlocked.length} carrier-capable airframes directly off the coast.`
              : ' Inland map: offshore carrier aircraft unavailable.'}
          </p>
          <div className="chip-list">
            {eligibleAircraft.slice(0, 10).map((a) => (
              <button key={a.id} className="tag tag-navy tag-btn" onClick={() => onSelectUnit(a.id)}>
                {a.name.split('(')[0].trim()} ({a.air_operations?.combat_radius_km} km)
              </button>
            ))}
          </div>
        </article>
      </div>

      {/* BETWEEN-BATTLE PERSISTENCE LOOP */}
      <div className="sheet" data-folder-tab="FILE S-4 · BATTALION PERSISTENCE">
        <span className="manual-code">CAMPAIGN & PERSISTENT BATTALION LIFECYCLE</span>
        <h3 style={{ marginBottom: '0.85rem' }}>Between-Battle Recovery, Repair, Upgrade & Resupply</h3>
        <div className="persistence-steps">
          {mech.between_battle_persistence.map((s) => (
            <div key={s.step} className="step-box">
              <div className="step-num">Phase 0{s.step}</div>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', margin: '0.2rem 0 0.4rem' }}>
                {s.name}
              </h4>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>{s.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
