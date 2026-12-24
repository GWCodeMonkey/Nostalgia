import type {
  InfantrySupportUnit,
  NavalUnit,
  PortalDatasets,
  PortalUnit,
  VehicleOrAircraftEntry,
} from '../types/ww2'

interface Props {
  unit: PortalUnit
  datasets: PortalDatasets
  isCompared: boolean
  onClose: () => void
  onSelectUnit: (unitId: string) => void
  onToggleCompare: (unitId: string) => void
  onOpenSpottingDemo: (unitId: string) => void
  onJumpToBattle: (battleId: string) => void
}

export function UnitDossierModal({
  unit,
  datasets,
  isCompared,
  onClose,
  onSelectUnit,
  onToggleCompare,
  onOpenSpottingDemo,
  onJumpToBattle,
}: Props) {
  const isVehicleOrAir = unit.domain === 'ground' || unit.domain === 'aircraft'
  const isInfantry = unit.domain === 'infantry'
  const isNaval = unit.domain === 'naval'

  const vRaw = isVehicleOrAir ? (unit.raw as VehicleOrAircraftEntry) : null
  const iRaw = isInfantry ? (unit.raw as InfantrySupportUnit) : null
  const nRaw = isNaval ? (unit.raw as NavalUnit) : null

  // Find all campaign battles referencing this unit
  const linkedBattles = datasets.campaigns.campaigns.flatMap((c) =>
    c.battles.filter(
      (b) =>
        b.featured_player_vehicle_ids.includes(unit.id) ||
        b.featured_enemy_vehicle_ids.includes(unit.id) ||
        b.featured_player_unit_ids.includes(unit.id) ||
        b.featured_enemy_unit_ids.includes(unit.id) ||
        (nRaw && nRaw.applicable_campaign_battle_ids.includes(b.id)) ||
        b.air_support_environment.player_air_bases.some((ab) => ab.available_aircraft_ids.includes(unit.id)) ||
        b.air_support_environment.enemy_air_bases.some((ab) => ab.available_aircraft_ids.includes(unit.id))
    )
  )

  const assocIds: string[] = [
    ...(vRaw?.air_operations?.compatible_carrier_ids ?? []),
    ...(iRaw?.organization?.associated_vehicle_ids ?? []),
    ...(nRaw?.associated_aircraft_or_vehicle_ids ?? []),
  ].filter((id) => datasets.unitsById.has(id))

  const sourceIds: string[] = vRaw?.source_ids ?? iRaw?.source_ids ?? nRaw?.source_ids ?? []

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-unit-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="manual-code">
              UNIT DOSSIER · {unit.origin_nation.toUpperCase()} · {unit.domain.toUpperCase()}
            </span>
            <h2 id="dossier-unit-title" style={{ fontSize: '1.45rem' }}>
              {unit.name}
            </h2>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              {unit.category} — {unit.role}
            </p>
            <div className="chip-list" style={{ marginTop: '0.5rem' }}>
              <span className="tag tag-olive">Service: {unit.service_display}</span>
              <span className="tag tag-ochre">Cost: {unit.cost_display}</span>
              <span className={`tag ${unit.vision_profile.has_radio ? 'tag-navy' : 'tag-rust'}`}>
                {unit.vision_profile.has_radio ? 'Radio Equipped' : 'No Standard Radio'}
              </span>
              {unit.carrier_capable && <span className="tag tag-navy">Carrier Capable</span>}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-end' }}>
            <button id="dossier-close-btn" className="btn btn-sm" onClick={onClose}>
              Close ×
            </button>
            <button
              id="dossier-spotting-btn"
              className="btn btn-primary btn-sm"
              onClick={() => {
                onClose()
                onOpenSpottingDemo(unit.id)
              }}
            >
              Inspect Spotting Demo →
            </button>
            <button
              id="dossier-compare-btn"
              className={`btn btn-sm ${isCompared ? 'btn-rust' : ''}`}
              onClick={() => onToggleCompare(unit.id)}
            >
              {isCompared ? 'Remove from Compare' : 'Pin to Compare'}
            </button>
          </div>
        </div>

        <div className="dossier-grid">
          {/* ARMAMENT / EQUIPMENT */}
          <div className="dossier-block">
            <h4>Armament & Ordnance</h4>
            {vRaw && (
              <ul className="dossier-list">
                {vRaw.armament.primary.map((a, i) => (
                  <li key={i}>
                    <strong>Primary:</strong> {a}
                  </li>
                ))}
                {vRaw.armament.secondary_or_defensive.map((a, i) => (
                  <li key={`s-${i}`}>{a}</li>
                ))}
                {vRaw.armament.notes && <li style={{ marginTop: '0.3rem', fontStyle: 'italic' }}>{vRaw.armament.notes}</li>}
              </ul>
            )}
            {iRaw && (
              <ul className="dossier-list">
                {(iRaw.equipment_and_costs.standard_weapons_and_gear ?? []).map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
            {nRaw && (
              <ul className="dossier-list">
                {nRaw.armament.primary.map((a, i) => (
                  <li key={i}>
                    <strong>Primary:</strong> {a}
                  </li>
                ))}
                {nRaw.armament.secondary_or_defensive.map((a, i) => (
                  <li key={`ns-${i}`}>{a}</li>
                ))}
                {nRaw.armament.ordnance_or_capacity.map((c, i) => (
                  <li key={`nc-${i}`}>
                    <strong>Capacity:</strong> {c}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* DEFENSE / CAPABILITIES */}
          <div className="dossier-block">
            <h4>{iRaw ? 'Organization & Capabilities' : 'Protection & Armor'}</h4>
            {vRaw && (
              <>
                <p style={{ margin: '0 0 0.45rem', fontSize: '0.84rem' }}>
                  <strong>Armor ({unit.armor_display}):</strong> {vRaw.defensive_capability.armor_mm.summary}
                </p>
                <ul className="dossier-list">
                  {vRaw.defensive_capability.protective_features.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </>
            )}
            {iRaw && (
              <>
                <p style={{ margin: '0 0 0.4rem', fontSize: '0.84rem' }}>
                  <strong>Structure:</strong> {iRaw.organization.unit_size || ''} ({iRaw.organization.personnel_count || ''})
                </p>
                <ul className="dossier-list">
                  {(iRaw.capabilities.strengths ?? []).slice(0, 4).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                  {(iRaw.capabilities.limitations ?? []).slice(0, 2).map((l, i) => (
                    <li key={`l-${i}`} style={{ color: 'var(--rust)' }}>
                      Limit: {l}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {nRaw && (
              <>
                <p style={{ margin: '0 0 0.45rem', fontSize: '0.84rem' }}>
                  <strong>Armor ({unit.armor_display}):</strong> {nRaw.defensive_capability.armor_mm.summary}
                </p>
                <ul className="dossier-list">
                  {nRaw.defensive_capability.protective_features.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* MOBILITY / AIR OPS / NAVAL DRAFT */}
          <div className="dossier-block">
            <h4>{vRaw?.air_operations ? 'Flight, Range & Basing' : nRaw ? 'Speed, Draft & Coastal Role' : 'Mobility & Training'}</h4>
            {vRaw && (
              <ul className="dossier-list">
                <li>
                  <strong>Max Speed:</strong> {unit.speed_display}{' '}
                  {vRaw.maneuverability.max_speed_details ? `(${vRaw.maneuverability.max_speed_details})` : ''}
                </li>
                <li>
                  <strong>Operational Range:</strong> {vRaw.maneuverability.operational_range_km ?? 'N/A'} km
                </li>
                {vRaw.air_operations && (
                  <>
                    <li>
                      <strong>Tactical Combat Radius:</strong> {vRaw.air_operations.combat_radius_km} km (loiter{' '}
                      {vRaw.air_operations.nominal_loiter_time_min} min)
                    </li>
                    <li>
                      <strong>Runway / Basing:</strong> {vRaw.air_operations.basing_capability.join(', ')}
                    </li>
                  </>
                )}
                {!vRaw.air_operations &&
                  vRaw.maneuverability.terrain_capability &&
                  Object.entries(vRaw.maneuverability.terrain_capability)
                    .slice(0, 3)
                    .map(([k, val]) => (
                      <li key={k}>
                        <strong>
                          {k
                            .replace(/_/g, ' ')
                            .replace(/\b\w/g, (ch) => ch.toUpperCase())}
                          :
                        </strong>{' '}
                        {val}
                      </li>
                    ))}
              </ul>
            )}
            {iRaw && (
              <ul className="dossier-list">
                {iRaw.training.duration_weeks && (
                  <li>
                    <strong>Training Duration:</strong> {iRaw.training.duration_weeks} weeks
                  </li>
                )}
                {iRaw.training.curriculum_and_notes && <li>{iRaw.training.curriculum_and_notes}</li>}
                {iRaw.organization.structure_notes && <li>{iRaw.organization.structure_notes}</li>}
              </ul>
            )}
            {nRaw && (
              <ul className="dossier-list">
                <li>
                  <strong>Speed:</strong> {unit.speed_display}
                </li>
                <li>
                  <strong>Displacement:</strong> {nRaw.maneuverability.displacement_tonnes.toLocaleString()} tonnes
                </li>
                <li>
                  <strong>Draft:</strong> {nRaw.maneuverability.coastal_and_terrain_capability.draft_m} m —{' '}
                  {nRaw.maneuverability.coastal_and_terrain_capability.water_depth_and_beaching_class}
                </li>
                <li>
                  <strong>Battlefield Tier:</strong> {nRaw.tactical_deployment_tier.replace(/_/g, ' ')}
                </li>
              </ul>
            )}
          </div>
        </div>

        {/* VISION PROFILE SUMMARY */}
        <div className="dossier-block" style={{ marginBottom: '0.9rem' }}>
          <h4>Spotting & Crew Vision Profile ({unit.vision_profile.vision_class.replace(/_/g, ' ')})</h4>
          <p style={{ margin: '0 0 0.45rem', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            {unit.vision_profile.summary}
          </p>
          <p style={{ margin: '0 0 0.5rem', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
            <strong>Radio Net:</strong> {unit.vision_profile.radio_notes}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.55rem' }}>
            {unit.vision_profile.modes.map((m) => (
              <div
                key={m.mode_id}
                style={{
                  background: 'var(--bg-sheet)',
                  border: '1px solid var(--rule-hairline)',
                  padding: '0.55rem',
                  borderRadius: '3px',
                }}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', fontWeight: 600 }}>
                  Mode: {m.label}
                </div>
                <ul className="dossier-list" style={{ marginTop: '0.25rem', fontSize: '0.78rem' }}>
                  {m.crew_arcs.map((a, idx) => (
                    <li key={idx}>
                      <strong>{a.crew_position}:</strong> {a.arc_width_deg}° arc · {a.max_detection_range_m} m detect /{' '}
                      {a.max_identification_range_m} m ID
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* COST BREAKDOWN & CROSS-LINKS */}
        <div className="dossier-grid">
          <div className="dossier-block">
            <h4>Wartime Unit Cost & Variants</h4>
            {vRaw && vRaw.unit_cost.by_version.length > 0 && (
              <ul className="dossier-list">
                {vRaw.unit_cost.by_version.map((cv, i) => (
                  <li key={i}>
                    <strong>{cv.version}:</strong> {cv.amount?.toLocaleString()} {vRaw.unit_cost.currency}{' '}
                    {cv.year ? `(${cv.year})` : ''}
                  </li>
                ))}
              </ul>
            )}
            {nRaw && nRaw.unit_cost.by_version.length > 0 && (
              <ul className="dossier-list">
                {nRaw.unit_cost.by_version.map((cv, i) => (
                  <li key={i}>
                    <strong>{cv.version}:</strong> {cv.amount?.toLocaleString()} {nRaw.unit_cost.currency}{' '}
                    {cv.year ? `(${cv.year})` : ''}
                  </li>
                ))}
              </ul>
            )}
            <p style={{ margin: '0.35rem 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {vRaw?.unit_cost.notes || nRaw?.unit_cost.notes || iRaw?.equipment_and_costs.estimated_per_soldier_gear_cost?.notes || 'See catalog notes.'}
            </p>
            {(vRaw?.variants || nRaw?.variants) && (
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.78rem' }}>
                <strong>Variants:</strong> {(vRaw?.variants || nRaw?.variants || []).slice(0, 6).join(', ')}
              </p>
            )}
          </div>

          <div className="dossier-block">
            <h4>Cross-Linked Units & Campaign Battles</h4>
            {assocIds.length > 0 && (
              <div style={{ marginBottom: '0.55rem' }}>
                <div className="field-label">Associated Vehicles / Carriers / Craft</div>
                <div className="chip-list">
                  {assocIds.map((id) => {
                    const target = datasets.unitsById.get(id)
                    if (!target) return null
                    return (
                      <button
                        key={id}
                        className="tag tag-navy tag-btn"
                        onClick={() => onSelectUnit(id)}
                      >
                        {target.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            {linkedBattles.length > 0 ? (
              <div>
                <div className="field-label">Featured in Campaign Battles ({linkedBattles.length})</div>
                <div className="chip-list">
                  {linkedBattles.slice(0, 8).map((b) => (
                    <button
                      key={b.id}
                      className="tag tag-olive tag-btn"
                      onClick={() => {
                        onClose()
                        onJumpToBattle(b.id)
                      }}
                    >
                      {b.name} ({b.year})
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', margin: 0 }}>
                Available in custom skirmish & era-gated multiplayer rosters.
              </p>
            )}
          </div>
        </div>

        {sourceIds.length > 0 && (
          <div className="dossier-block" style={{ marginTop: '0.85rem' }}>
            <h4>Cited Archival Sources & Further Reading ({sourceIds.length})</h4>
            <ul className="citation-list">
              {sourceIds.map((sid) => {
                const src = datasets.sourceTitlesById.get(sid)
                const label = src?.label || sid
                return (
                  <li key={sid}>
                    {src?.url ? (
                      <a
                        className="citation-link"
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {label}
                        {src.author ? ` — ${src.author}` : ''} ↗
                      </a>
                    ) : (
                      <span>{label}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
