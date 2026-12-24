import { useMemo, useState } from 'react'
import type { PortalDatasets, PortalDomain, PortalUnit } from '../types/ww2'

interface Props {
  datasets: PortalDatasets
  compareIds: string[]
  onSelectUnit: (unitId: string) => void
  onToggleCompare: (unitId: string) => void
  onOpenSpottingDemo: (unitId: string) => void
}

const DOMAIN_TABS: { id: PortalDomain | 'all'; label: string }[] = [
  { id: 'ground', label: 'Ground Vehicles (76)' },
  { id: 'infantry', label: 'Infantry & Support (38)' },
  { id: 'aircraft', label: 'Aircraft (71)' },
  { id: 'naval', label: 'Naval & Coastal (41)' },
  { id: 'all', label: 'All Units (226)' },
]

export function UnitEncyclopedia({
  datasets,
  compareIds,
  onSelectUnit,
  onToggleCompare,
  onOpenSpottingDemo,
}: Props) {
  const [domain, setDomain] = useState<PortalDomain | 'all'>('ground')
  const [nation, setNation] = useState<string>('ALL')
  const [category, setCategory] = useState<string>('ALL')
  const [maxYear, setMaxYear] = useState<number>(1945)
  const [search, setSearch] = useState<string>('')
  const [onlyRadio, setOnlyRadio] = useState<boolean>(false)
  const [onlyCarrier, setOnlyCarrier] = useState<boolean>(false)
  const [showCatalog, setShowCatalog] = useState<boolean>(false)

  const nations = useMemo(() => {
    const s = new Set(datasets.allUnits.map((u) => u.origin_nation))
    return ['ALL', ...Array.from(s).sort()]
  }, [datasets.allUnits])

  const categories = useMemo(() => {
    const pool = domain === 'all' ? datasets.allUnits : datasets.allUnits.filter((u) => u.domain === domain)
    const s = new Set(pool.map((u) => u.category))
    return ['ALL', ...Array.from(s).sort()]
  }, [datasets.allUnits, domain])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return datasets.allUnits.filter((u) => {
      if (domain !== 'all' && u.domain !== domain) return false
      if (nation !== 'ALL' && u.origin_nation !== nation) return false
      if (category !== 'ALL' && u.category !== category) return false
      if (u.service_start > maxYear) return false
      if (onlyRadio && !u.vision_profile.has_radio) return false
      if (onlyCarrier && !u.carrier_capable) return false
      if (q) {
        const hay = `${u.name} ${u.category} ${u.role} ${u.origin_nation} ${u.primary_armament}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [datasets.allUnits, domain, nation, category, maxYear, search, onlyRadio, onlyCarrier])

  return (
    <div>
      <div className="subnav-bar" role="tablist" aria-label="Unit Domains">
        {DOMAIN_TABS.map((t) => (
          <button
            key={t.id}
            id={`domain-tab-${t.id}`}
            role="tab"
            aria-selected={domain === t.id}
            className={`subtab-btn ${domain === t.id ? 'active' : ''}`}
            onClick={() => {
              setDomain(t.id)
              setCategory('ALL')
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="field-group grow">
          <label className="field-label" htmlFor="unit-search-input">
            Search Unit / Weapon / Role
          </label>
          <input
            id="unit-search-input"
            className="field-input"
            type="search"
            placeholder="e.g., Sherman, Tiger, Spitfire, Fletcher, Bronekater, Opel Blitz..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="unit-nation-select">
            Origin Nation
          </label>
          <select
            id="unit-nation-select"
            className="field-select"
            value={nation}
            onChange={(e) => setNation(e.target.value)}
          >
            {nations.map((n) => (
              <option key={n} value={n}>
                {n === 'ALL' ? 'All 8 Nations' : n}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="unit-category-select">
            Category
          </label>
          <select
            id="unit-category-select"
            className="field-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? 'All Categories' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group" style={{ minWidth: '150px' }}>
          <label className="field-label" htmlFor="unit-year-range">
            Introduced ≤ {maxYear}
          </label>
          <input
            id="unit-year-range"
            type="range"
            min={1939}
            max={1945}
            value={maxYear}
            onChange={(e) => setMaxYear(Number(e.target.value))}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.78rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={onlyRadio} onChange={(e) => setOnlyRadio(e.target.checked)} />
            Radio Equipped
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={onlyCarrier} onChange={(e) => setOnlyCarrier(e.target.checked)} />
            Carrier Capable
          </label>
        </div>
      </div>

      {domain === 'infantry' && (
        <div className="sheet" style={{ marginBottom: '1rem', padding: '0.9rem 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div>
              <strong style={{ fontFamily: 'var(--font-serif)' }}>
                Small-Arms & Artillery Equipment Cost Catalog (25 Wartime Items)
              </strong>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem' }}>
                Verified unit procurement costs for rifles, SMGs, machine guns, Bazookas, Panzerfausts, and field guns.
              </p>
            </div>
            <button
              id="toggle-equip-catalog-btn"
              className="btn btn-sm"
              onClick={() => setShowCatalog((v) => !v)}
            >
              {showCatalog ? 'Hide Catalog' : 'View Equipment Cost Catalog'}
            </button>
          </div>
          {showCatalog && (
            <div style={{ overflowX: 'auto', marginTop: '0.75rem' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Weapon / Equipment</th>
                    <th>Nation</th>
                    <th>Category</th>
                    <th>Wartime Unit Cost</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {datasets.infantryAndSupport.equipment_cost_catalog.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.name}</strong></td>
                      <td>{item.nation}</td>
                      <td>{item.category}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>
                        {item.unit_cost ? `${item.unit_cost.toLocaleString()} ${item.currency}` : 'Unverified'}
                      </td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>{item.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="results-meta">
        <span>
          Showing <strong>{filtered.length}</strong> of {datasets.allUnits.length} canonical units · Every entry includes
          a validated <code>vision_profile</code>
        </span>
        {(nation !== 'ALL' || category !== 'ALL' || search || maxYear < 1945 || onlyRadio || onlyCarrier) && (
          <button
            className="btn btn-sm"
            onClick={() => {
              setNation('ALL')
              setCategory('ALL')
              setSearch('')
              setMaxYear(1945)
              setOnlyRadio(false)
              setOnlyCarrier(false)
            }}
          >
            Reset Filters
          </button>
        )}
      </div>

      <div className="unit-grid">
        {filtered.map((u: PortalUnit) => {
          const isCompared = compareIds.includes(u.id)
          return (
            <article key={u.id} className="unit-card">
              <div className="unit-card-top">
                <div>
                  <div className="unit-card-title">{u.name}</div>
                  <div className="unit-card-role">
                    {u.origin_nation} · {u.category}
                  </div>
                </div>
                <span className="tag">{u.service_display}</span>
              </div>

              <div className="chip-list" style={{ marginTop: 0 }}>
                <span className="tag tag-ochre">{u.cost_display}</span>
                <span className={`tag ${u.vision_profile.has_radio ? 'tag-navy' : 'tag-rust'}`}>
                  {u.vision_profile.has_radio ? 'Radio' : 'No Radio'}
                </span>
                {u.carrier_capable && <span className="tag tag-olive">Carrier</span>}
                <span className="tag">{u.vision_profile.modes.length} vision mode{u.vision_profile.modes.length > 1 ? 's' : ''}</span>
              </div>

              <div className="unit-stat-row">
                <div className="stat-mini">
                  <span className="stat-mini-label">Armor / Cover</span>
                  <span className="stat-mini-val">{u.armor_display}</span>
                </div>
                <div className="stat-mini">
                  <span className="stat-mini-label">Speed</span>
                  <span className="stat-mini-val">{u.speed_display}</span>
                </div>
                <div className="stat-mini">
                  <span className="stat-mini-label">Range / Draft</span>
                  <span className="stat-mini-val">{u.range_display}</span>
                </div>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                <strong>Armament:</strong> {u.primary_armament}
              </div>

              <div className="unit-card-actions">
                <button className="btn btn-sm btn-primary" onClick={() => onSelectUnit(u.id)}>
                  Full Dossier
                </button>
                <button className="btn btn-sm" onClick={() => onOpenSpottingDemo(u.id)}>
                  Spotting Demo
                </button>
                <button
                  className={`btn btn-sm ${isCompared ? 'btn-rust' : ''}`}
                  onClick={() => onToggleCompare(u.id)}
                >
                  {isCompared ? 'Pinned ✓' : 'Compare'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
