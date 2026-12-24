import type { PortalUnit } from '../types/ww2'

interface Props {
  units: PortalUnit[]
  onClose: () => void
  onRemove: (unitId: string) => void
  onOpenSpotting: (unitId: string) => void
}

export function CompareModal({ units, onClose, onRemove, onOpenSpotting }: Props) {
  const maxDetect = (u: PortalUnit) =>
    Math.max(...u.vision_profile.modes.flatMap((m) => m.crew_arcs.map((a) => a.max_detection_range_m)))
  const maxId = (u: PortalUnit) =>
    Math.max(...u.vision_profile.modes.flatMap((m) => m.crew_arcs.map((a) => a.max_identification_range_m)))

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Unit Comparison" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="manual-code">SIDE-BY-SIDE FIELD EVALUATION</span>
            <h2 style={{ fontSize: '1.35rem' }}>Unit Comparison Table</h2>
          </div>
          <button id="compare-close-btn" className="btn btn-sm" onClick={onClose}>
            Close ×
          </button>
        </div>

        {units.length === 0 ? (
          <p style={{ color: 'var(--ink-secondary)' }}>
            Pin up to 2 units from the Unit Encyclopedia to compare armor, armament, mobility, wartime cost, and crew
            vision optics side-by-side.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '24%' }}>Specification</th>
                  {units.map((u) => (
                    <th key={u.id}>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.95rem', color: 'var(--ink-primary)' }}>
                        {u.name}
                      </div>
                      <div style={{ marginTop: '0.35rem', display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            onClose()
                            onOpenSpotting(u.id)
                          }}
                        >
                          Spotting Demo
                        </button>
                        <button className="btn btn-sm" onClick={() => onRemove(u.id)}>
                          Remove
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Origin Nation & Domain</strong></td>
                  {units.map((u) => (
                    <td key={u.id}>{u.origin_nation} · {u.domain}</td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Category & Role</strong></td>
                  {units.map((u) => (
                    <td key={u.id}>{u.category} — {u.role}</td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Service Years</strong></td>
                  {units.map((u) => (
                    <td key={u.id} style={{ fontFamily: 'var(--font-mono)' }}>{u.service_display}</td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Wartime Unit Cost</strong></td>
                  {units.map((u) => (
                    <td key={u.id} style={{ fontFamily: 'var(--font-mono)' }}>{u.cost_display}</td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Primary Armament</strong></td>
                  {units.map((u) => (
                    <td key={u.id}>{u.primary_armament}</td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Armor / Protection</strong></td>
                  {units.map((u) => (
                    <td key={u.id} style={{ fontFamily: 'var(--font-mono)' }}>{u.armor_display}</td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Speed</strong></td>
                  {units.map((u) => (
                    <td key={u.id} style={{ fontFamily: 'var(--font-mono)' }}>{u.speed_display}</td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Range / Draft / Radius</strong></td>
                  {units.map((u) => (
                    <td key={u.id} style={{ fontFamily: 'var(--font-mono)' }}>{u.range_display}</td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Radio Communications</strong></td>
                  {units.map((u) => (
                    <td key={u.id}>
                      {u.vision_profile.has_radio ? 'Yes — ' : 'No — '}
                      {u.vision_profile.radio_notes}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td><strong>Max Visual Detection / ID</strong></td>
                  {units.map((u) => (
                    <td key={u.id} style={{ fontFamily: 'var(--font-mono)' }}>
                      {maxDetect(u).toLocaleString()} m detect / {maxId(u).toLocaleString()} m ID ({u.vision_profile.modes.length} mode{u.vision_profile.modes.length > 1 ? 's' : ''})
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
