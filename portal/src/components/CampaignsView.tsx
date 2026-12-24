import { useEffect, useMemo, useState } from 'react'
import type { CampaignArc, CampaignBattle, PortalDatasets } from '../types/ww2'

interface Props {
  datasets: PortalDatasets
  initialBattleId?: string | null
  onSelectUnit: (unitId: string) => void
  onOpenSpottingDemo: (unitId: string) => void
}

export function CampaignsView({ datasets, initialBattleId, onSelectUnit, onOpenSpottingDemo }: Props) {
  const campaigns = datasets.campaigns.campaigns
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(campaigns[0].id)
  const [selectedBattleId, setSelectedBattleId] = useState<string>(campaigns[0].battles[0].id)
  const [envFilter, setEnvFilter] = useState<'all' | 'coastal' | 'carrier'>('all')

  useEffect(() => {
    if (!initialBattleId) return
    for (const c of campaigns) {
      const found = c.battles.find((b) => b.id === initialBattleId)
      if (found) {
        setSelectedCampaignId(c.id)
        setSelectedBattleId(found.id)
        setEnvFilter('all')
        break
      }
    }
  }, [initialBattleId, campaigns])

  const visibleCampaigns = useMemo(() => {
    if (envFilter === 'all') return campaigns
    return campaigns.filter((c) =>
      c.battles.some((b) =>
        envFilter === 'coastal'
          ? b.air_support_environment.coastal_or_island_access
          : b.air_support_environment.carrier_air_support_possible !== 'none'
      )
    )
  }, [campaigns, envFilter])

  const activeCampaign: CampaignArc =
    visibleCampaigns.find((c) => c.id === selectedCampaignId) || visibleCampaigns[0] || campaigns[0]
  const activeBattle: CampaignBattle =
    activeCampaign.battles.find((b) => b.id === selectedBattleId) || activeCampaign.battles[0]

  const linkedNaval = useMemo(
    () =>
      datasets.naval.naval_units.filter((n) =>
        n.applicable_campaign_battle_ids.includes(activeBattle.id)
      ),
    [datasets.naval.naval_units, activeBattle.id]
  )

  const renderUnitChips = (ids: string[], tagClass: string) => (
    <div className="chip-list">
      {ids.map((id) => {
        const u = datasets.unitsById.get(id)
        if (!u) return null
        return (
          <button key={id} className={`tag ${tagClass} tag-btn`} onClick={() => onSelectUnit(id)}>
            {u.name}
          </button>
        )
      })}
    </div>
  )

  return (
    <div>
      <div className="section-header">
        <div>
          <span className="manual-code">FM 100-5 · SECTION III · THEATER OPERATIONS ATLAS</span>
          <h2 className="section-title">8 National Campaigns · 32 Chronological Battles</h2>
          <p className="section-subtitle">
            Lead a persistent battalion across four linked battles per nation—complete with mapped historical land
            airbases, offshore carrier task forces, coastal naval support, and clickable orders of battle.
          </p>
        </div>
        <div className="segmented-group">
          <button className={`seg-btn ${envFilter === 'all' ? 'active' : ''}`} onClick={() => setEnvFilter('all')}>
            All 8 Campaigns
          </button>
          <button
            className={`seg-btn ${envFilter === 'coastal' ? 'active' : ''}`}
            onClick={() => setEnvFilter('coastal')}
          >
            Coastal / Island Maps
          </button>
          <button
            className={`seg-btn ${envFilter === 'carrier' ? 'active' : ''}`}
            onClick={() => setEnvFilter('carrier')}
          >
            Offshore Carrier Ops
          </button>
        </div>
      </div>

      <div className="campaign-layout">
        {/* LEFT NATION CAMPAIGN LIST */}
        <aside className="campaign-sidebar">
          {visibleCampaigns.map((c) => {
            const isAct = c.id === activeCampaign.id
            const coastalCount = c.battles.filter((b) => b.air_support_environment.coastal_or_island_access).length
            return (
              <button
                key={c.id}
                id={`campaign-btn-${c.id}`}
                className={`campaign-btn ${isAct ? 'active' : ''}`}
                onClick={() => {
                  setSelectedCampaignId(c.id)
                  setSelectedBattleId(c.battles[0].id)
                }}
              >
                <div className="campaign-btn-title">{c.nation}</div>
                <div className="campaign-btn-sub">{c.title}</div>
                <div className="campaign-btn-sub" style={{ marginTop: '0.2rem' }}>
                  {c.battles.length} missions · {coastalCount} coastal/island
                </div>
              </button>
            )
          })}
        </aside>

        {/* RIGHT BATTLE BRIEFING SHEET */}
        <div>
          <div className="sheet" style={{ marginBottom: '1rem', padding: '0.95rem 1.15rem' }}>
            <span className="manual-code">
              CAMPAIGN DOCTRINE · {activeCampaign.nation.toUpperCase()} · {activeCampaign.era}
            </span>
            <h3 style={{ marginBottom: '0.25rem' }}>{activeCampaign.title}</h3>
            <p style={{ margin: 0, fontSize: '0.86rem' }}>{activeCampaign.campaign_arc_summary}</p>
          </div>

          <div className="battle-tabs" role="tablist" aria-label="Campaign Battles">
            {activeCampaign.battles.map((b) => (
              <button
                key={b.id}
                id={`battle-tab-${b.id}`}
                role="tab"
                aria-selected={activeBattle.id === b.id}
                className={`battle-tab ${activeBattle.id === b.id ? 'active' : ''}`}
                onClick={() => setSelectedBattleId(b.id)}
              >
                <div className="battle-tab-meta">
                  MISSION 0{b.mission_order} · {b.year}
                  {b.air_support_environment.coastal_or_island_access ? ' · COASTAL' : ''}
                </div>
                <div className="battle-tab-name">{b.name}</div>
              </button>
            ))}
          </div>

          <article className="sheet" data-folder-tab={`OPORD 0${activeBattle.mission_order} · ${activeBattle.year} BRIEFING`}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.6rem', borderBottom: '1.5px solid var(--rule-ink)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div>
                <span className="manual-code">
                  OPERATIONAL BRIEFING · {activeBattle.date_range.toUpperCase()} · {activeBattle.location.toUpperCase()}
                </span>
                <h3 style={{ fontSize: '1.3rem' }}>{activeBattle.name}</h3>
              </div>
              <div className="chip-list" style={{ marginTop: 0, alignItems: 'center' }}>
                <span className="tag tag-ochre">{activeBattle.mission_type}</span>
                <span className={`tag ${activeBattle.air_support_environment.coastal_or_island_access ? 'tag-navy' : ''}`}>
                  {activeBattle.air_support_environment.coastal_or_island_access ? 'Coastal / Island Access' : 'Inland Map'}
                </span>
                {activeBattle.air_support_environment.carrier_air_support_possible !== 'none' && (
                  <span className="tag tag-olive">
                    Carriers: {activeBattle.air_support_environment.carrier_air_support_possible.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            </div>

            <p style={{ fontSize: '0.92rem', color: 'var(--ink-primary)' }}>{activeBattle.historical_summary}</p>
            <p style={{ fontSize: '0.85rem' }}>
              <strong>Terrain & Weather:</strong> {activeBattle.terrain_and_weather} · <strong>Primary Opponent:</strong>{' '}
              {activeBattle.primary_opponent}
            </p>

            <div className="dossier-grid">
              <div className="dossier-block">
                <h4>Tactical Objectives</h4>
                <ul className="dossier-list">
                  {activeBattle.player_objectives.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
              <div className="dossier-block">
                <h4>Between-Battle Logistics & Carryover Hooks</h4>
                {Array.isArray(activeBattle.between_battle_logistics_hooks) ? (
                  <ul className="dossier-list">
                    {activeBattle.between_battle_logistics_hooks.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                    {activeBattle.between_battle_logistics_hooks}
                  </p>
                )}
              </div>
            </div>

            {/* AIR SUPPORT & BASE PROXIMITY PANEL */}
            <div className="dossier-block" style={{ marginBottom: '0.9rem' }}>
              <h4>Air Support Environment — Mapped Land Airbases & Offshore Carriers</h4>
              <p style={{ margin: '0 0 0.65rem', fontSize: '0.83rem', color: 'var(--ink-secondary)' }}>
                {activeBattle.air_support_environment.weather_and_air_superiority_notes}
              </p>
              <div className="airbase-list">
                {activeBattle.air_support_environment.player_air_bases.map((ab, idx) => (
                  <div key={`p-${idx}`} className="airbase-item" style={{ borderLeft: '3px solid var(--olive)' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--olive)', fontWeight: 600 }}>
                      FRIENDLY BASE · {ab.distance_to_battlefield_km} KM AWAY · {ab.base_type.replace(/_/g, ' ').toUpperCase()}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', margin: '0.15rem 0' }}>{ab.name}</div>
                    {ab.associated_carrier_ids.length > 0 && renderUnitChips(ab.associated_carrier_ids, 'tag-ochre')}
                    {renderUnitChips(ab.available_aircraft_ids, 'tag-navy')}
                  </div>
                ))}
                {activeBattle.air_support_environment.enemy_air_bases.map((ab, idx) => (
                  <div key={`e-${idx}`} className="airbase-item" style={{ borderLeft: '3px solid var(--rust)' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--rust)', fontWeight: 600 }}>
                      OPPOSING BASE · {ab.distance_to_battlefield_km} KM AWAY · {ab.base_type.replace(/_/g, ' ').toUpperCase()}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', margin: '0.15rem 0' }}>{ab.name}</div>
                    {ab.associated_carrier_ids.length > 0 && renderUnitChips(ab.associated_carrier_ids, 'tag-ochre')}
                    {renderUnitChips(ab.available_aircraft_ids, 'tag-rust')}
                  </div>
                ))}
              </div>
            </div>

            {/* COASTAL / RIVERINE NAVAL SUPPORT */}
            {linkedNaval.length > 0 && (
              <div className="dossier-block" style={{ marginBottom: '0.9rem' }}>
                <h4>Eligible Coastal, Riverine & Offshore Naval Units ({linkedNaval.length})</h4>
                <div className="chip-list">
                  {linkedNaval.map((n) => (
                    <button key={n.id} className="tag tag-navy tag-btn" onClick={() => onSelectUnit(n.id)}>
                      {n.name} ({n.maneuverability.coastal_and_terrain_capability.draft_m}m draft)
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* FEATURED ORDER OF BATTLE */}
            <div className="dossier-grid" style={{ marginBottom: 0 }}>
              <div className="dossier-block">
                <h4>Featured Friendly Order of Battle</h4>
                {renderUnitChips(
                  [...activeBattle.featured_player_vehicle_ids, ...activeBattle.featured_player_unit_ids],
                  'tag-olive'
                )}
                {activeBattle.featured_player_vehicle_ids[0] && (
                  <div style={{ marginTop: '0.6rem' }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => onOpenSpottingDemo(activeBattle.featured_player_vehicle_ids[0])}
                    >
                      Test Lead Unit in Spotting Demo →
                    </button>
                  </div>
                )}
              </div>
              <div className="dossier-block">
                <h4>Featured Opposing Order of Battle</h4>
                {renderUnitChips(
                  [...activeBattle.featured_enemy_vehicle_ids, ...activeBattle.featured_enemy_unit_ids],
                  'tag-rust'
                )}
              </div>
            </div>

            {/* CITED HISTORICAL SOURCES FOR THIS CAMPAIGN MISSION */}
            {activeBattle.source_ids && activeBattle.source_ids.length > 0 && (
              <div className="dossier-block" style={{ marginTop: '0.9rem' }}>
                <h4>Cited Historical Sources & Further Reading ({activeBattle.source_ids.length})</h4>
                <ul className="citation-list">
                  {activeBattle.source_ids.map((sid) => {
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
          </article>
        </div>
      </div>
    </div>
  )
}
