import { useEffect, useState } from 'react'
import { loadAllDatasets } from './data/loadDatasets'
import type { PortalDatasets } from './types/ww2'
import { UnitEncyclopedia } from './components/UnitEncyclopedia'
import { UpgradePathsView } from './components/UpgradePathsView'
import { SpottingDemo } from './components/SpottingDemo'
import { GameMechanicsView } from './components/GameMechanicsView'
import { CampaignsView } from './components/CampaignsView'
import { UnitDossierModal } from './components/UnitDossierModal'
import { CompareModal } from './components/CompareModal'

type TopSection = 'overview' | 'units' | 'mechanics' | 'campaigns'
type UnitSubTab = 'encyclopedia' | 'upgrades' | 'spotting'

export function App() {
  const [datasets, setDatasets] = useState<PortalDatasets | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [section, setSection] = useState<TopSection>('overview')
  const [unitSubTab, setUnitSubTab] = useState<UnitSubTab>('encyclopedia')
  const [activeDossierId, setActiveDossierId] = useState<string | null>(null)
  const [spottingUnitId, setSpottingUnitId] = useState<string>('us-m4-sherman')
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showCompare, setShowCompare] = useState<boolean>(false)
  const [targetBattleId, setTargetBattleId] = useState<string | null>(null)

  useEffect(() => {
    loadAllDatasets()
      .then((d) => setDatasets(d))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }, [])

  const toggleCompare = (unitId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(unitId)) return prev.filter((id) => id !== unitId)
      if (prev.length >= 2) return [prev[1], unitId]
      return [...prev, unitId]
    })
  }

  const openSpottingDemoFor = (unitId?: string) => {
    if (unitId) setSpottingUnitId(unitId)
    setSection('units')
    setUnitSubTab('spotting')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const jumpToBattle = (battleId: string) => {
    setTargetBattleId(battleId)
    setSection('campaigns')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (error) {
    return (
      <main className="portal-main">
        <div className="sheet" style={{ borderColor: 'var(--rust)' }}>
          <span className="manual-code">DATA LOAD ERROR</span>
          <h1>Unable to load canonical WWII datasets</h1>
          <p>{error}</p>
        </div>
      </main>
    )
  }

  if (!datasets) {
    return (
      <main className="portal-main">
        <div className="sheet">
          <span className="manual-code">FIELD MANUAL LOADING</span>
          <h1 style={{ fontSize: '1.4rem' }}>Loading 226 WWII units, 32 battles & mechanics datasets...</h1>
        </div>
      </main>
    )
  }

  const dossierUnit = activeDossierId ? datasets.unitsById.get(activeDossierId) || null : null
  const compareUnits = compareIds.map((id) => datasets.unitsById.get(id)).filter((u): u is NonNullable<typeof u> => Boolean(u))

  return (
    <>
      <header className="portal-header">
        <div className="header-inner">
          <button
            id="brand-home-btn"
            className="brand-lockup"
            onClick={() => setSection('overview')}
          >
            <span className="brand-emblem" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#211c16" strokeWidth="1.6">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
                <polygon points="12,6 14.5,12 12,11 9.5,12" fill="#9b3926" stroke="none" />
              </svg>
            </span>
            <span>
              <span className="brand-title">Nostalgia</span>
              <span className="brand-sub" style={{ display: 'block' }}>
                WWII Battalion Sim · Field Manual Portal
              </span>
            </span>
          </button>

          <nav className="primary-nav" aria-label="Main Portal Sections">
            <button
              id="nav-overview"
              className={`nav-btn ${section === 'overview' ? 'active' : ''}`}
              onClick={() => setSection('overview')}
            >
              Overview
            </button>
            <button
              id="nav-units"
              className={`nav-btn ${section === 'units' ? 'active' : ''}`}
              onClick={() => setSection('units')}
            >
              1. Unit Info & Upgrades
            </button>
            <button
              id="nav-mechanics"
              className={`nav-btn ${section === 'mechanics' ? 'active' : ''}`}
              onClick={() => setSection('mechanics')}
            >
              2. Game Mechanics
            </button>
            <button
              id="nav-campaigns"
              className={`nav-btn ${section === 'campaigns' ? 'active' : ''}`}
              onClick={() => setSection('campaigns')}
            >
              3. Campaigns (32)
            </button>
          </nav>

          <div className="header-tools">
            <button
              id="header-compare-btn"
              className={`compare-trigger ${compareIds.length > 0 ? 'has-items' : ''}`}
              onClick={() => setShowCompare(true)}
            >
              Compare ({compareIds.length}/2)
            </button>
          </div>
        </div>
      </header>

      <main className="portal-main">
        {/* OVERVIEW SECTION */}
        {section === 'overview' && (
          <section aria-label="Portal Overview">
            <div className="hero-sheet">
              <svg className="hero-contours" viewBox="0 0 900 340" preserveAspectRatio="none" aria-hidden="true">
                <g fill="none" stroke="#6f624c" strokeWidth="1.1">
                  <path d="M-20,260 C140,210 260,310 430,240 C600,170 730,270 920,190" />
                  <path d="M-20,215 C160,165 270,265 450,195 C630,125 740,225 920,145" />
                  <path d="M-20,165 C170,115 290,215 470,145 C650,75 760,175 920,95" />
                  <path d="M-20,115 C190,65 310,165 490,95 C670,25 780,125 920,45" />
                  <ellipse cx="760" cy="115" rx="110" ry="52" />
                  <ellipse cx="760" cy="115" rx="68" ry="30" />
                </g>
              </svg>

              <div className="hero-content">
                <div className="hero-kicker">
                  FIELD MANUAL PORTAL · PREVIEW.GADGETWRANGLER.COM/NOSTALGIA/
                </div>
                <h1 className="hero-title">WWII 3D Top-Down Battalion Battle Simulation</h1>
                <p className="hero-lead">
                  Command a persistent battalion across PC single-player campaigns and online PvP—issuing tactical
                  orders with close-up 3D perspective zoom (never arcade driving), directional sloped armor ballistics,
                  variable radio-relayed spotting, physical recovery & supply convoys, and authentic asymmetric
                  national economies.
                </p>

                <div className="hero-actions">
                  <button
                    id="hero-btn-units"
                    className="btn btn-primary"
                    onClick={() => {
                      setSection('units')
                      setUnitSubTab('encyclopedia')
                    }}
                  >
                    Explore 226 Units
                  </button>
                  <button
                    id="hero-btn-spotting"
                    className="btn btn-rust"
                    onClick={() => openSpottingDemoFor('us-m4-sherman')}
                  >
                    Try Spotting & Optics Demo
                  </button>
                  <button
                    id="hero-btn-upgrades"
                    className="btn"
                    onClick={() => {
                      setSection('units')
                      setUnitSubTab('upgrades')
                    }}
                  >
                    View Upgrade Paths
                  </button>
                  <button
                    id="hero-btn-campaigns"
                    className="btn"
                    onClick={() => setSection('campaigns')}
                  >
                    Browse 8 Campaigns
                  </button>
                </div>

                <div className="telemetry-strip">
                  <div className="telemetry-item">
                    <div className="telemetry-val">{datasets.allUnits.length}</div>
                    <div className="telemetry-label">Canonical Units (100% Vision Profiles)</div>
                  </div>
                  <div className="telemetry-item">
                    <div className="telemetry-val">
                      {Object.keys(datasets.mechanics.spotting_and_vision.per_unit_vision_coverage.counts_by_vision_class).length}
                    </div>
                    <div className="telemetry-label">Distinct Crew Vision Classes</div>
                  </div>
                  <div className="telemetry-item">
                    <div className="telemetry-val">{datasets.upgradePaths.metadata.total_upgrade_nodes}</div>
                    <div className="telemetry-label">Era-Gated Upgrade Nodes (1939–45)</div>
                  </div>
                  <div className="telemetry-item">
                    <div className="telemetry-val">8 / 32</div>
                    <div className="telemetry-label">National Campaigns & Battles</div>
                  </div>
                  <div className="telemetry-item">
                    <div className="telemetry-val">6 JSONs</div>
                    <div className="telemetry-label">Shared Portal + Game Engine Data</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="overview-grid">
              <article
                className="sheet sheet-clickable"
                onClick={() => {
                  setSection('units')
                  setUnitSubTab('encyclopedia')
                }}
              >
                <span className="manual-code">SECTION 1A · ORDER OF BATTLE</span>
                <h3>Multi-Domain Unit Encyclopedia</h3>
                <p>
                  Inspect all 76 ground vehicles, 38 infantry & support formations (+ 25 equipment cost catalog items),
                  71 aircraft with combat radii & carrier decks, and 41 coastal/offshore naval vessels.
                </p>
                <span className="tag tag-olive">Browse & Compare Any 2 Units →</span>
              </article>

              <article
                className="sheet sheet-clickable"
                onClick={() => {
                  setSection('units')
                  setUnitSubTab('upgrades')
                }}
              >
                <span className="manual-code">SECTION 1B · RETROFIT TREES</span>
                <h3>Era-Gated Upgrade Paths</h3>
                <p>
                  Trace how veteran hulls and squads modernize from 1939 to 1945—in-hull Sherman 76 mm / Panzer IV
                  Schürzen / T-34-85 retrofits, next-gen chassis replacements, and captured Beutepanzer rules.
                </p>
                <span className="tag tag-navy">Inspect 21 Upgrade Trees →</span>
              </article>

              <article
                className="sheet sheet-clickable"
                onClick={() => openSpottingDemoFor('su-t34')}
              >
                <span className="manual-code">SECTION 1C · OPTICS SANDBOX</span>
                <h3>Interactive Spotting & Visual Area Demo</h3>
                <p>
                  Test any of the 226 units centered inside concentric 100% Green → 0% Red spotting rings. Toggle
                  buttoned-up periscopes vs. unbuttoned overlapping crew arcs across Desert, Forest, Bocage & Urban
                  Ruins.
                </p>
                <span className="tag tag-rust">Open Live Spotting Sandbox →</span>
              </article>

              <article className="sheet sheet-clickable" onClick={() => setSection('mechanics')}>
                <span className="manual-code">SECTION 2 · SIMULATION RULES</span>
                <h3>Game Mechanics & Logistics</h3>
                <p>
                  Explore directional armor & subsystem damage, difficulty-scaled fuel/ammo/wear, radio-relayed
                  spotting, enemy supply-depot raids, and our live air-base range & coastal carrier simulator.
                </p>
                <span className="tag tag-ochre">View Core Simulation Rules →</span>
              </article>

              <article className="sheet sheet-clickable" onClick={() => setSection('campaigns')}>
                <span className="manual-code">SECTION 3 · THEATER ATLAS</span>
                <h3>8 National Campaigns & 32 Battles</h3>
                <p>
                  Briefings across USA, UK, USSR, Germany, Japan, Italy, France, and Canada—featuring 88 mapped
                  airbases, offshore carrier groups, coastal naval units, and clickable orders of battle.
                </p>
                <span className="tag tag-olive">Open Campaign Atlas →</span>
              </article>
            </div>
          </section>
        )}

        {/* SECTION 1: UNIT INFORMATION (ENCYCLOPEDIA + UPGRADES + SPOTTING DEMO) */}
        {section === 'units' && (
          <section aria-label="Unit Information">
            <div className="section-header">
              <div>
                <span className="manual-code">FM 100-5 · SECTION I · UNIT INTELLIGENCE</span>
                <h1 className="section-title">Unit Information, Upgrade Paths & Spotting Demo</h1>
                <p className="section-subtitle">
                  Browse all 226 land, air, infantry, and naval units, inspect chronological 1939–1945 upgrade trees,
                  and test crew vision arcs and concentric spotting rings live.
                </p>
              </div>
            </div>

            <div className="subnav-bar" role="tablist" aria-label="Unit Information Subsections">
              <button
                id="unit-subtab-encyclopedia"
                role="tab"
                aria-selected={unitSubTab === 'encyclopedia'}
                className={`subtab-btn ${unitSubTab === 'encyclopedia' ? 'active' : ''}`}
                onClick={() => setUnitSubTab('encyclopedia')}
              >
                1a. Unit Encyclopedia (226)
              </button>
              <button
                id="unit-subtab-upgrades"
                role="tab"
                aria-selected={unitSubTab === 'upgrades'}
                className={`subtab-btn ${unitSubTab === 'upgrades' ? 'active' : ''}`}
                onClick={() => setUnitSubTab('upgrades')}
              >
                1b. Upgrade & Retrofit Paths
              </button>
              <button
                id="unit-subtab-spotting"
                role="tab"
                aria-selected={unitSubTab === 'spotting'}
                className={`subtab-btn ${unitSubTab === 'spotting' ? 'active' : ''}`}
                onClick={() => setUnitSubTab('spotting')}
              >
                1c. Spotting & Visual Area Demo
              </button>
            </div>

            {unitSubTab === 'encyclopedia' && (
              <UnitEncyclopedia
                datasets={datasets}
                compareIds={compareIds}
                onSelectUnit={(id) => setActiveDossierId(id)}
                onToggleCompare={toggleCompare}
                onOpenSpottingDemo={openSpottingDemoFor}
              />
            )}

            {unitSubTab === 'upgrades' && (
              <UpgradePathsView
                datasets={datasets}
                onSelectUnit={(id) => setActiveDossierId(id)}
                onOpenSpottingDemo={openSpottingDemoFor}
              />
            )}

            {unitSubTab === 'spotting' && (
              <SpottingDemo
                datasets={datasets}
                initialUnitId={spottingUnitId}
                onOpenDossier={(id) => setActiveDossierId(id)}
              />
            )}
          </section>
        )}

        {/* SECTION 2: GAME MECHANICS */}
        {section === 'mechanics' && (
          <section aria-label="Game Mechanics">
            <GameMechanicsView
              datasets={datasets}
              onJumpToSpottingDemo={openSpottingDemoFor}
              onSelectUnit={(id) => setActiveDossierId(id)}
            />
          </section>
        )}

        {/* SECTION 3: CAMPAIGNS */}
        {section === 'campaigns' && (
          <section aria-label="Campaigns and Battles">
            <CampaignsView
              datasets={datasets}
              initialBattleId={targetBattleId}
              onSelectUnit={(id) => setActiveDossierId(id)}
              onOpenSpottingDemo={openSpottingDemoFor}
            />
          </section>
        )}
      </main>

      <footer className="portal-footer">
        <div className="footer-inner">
          <span>NOSTALGIA — WWII 3D Tactical Battalion Battle Simulation · Target Path: /Nostalgia/</span>
          <span>Single-Source Shared Data: 6 Validated Canonical JSON Datasets (226 Units · 32 Battles)</span>
        </div>
      </footer>

      {dossierUnit && (
        <UnitDossierModal
          unit={dossierUnit}
          datasets={datasets}
          isCompared={compareIds.includes(dossierUnit.id)}
          onClose={() => setActiveDossierId(null)}
          onSelectUnit={(id) => setActiveDossierId(id)}
          onToggleCompare={toggleCompare}
          onOpenSpottingDemo={openSpottingDemoFor}
          onJumpToBattle={jumpToBattle}
        />
      )}

      {showCompare && (
        <CompareModal
          units={compareUnits}
          onClose={() => setShowCompare(false)}
          onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
          onOpenSpotting={openSpottingDemoFor}
        />
      )}
    </>
  )
}

export default App
