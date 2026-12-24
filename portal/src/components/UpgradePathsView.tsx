import { useState } from 'react'
import type { PortalDatasets, UpgradeNode } from '../types/ww2'

interface Props {
  datasets: PortalDatasets
  onSelectUnit: (unitId: string) => void
  onOpenSpottingDemo: (unitId: string) => void
}

const ERA_COLS = [
  { col: 0, label: 'Early War (1939–41)' },
  { col: 1, label: 'Mid War (1942–43)' },
  { col: 2, label: 'Late War (1944)' },
  { col: 3, label: 'Final Year (1945)' },
]

const UPGRADE_LABELS: Record<UpgradeNode['upgrade_type'], string> = {
  base: 'Baseline Chassis / Squad',
  in_hull_retrofit: 'In-Hull Field Retrofit',
  doctrinal_next_gen: 'Doctrinal Next-Gen Replacement',
  field_refit: 'Naval / Shipyard Refit',
}

export function UpgradePathsView({ datasets, onSelectUnit, onOpenSpottingDemo }: Props) {
  const nations = datasets.upgradePaths.nations
  const [selectedNation, setSelectedNation] = useState<string>(nations[0].nation)
  const [branchFilter, setBranchFilter] = useState<string>('ALL')
  const [selectedNode, setSelectedNode] = useState<UpgradeNode | null>(
    nations[0].trees[0].nodes[2] || nations[0].trees[0].nodes[0]
  )

  const currentNationObj = nations.find((n) => n.nation === selectedNation) || nations[0]
  const visibleTrees = currentNationObj.trees.filter(
    (t) => branchFilter === 'ALL' || t.branch === branchFilter
  )

  const branches = ['ALL', ...Array.from(new Set(currentNationObj.trees.map((t) => t.branch)))]

  return (
    <div>
      <div className="filter-bar">
        <div className="field-group">
          <label className="field-label" htmlFor="upgrade-nation-select">
            Select Nation (All 8 Factions)
          </label>
          <select
            id="upgrade-nation-select"
            className="field-select"
            value={selectedNation}
            onChange={(e) => {
              const nextNat = nations.find((n) => n.nation === e.target.value) || nations[0]
              setSelectedNation(nextNat.nation)
              setBranchFilter('ALL')
              setSelectedNode(nextNat.trees[0]?.nodes[0] || null)
            }}
          >
            {nations.map((n) => (
              <option key={n.nation} value={n.nation}>
                {n.nation} ({n.trees.length} {n.trees.length === 1 ? 'tree' : 'trees'})
              </option>
            ))}
          </select>
        </div>

        <div className="field-group grow">
          <span className="field-label">Branch Filter</span>
          <div className="segmented-group">
            {branches.map((br) => {
              const label =
                br === 'ALL'
                  ? 'All Branches'
                  : br === 'armor_and_vehicles'
                  ? 'Armor & Vehicles'
                  : br === 'infantry_and_support'
                  ? 'Infantry & Support'
                  : br === 'aircraft'
                  ? 'Aircraft'
                  : br === 'naval'
                  ? 'Naval'
                  : br.replace(/_/g, ' ')
              return (
                <button
                  key={br}
                  className={`seg-btn ${branchFilter === br ? 'active' : ''}`}
                  onClick={() => setBranchFilter(br)}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="sheet" style={{ marginBottom: '1rem', padding: '0.9rem 1.1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <span className="manual-code">FACTION RETROFIT DOCTRINE · {currentNationObj.nation.toUpperCase()}</span>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
              {currentNationObj.doctrine_tagline}
            </p>
          </div>
        </div>
        <div className="upgrade-legend" style={{ marginTop: '0.7rem', marginBottom: 0 }}>
          <span className="tag">■ Baseline</span>
          <span className="tag tag-olive">■ In-Hull Retrofit (Surviving Veterans Upgraded)</span>
          <span className="tag tag-navy">■ Doctrinal Next-Gen Chassis</span>
          <span className="tag tag-ochre">■ Naval / Electronic Refit</span>
        </div>
      </div>

      {selectedNode && (
        <div className="sheet" style={{ marginBottom: '1.1rem', borderColor: 'var(--olive)', background: '#faf6ec' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
            <div>
              <span className="manual-code">
                SELECTED UPGRADE NODE · UNLOCKS {selectedNode.unlock_year} · {UPGRADE_LABELS[selectedNode.upgrade_type].toUpperCase()}
              </span>
              <h3 style={{ marginBottom: '0.3rem' }}>{selectedNode.label}</h3>
              <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem' }}>{selectedNode.retrofit_notes}</p>
              <ul className="dossier-list">
                {selectedNode.stat_deltas.map((d, i) => (
                  <li key={i}><strong>{d}</strong></li>
                ))}
              </ul>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <button
                id="upgrade-open-dossier-btn"
                className="btn btn-primary btn-sm"
                onClick={() => onSelectUnit(selectedNode.linked_unit_id)}
              >
                Open Linked Unit Dossier
              </button>
              <button
                id="upgrade-open-spotting-btn"
                className="btn btn-sm"
                onClick={() => onOpenSpottingDemo(selectedNode.linked_unit_id)}
              >
                Inspect in Spotting Demo
              </button>
            </div>
          </div>
        </div>
      )}

      {visibleTrees.map((tree) => (
        <div
          key={tree.tree_id}
          className="tree-card"
          data-folder-tab={`RETROFIT FILE · ${tree.branch.replace(/_/g, ' ').toUpperCase()}`}
        >
          <div className="tree-header">
            <div>
              <span className="manual-code">{tree.branch.replace(/_/g, ' ').toUpperCase()}</span>
              <h3>{tree.title}</h3>
            </div>
            <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>{tree.summary}</span>
          </div>

          <div className="tree-columns">
            {ERA_COLS.map((era) => {
              const colNodes = tree.nodes.filter((n) => n.tier_column === era.col)
              return (
                <div key={era.col} className="era-column">
                  <div className="era-col-label">{era.label}</div>
                  {colNodes.length === 0 ? (
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                      —
                    </div>
                  ) : (
                    colNodes.map((n) => {
                      const isSel = selectedNode?.node_id === n.node_id
                      const prereqLabels = n.prerequisites
                        .map((pid) => tree.nodes.find((x) => x.node_id === pid)?.label)
                        .filter(Boolean)
                      return (
                        <button
                          key={n.node_id}
                          id={`upgrade-node-${n.node_id}`}
                          className={`upgrade-node type-${n.upgrade_type} ${isSel ? 'selected' : ''}`}
                          onClick={() => setSelectedNode(n)}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.3rem', marginBottom: '0.2rem' }}>
                            <span className="tag">{n.unlock_year}</span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-muted)' }}>
                              {n.upgrade_type === 'in_hull_retrofit'
                                ? 'RETROFIT'
                                : n.upgrade_type === 'doctrinal_next_gen'
                                ? 'NEXT-GEN'
                                : n.upgrade_type === 'field_refit'
                                ? 'REFIT'
                                : 'BASE'}
                            </span>
                          </div>
                          <div className="node-title">{n.label}</div>
                          {prereqLabels.length > 0 && (
                            <div style={{ fontSize: '0.69rem', fontFamily: 'var(--font-mono)', color: 'var(--olive)' }}>
                              From: {prereqLabels.join(' + ')}
                            </div>
                          )}
                          <ul className="node-deltas">
                            {n.stat_deltas.slice(0, 2).map((d, idx) => (
                              <li key={idx}>{d}</li>
                            ))}
                          </ul>
                        </button>
                      )
                    })
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {/* CAPTURED TROPHY TRACK */}
      <div className="sheet" style={{ borderLeft: '4px solid var(--rust)' }}>
        <span className="manual-code">CROSS-FACTION CAPTURE MECHANIC · BEUTEPANZER</span>
        <h3>{datasets.upgradePaths.captured_trophy_track.title}</h3>
        <p>{datasets.upgradePaths.captured_trophy_track.summary}</p>
        <ul className="dossier-list">
          {datasets.upgradePaths.captured_trophy_track.mechanics.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
