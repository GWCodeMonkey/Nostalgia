import { useEffect, useMemo, useRef, useState } from 'react'
import type { CrewArc, PortalDatasets, PortalUnit, TerrainPreset } from '../types/ww2'

interface Props {
  datasets: PortalDatasets
  initialUnitId: string
  onOpenDossier: (unitId: string) => void
}

interface ObstacleRect {
  kind: 'rect'
  x: number // normalized -1..1
  y: number
  w: number
  h: number
}

interface ObstacleCircle {
  kind: 'circle'
  x: number
  y: number
  r: number
}

type MapObstacle = ObstacleRect | ObstacleCircle

const QUICK_PICKS = [
  { id: 'us-army-rifle-squad-and-division', label: 'Infantry Squad (360°)' },
  { id: 'us-cavalry-recon-and-signal-detachment', label: 'Scout / Binoculars' },
  { id: 'us-m4-sherman', label: 'M4 Sherman (Modes)' },
  { id: 'de-panzer-v-panther', label: 'Panther (Zeiss Cupola)' },
  { id: 'su-t34', label: 'Early T-34-76 (Blind Spots)' },
  { id: 'us-m18-hellcat', label: 'M18 Hellcat (Open Top)' },
  { id: 'de-opel-blitz', label: 'Opel Blitz Truck' },
  { id: 'us-m3-halftrack', label: 'M3 Half-Track' },
  { id: 'us-willys-mb-jeep', label: 'Willys Jeep (360°)' },
  { id: 'de-sdkfz-231-234', label: 'Sd.Kfz. 234 Puma' },
  { id: 'us-l4-grasshopper', label: 'L-4 Grasshopper Spotter' },
  { id: 'us-p51-mustang', label: 'P-51 Mustang' },
  { id: 'us-lcvp-higgins', label: 'LCVP Higgins Boat' },
  { id: 'su-project-1124-1125-bronekater', label: 'Bronekater River Gunboat' },
  { id: 'de-type-viic-uboat', label: 'Type VIIC U-Boat' },
]

// Deterministic terrain obstacle layouts in normalized [-1, 1] coordinates around unit at (0, 0)
function getTerrainObstacles(terrainType: TerrainPreset['demo_obstacle_profile']['type']): MapObstacle[] {
  if (terrainType === 'open_desert') {
    return [
      { kind: 'circle', x: -0.62, y: -0.45, r: 0.045 },
      { kind: 'circle', x: 0.68, y: 0.34, r: 0.05 },
    ]
  }
  if (terrainType === 'dense_trees') {
    return [
      { kind: 'circle', x: -0.32, y: -0.26, r: 0.055 },
      { kind: 'circle', x: 0.28, y: -0.34, r: 0.06 },
      { kind: 'circle', x: -0.52, y: 0.14, r: 0.065 },
      { kind: 'circle', x: 0.46, y: 0.18, r: 0.06 },
      { kind: 'circle', x: -0.18, y: 0.44, r: 0.058 },
      { kind: 'circle', x: 0.22, y: 0.48, r: 0.052 },
      { kind: 'circle', x: -0.64, y: -0.46, r: 0.07 },
      { kind: 'circle', x: 0.62, y: -0.48, r: 0.068 },
      { kind: 'circle', x: 0.02, y: -0.56, r: 0.052 },
      { kind: 'circle', x: -0.48, y: 0.56, r: 0.065 },
      { kind: 'circle', x: 0.56, y: 0.55, r: 0.06 },
      { kind: 'circle', x: -0.25, y: -0.68, r: 0.05 },
    ]
  }
  if (terrainType === 'hedgerow_grid') {
    // Earthen Normandy hedgerows with narrow lane / farm-gate openings
    return [
      { kind: 'rect', x: -0.82, y: -0.34, w: 0.62, h: 0.045 },
      { kind: 'rect', x: 0.14, y: -0.34, w: 0.68, h: 0.045 },
      { kind: 'rect', x: -0.38, y: -0.85, w: 0.045, h: 0.42 },
      { kind: 'rect', x: 0.36, y: -0.12, w: 0.045, h: 0.56 },
      { kind: 'rect', x: -0.78, y: 0.38, w: 0.56, h: 0.045 },
      { kind: 'rect', x: 0.04, y: 0.52, w: 0.72, h: 0.045 },
    ]
  }
  // urban_blocks — ruined buildings framing cross-streets
  return [
    { kind: 'rect', x: -0.58, y: -0.56, w: 0.32, h: 0.24 },
    { kind: 'rect', x: 0.24, y: -0.54, w: 0.30, h: 0.26 },
    { kind: 'rect', x: -0.62, y: 0.22, w: 0.34, h: 0.28 },
    { kind: 'rect', x: 0.24, y: 0.24, w: 0.32, h: 0.26 },
    { kind: 'rect', x: -0.14, y: -0.82, w: 0.26, h: 0.16 },
    { kind: 'rect', x: -0.84, y: -0.14, w: 0.16, h: 0.24 },
  ]
}

function rayCircleDist(dx: number, dy: number, cx: number, cy: number, r: number): number | null {
  const b = -(dx * cx + dy * cy)
  const c = cx * cx + cy * cy - r * r
  const disc = b * b - c
  if (disc < 0) return null
  const t = -b - Math.sqrt(disc)
  return t > 0.01 ? t : null
}

function rayRectDist(dx: number, dy: number, rx: number, ry: number, rw: number, rh: number): number | null {
  const minX = rx
  const maxX = rx + rw
  const minY = ry
  const maxY = ry + rh
  let tmin = -Infinity
  let tmax = Infinity

  if (Math.abs(dx) < 1e-8) {
    if (0 < minX || 0 > maxX) return null
  } else {
    const t1 = minX / dx
    const t2 = maxX / dx
    tmin = Math.max(tmin, Math.min(t1, t2))
    tmax = Math.min(tmax, Math.max(t1, t2))
  }

  if (Math.abs(dy) < 1e-8) {
    if (0 < minY || 0 > maxY) return null
  } else {
    const t1 = minY / dy
    const t2 = maxY / dy
    tmin = Math.max(tmin, Math.min(t1, t2))
    tmax = Math.min(tmax, Math.max(t1, t2))
  }

  if (tmax >= Math.max(tmin, 0.01) && tmin > 0.01) {
    return tmin
  }
  return null
}

function castRayNormalized(angleRad: number, obstacles: MapObstacle[], maxNorm: number): number {
  const dx = Math.sin(angleRad)
  const dy = -Math.cos(angleRad)
  let best = maxNorm
  for (const obs of obstacles) {
    const t =
      obs.kind === 'circle'
        ? rayCircleDist(dx, dy, obs.x, obs.y, obs.r)
        : rayRectDist(dx, dy, obs.x, obs.y, obs.w, obs.h)
    if (t !== null && t < best) {
      best = t
    }
  }
  return best
}

function normalizeDeg(deg: number): number {
  let d = deg % 360
  if (d < -180) d += 360
  if (d > 180) d -= 360
  return d
}

function isAngleInArc(targetBearingDeg: number, arcCenterDeg: number, arcWidthDeg: number): boolean {
  if (arcWidthDeg >= 360) return true
  const diff = Math.abs(normalizeDeg(targetBearingDeg - arcCenterDeg))
  return diff <= arcWidthDeg / 2
}

export function SpottingDemo({ datasets, initialUnitId, onOpenDossier }: Props) {
  const [unitId, setUnitId] = useState<string>(initialUnitId)
  const [unitFilter, setUnitFilter] = useState<string>('')
  const [modeIndex, setModeIndex] = useState<number>(0)
  const [terrainId, setTerrainId] = useState<string>(
    datasets.mechanics.spotting_and_vision.terrain_visibility_presets[0].id
  )
  const [exposureId, setExposureId] = useState<string>('baseline')
  const [headingDeg, setHeadingDeg] = useState<number>(0)
  const [disabledArcs, setDisabledArcs] = useState<Record<number, boolean>>({})
  const [showIdRings, setShowIdRings] = useState<boolean>(true)
  const [probe, setProbe] = useState<{ x: number; y: number }>({ x: 0.14, y: -0.34 })

  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    setUnitId(initialUnitId)
    setModeIndex(0)
    setDisabledArcs({})
  }, [initialUnitId])

  const unit: PortalUnit = datasets.unitsById.get(unitId) || datasets.allUnits[0]
  const modes = unit.vision_profile.modes
  const activeMode = modes[Math.min(modeIndex, modes.length - 1)] || modes[0]
  const terrain =
    datasets.mechanics.spotting_and_vision.terrain_visibility_presets.find((t) => t.id === terrainId) ||
    datasets.mechanics.spotting_and_vision.terrain_visibility_presets[0]

  const exposure = datasets.mechanics.spotting_and_vision.action_and_terrain_exposure_modifiers.find(
    (e) => e.id === exposureId
  )
  const expRangeMult = exposure ? exposure.effective_detection_range_multiplier : 1.0
  const expChanceDelta = exposure ? exposure.spotting_chance_delta_pct : 0

  const activeCrewArcs: { arc: CrewArc; index: number }[] = useMemo(
    () =>
      activeMode.crew_arcs
        .map((arc, index) => ({ arc, index }))
        .filter(({ index }) => !disabledArcs[index]),
    [activeMode, disabledArcs]
  )

  // Scale canvas to unit's maximum possible open-terrain detection range so rings fit crisply
  const maxUnitOpenRangeM = useMemo(() => {
    const allMax = Math.max(
      ...unit.vision_profile.modes.flatMap((m) => m.crew_arcs.map((a) => a.max_detection_range_m)),
      800
    )
    return allMax * 1.25
  }, [unit])

  const obstacles = useMemo(
    () => getTerrainObstacles(terrain.demo_obstacle_profile.type),
    [terrain]
  )

  // Evaluate live spotting probability at the probe coordinates
  const probeEval = useMemo(() => {
    const normDist = Math.hypot(probe.x, probe.y)
    const distM = Math.round(normDist * maxUnitOpenRangeM)
    const bearingDeg = ((Math.atan2(probe.x, -probe.y) * 180) / Math.PI + 360) % 360
    const angleRad = Math.atan2(probe.x, -probe.y)
    const rayLimit = castRayNormalized(angleRad, obstacles, 1.4)
    const losBlocked = normDist > rayLimit + 0.008

    if (losBlocked) {
      return {
        distM,
        bearingDeg: Math.round(bearingDeg),
        losBlocked: true,
        chancePct: 0,
        status: 'LOS Blocked by Terrain',
        observingCrew: [] as string[],
        overlapBonus: 0,
      }
    }

    let bestBaseChance = 0
    let identified = false
    const observingCrew: string[] = []

    for (const { arc } of activeCrewArcs) {
      const center = (arc.azimuth_center_deg + headingDeg + 360) % 360
      if (!isAngleInArc(bearingDeg, center, arc.arc_width_deg)) continue
      const effDet = arc.max_detection_range_m * terrain.detection_range_multiplier * expRangeMult
      const effId = arc.max_identification_range_m * terrain.identification_range_multiplier * expRangeMult
      const ratio = distM / Math.max(effDet, 1)

      let ringChance = 0
      if (ratio <= 0.25) ringChance = 100
      else if (ratio <= 0.5) ringChance = 75
      else if (ratio <= 0.75) ringChance = 50
      else if (ratio <= 1.0) ringChance = 25
      else ringChance = 0

      if (ringChance > 0) {
        observingCrew.push(arc.crew_position)
        if (ringChance > bestBaseChance) bestBaseChance = ringChance
        if (distM <= effId) identified = true
      }
    }

    if (observingCrew.length === 0) {
      return {
        distM,
        bearingDeg: Math.round(bearingDeg),
        losBlocked: false,
        chancePct: 0,
        status: '0% — Out of Visual Range / Blind Spot',
        observingCrew,
        overlapBonus: 0,
      }
    }

    const overlapCfg = datasets.mechanics.spotting_and_vision.detection_vs_identification.overlapping_crew_arc_bonus
    const overlapBonus = Math.min(
      Math.max(observingCrew.length - 1, 0) * overlapCfg.per_additional_crew_arc_pct,
      overlapCfg.max_overlap_bonus_pct
    )

    const finalChance = Math.max(0, Math.min(100, bestBaseChance + overlapBonus + expChanceDelta))
    const status =
      finalChance <= 0
        ? '0% — Concealed / Undetected'
        : identified
        ? `Positively Identified (${finalChance}%)`
        : `Detected Only — Unidentified Silhouette (${finalChance}%)`

    return {
      distM,
      bearingDeg: Math.round(bearingDeg),
      losBlocked: false,
      chancePct: finalChance,
      status,
      observingCrew,
      overlapBonus,
    }
  }, [probe, maxUnitOpenRangeM, obstacles, activeCrewArcs, headingDeg, terrain, expRangeMult, expChanceDelta, datasets])

  // Render high-DPI Topographic Spotting Canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const size = canvas.clientWidth || 580
    canvas.width = Math.round(size * dpr)
    canvas.height = Math.round(size * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const cx = size / 2
    const cy = size / 2
    const maxPx = size * 0.46

    // 1. Archival Topographic Parchment Background (tinted slightly by terrain)
    const bgColors: Record<string, string> = {
      open_desert: '#f0e6cc',
      dense_trees: '#e3e4d2',
      hedgerow_grid: '#e7e5d2',
      urban_blocks: '#e6dfd3',
    }
    ctx.fillStyle = bgColors[terrain.demo_obstacle_profile.type] || '#ede5cf'
    ctx.fillRect(0, 0, size, size)

    // Subtle organic topographic elevation contours
    ctx.save()
    ctx.strokeStyle = 'rgba(112, 101, 85, 0.18)'
    ctx.lineWidth = 1
    for (let i = 1; i <= 5; i++) {
      ctx.beginPath()
      ctx.ellipse(cx - size * 0.14, cy + size * 0.1, size * 0.12 * i, size * 0.08 * i, -0.35, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()

    // 2. Transparent Red 0% outer background circle (area where unit will not spot enemies)
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, maxPx, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(198, 40, 40, 0.13)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(198, 40, 40, 0.42)'
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.restore()

    // 3. Ray-marched Concentric Spotting Probability Bands (25% -> 50% -> 75% -> 100%)
    // Clipped cleanly to active crew vision arcs AND terrain LOS blockers!
    const bands = [
      { frac: 1.0, fill: 'rgba(239, 108, 0, 0.22)', stroke: 'rgba(239, 108, 0, 0.72)' }, // 25%
      { frac: 0.75, fill: 'rgba(249, 168, 37, 0.25)', stroke: 'rgba(249, 168, 37, 0.76)' }, // 50%
      { frac: 0.5, fill: 'rgba(124, 179, 66, 0.28)', stroke: 'rgba(124, 179, 66, 0.80)' }, // 75%
      { frac: 0.25, fill: 'rgba(46, 139, 87, 0.36)', stroke: 'rgba(46, 139, 87, 0.88)' }, // 100%
    ]

    const raySteps = 360
    const rayBlockNorm = new Float32Array(raySteps)
    for (let s = 0; s < raySteps; s++) {
      const ang = (s * Math.PI) / 180
      rayBlockNorm[s] = castRayNormalized(ang, obstacles, 1.05)
    }

    // Draw each active crew arc's concentric 25%->100% bands so overlapping crew sectors naturally stack!
    for (const { arc } of activeCrewArcs) {
      const effDetNorm = Math.min(
        (arc.max_detection_range_m * terrain.detection_range_multiplier * expRangeMult) / maxUnitOpenRangeM,
        1.0
      )
      const centerDeg = (arc.azimuth_center_deg + headingDeg + 360) % 360
      const halfArc = arc.arc_width_deg / 2

      const drawSectorPolygon = (radiusNorm: number, fillStyle: string, strokeStyle: string, dashed = false) => {
        ctx.save()
        ctx.beginPath()
        const isFull = arc.arc_width_deg >= 360
        const startDeg = isFull ? 0 : Math.round(centerDeg - halfArc)
        const endDeg = isFull ? 360 : Math.round(centerDeg + halfArc)

        if (!isFull) {
          ctx.moveTo(cx, cy)
        }
        for (let d = startDeg; d <= endDeg; d++) {
          const idx = ((d % 360) + 360) % 360
          const rNorm = Math.min(radiusNorm, rayBlockNorm[idx])
          const rad = (idx * Math.PI) / 180
          const px = cx + Math.sin(rad) * rNorm * maxPx
          const py = cy - Math.cos(rad) * rNorm * maxPx
          if (isFull && d === startDeg) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        if (fillStyle) {
          ctx.fillStyle = fillStyle
          ctx.fill()
        }
        if (strokeStyle) {
          ctx.strokeStyle = strokeStyle
          ctx.lineWidth = dashed ? 1.5 : 1.1
          if (dashed) ctx.setLineDash([5, 4])
          ctx.stroke()
        }
        ctx.restore()
      }

      for (const b of bands) {
        drawSectorPolygon(effDetNorm * b.frac, b.fill, b.stroke)
      }

      // Draw crew-arc boundary accent & dashed Positive Identification threshold
      if (showIdRings) {
        const effIdNorm = Math.min(
          (arc.max_identification_range_m * terrain.identification_range_multiplier * expRangeMult) / maxUnitOpenRangeM,
          1.0
        )
        drawSectorPolygon(effIdNorm, '', arc.color_hint, true)
      }
    }

    // 4. Concentric Range Reference Circles & Meter Labels (100% / 75% / 50% / 25% scale guide)
    ctx.save()
    ctx.strokeStyle = 'rgba(33, 28, 22, 0.22)'
    ctx.lineWidth = 0.85
    ctx.setLineDash([3, 4])
    ctx.font = '600 10px "IBM Plex Mono", monospace'
    ctx.fillStyle = 'rgba(33, 28, 22, 0.68)'
    for (let step = 1; step <= 4; step++) {
      const r = (maxPx * step) / 4
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
      const meters = Math.round((maxUnitOpenRangeM * step) / 4)
      ctx.fillText(`${meters}m`, cx + 4, cy - r + 12)
    }
    ctx.restore()

    // 5. Render Terrain Obstacles on top so players see trees, hedgerows, or urban ruins clearly
    ctx.save()
    for (const obs of obstacles) {
      if (obs.kind === 'circle') {
        const ox = cx + obs.x * maxPx
        const oy = cy + obs.y * maxPx
        const or = obs.r * maxPx
        ctx.beginPath()
        ctx.arc(ox, oy, or, 0, Math.PI * 2)
        ctx.fillStyle = terrain.demo_obstacle_profile.type === 'dense_trees' ? 'rgba(65, 84, 48, 0.72)' : 'rgba(138, 121, 95, 0.65)'
        ctx.fill()
        ctx.strokeStyle = '#2f3d23'
        ctx.lineWidth = 1.1
        ctx.stroke()
      } else {
        const rx = cx + obs.x * maxPx
        const ry = cy + obs.y * maxPx
        const rw = obs.w * maxPx
        const rh = obs.h * maxPx
        ctx.fillStyle =
          terrain.demo_obstacle_profile.type === 'hedgerow_grid'
            ? 'rgba(71, 91, 46, 0.85)'
            : 'rgba(92, 82, 72, 0.86)'
        ctx.fillRect(rx, ry, rw, rh)
        ctx.strokeStyle = '#25201a'
        ctx.lineWidth = 1.2
        ctx.strokeRect(rx, ry, rw, rh)
      }
    }
    ctx.restore()

    // 6. Compass Bearings (N/E/S/W)
    ctx.save()
    ctx.font = '700 11px "IBM Plex Mono", monospace'
    ctx.fillStyle = '#383026'
    ctx.textAlign = 'center'
    ctx.fillText('N (0°)', cx, 16)
    ctx.fillText('S (180°)', cx, size - 6)
    ctx.textAlign = 'left'
    ctx.fillText('W', 8, cy + 4)
    ctx.textAlign = 'right'
    ctx.fillText('E', size - 8, cy + 4)
    ctx.restore()

    // 7. Unit Icon at Exact Center with Heading Arrow
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate((headingDeg * Math.PI) / 180)
    ctx.fillStyle = '#211c16'
    ctx.beginPath()
    ctx.arc(0, 0, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#faf7ef'
    ctx.lineWidth = 2
    ctx.stroke()
    // Forward directional arrow
    ctx.beginPath()
    ctx.moveTo(0, -17)
    ctx.lineTo(-5, -8)
    ctx.lineTo(5, -8)
    ctx.closePath()
    ctx.fillStyle = '#9b3926'
    ctx.fill()
    ctx.restore()

    // 8. Interactive Enemy Contact Probe + Sightline Ray
    const px = cx + probe.x * maxPx
    const py = cy + probe.y * maxPx
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(px, py)
    ctx.strokeStyle = probeEval.losBlocked
      ? 'rgba(198, 40, 40, 0.6)'
      : probeEval.chancePct > 0
      ? 'rgba(46, 139, 87, 0.85)'
      : 'rgba(112, 101, 85, 0.5)'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 3])
    ctx.stroke()
    ctx.setLineDash([])

    ctx.beginPath()
    ctx.arc(px, py, 7, 0, Math.PI * 2)
    ctx.fillStyle = probeEval.chancePct >= 75 ? '#2e8b57' : probeEval.chancePct > 0 ? '#ef6c00' : '#c62828'
    ctx.fill()
    ctx.strokeStyle = '#faf7ef'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
  }, [activeCrewArcs, headingDeg, maxUnitOpenRangeM, obstacles, probe, probeEval, showIdRings, terrain, expRangeMult])

  const updateProbeFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const cx = rect.width / 2
    const cy = rect.height / 2
    const maxPx = rect.width * 0.46
    const nx = (clientX - rect.left - cx) / maxPx
    const ny = (clientY - rect.top - cy) / maxPx
    const mag = Math.hypot(nx, ny)
    const clamped = mag > 1.0 ? { x: nx / mag, y: ny / mag } : { x: nx, y: ny }
    setProbe(clamped)
  }

  const filteredUnits = useMemo(() => {
    const q = unitFilter.trim().toLowerCase()
    if (!q) return datasets.allUnits
    return datasets.allUnits.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.origin_nation.toLowerCase().includes(q) ||
        u.domain.toLowerCase().includes(q) ||
        u.vision_profile.vision_class.toLowerCase().includes(q)
    )
  }, [datasets.allUnits, unitFilter])

  return (
    <div className="spotting-layout">
      {/* LEFT CONTROL PANEL */}
      <aside className="spotting-controls">
        <div className="control-block">
          <span className="field-label">Quick-Pick Vision Archetypes</span>
          <div className="chip-list" style={{ marginTop: 0 }}>
            {QUICK_PICKS.map((qp) => (
              <button
                key={qp.id}
                id={`quick-spot-${qp.id}`}
                className={`tag tag-btn ${unitId === qp.id ? 'tag-olive' : ''}`}
                onClick={() => {
                  setUnitId(qp.id)
                  setModeIndex(0)
                  setDisabledArcs({})
                }}
              >
                {qp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-block">
          <label className="field-label" htmlFor="spotting-unit-search">
            Or Select ANY of the 226 Units (All 4 Domains)
          </label>
          <input
            id="spotting-unit-search"
            className="field-input"
            type="search"
            placeholder="Filter all 226 units..."
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
          />
          <select
            id="spotting-unit-select"
            className="field-select"
            value={unitId}
            onChange={(e) => {
              setUnitId(e.target.value)
              setModeIndex(0)
              setDisabledArcs({})
            }}
          >
            {filteredUnits.map((u) => (
              <option key={u.id} value={u.id}>
                [{u.domain.toUpperCase()}] {u.name} ({u.origin_nation})
              </option>
            ))}
          </select>
        </div>

        {/* VISION MODES (E.G. BUTTONED UP VS UNBUTTONED) */}
        <div className="control-block">
          <span className="field-label">
            Crew Vision Mode ({modes.length} available for this unit)
          </span>
          <div className="segmented-group">
            {modes.map((m, idx) => (
              <button
                key={m.mode_id}
                id={`vision-mode-${m.mode_id}`}
                className={`seg-btn ${modeIndex === idx ? 'active' : ''}`}
                onClick={() => {
                  setModeIndex(idx)
                  setDisabledArcs({})
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
            {activeMode.notes}
          </p>
        </div>

        {/* TERRAIN SELECTOR (4 CAMPAIGN TERRAINS) */}
        <div className="control-block">
          <span className="field-label">Battlefield Terrain (4 Campaign Presets)</span>
          <div className="segmented-group">
            {datasets.mechanics.spotting_and_vision.terrain_visibility_presets.map((t) => (
              <button
                key={t.id}
                id={`terrain-btn-${t.id}`}
                className={`seg-btn ${terrainId === t.id ? 'active' : ''}`}
                onClick={() => setTerrainId(t.id)}
              >
                {t.name.split(' ')[0]}
                {t.id === 'terrain-bocage' ? ' Bocage' : t.id === 'terrain-urban-ruins' ? ' Ruins' : ''}
              </button>
            ))}
          </div>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.77rem', color: 'var(--ink-secondary)' }}>
            <strong>{terrain.name}</strong> ({Math.round(terrain.detection_range_multiplier * 100)}% sightline range):{' '}
            {terrain.concealment_baseline}
          </p>
        </div>

        {/* TARGET ACTION EXPOSURE MODIFIER */}
        <div className="control-block">
          <label className="field-label" htmlFor="exposure-select">
            Enemy Action / Exposure Modifier
          </label>
          <select
            id="exposure-select"
            className="field-select"
            value={exposureId}
            onChange={(e) => setExposureId(e.target.value)}
          >
            <option value="baseline">Baseline Target (Moving Normally — 1.0×)</option>
            {datasets.mechanics.spotting_and_vision.action_and_terrain_exposure_modifiers.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.action} ({ex.spotting_chance_delta_pct >= 0 ? '+' : ''}
                {ex.spotting_chance_delta_pct}% · {ex.effective_detection_range_multiplier}×)
              </option>
            ))}
          </select>
        </div>

        {/* HEADING & INDIVIDUAL CREW ARC LAYERS */}
        <div className="control-block">
          <label className="field-label" htmlFor="heading-slider">
            Unit Facing Bearing: {headingDeg}°
          </label>
          <input
            id="heading-slider"
            type="range"
            min={0}
            max={355}
            step={5}
            value={headingDeg}
            onChange={(e) => setHeadingDeg(Number(e.target.value))}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={showIdRings} onChange={(e) => setShowIdRings(e.target.checked)} />
            Show dashed Positive Identification range rings
          </label>
        </div>

        <div className="control-block">
          <span className="field-label">Crew View Arcs (Toggle Overlapping Crew Layers)</span>
          <div className="crew-toggle-list">
            {activeMode.crew_arcs.map((a, idx) => (
              <label key={idx} className="crew-toggle-row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!disabledArcs[idx]}
                  onChange={() =>
                    setDisabledArcs((prev) => ({
                      ...prev,
                      [idx]: !prev[idx],
                    }))
                  }
                />
                <span className="crew-swatch" style={{ background: a.color_hint }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.77rem' }}>
                    {a.crew_position} ({a.arc_width_deg}°)
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>
                    {Math.round(a.max_detection_range_m * terrain.detection_range_multiplier * expRangeMult)}m detect ·{' '}
                    {Math.round(a.max_identification_range_m * terrain.identification_range_multiplier * expRangeMult)}m ID
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>
      </aside>

      {/* RIGHT TOPOGRAPHIC VISUALIZER */}
      <div className="canvas-panel" data-folder-tab="FM 6-40 · OPTICS & LOS PLOT">
        <div className="canvas-header">
          <div>
            <span className="manual-code">
              UNIT-CENTERED SPOTTING & OPTICS PLOT · {unit.vision_profile.vision_class.replace(/_/g, ' ').toUpperCase()}
            </span>
            <h3 style={{ fontSize: '1.18rem' }}>
              {unit.name} — {activeMode.label}
            </h3>
          </div>
          <button className="btn btn-sm" onClick={() => onOpenDossier(unit.id)}>
            Open Unit Dossier
          </button>
        </div>

        <div
          className="canvas-wrap"
          onClick={(e) => updateProbeFromPointer(e.clientX, e.clientY)}
          onMouseMove={(e) => {
            if (e.buttons === 1) updateProbeFromPointer(e.clientX, e.clientY)
          }}
        >
          <canvas
            ref={canvasRef}
            id="spotting-visualizer-canvas"
            className="spotting-canvas"
            aria-label={`Interactive spotting diagram for ${unit.name}`}
          />
        </div>

        {/* CONCENTRIC RING LEGEND (100% GREEN -> 0% RED) */}
        <div className="ring-legend">
          {datasets.mechanics.spotting_and_vision.probability_rings.map((r) => (
            <span key={r.id} className="legend-chip">
              <span className="legend-dot" style={{ background: r.color_rgba, borderColor: r.color_hex }} />
              <strong>{r.spotting_chance_pct}%</strong> {r.spotting_chance_pct === 100 ? '(Innermost)' : r.spotting_chance_pct === 0 ? '(No Spot / Blind Spot)' : ''}
            </span>
          ))}
          <span className="legend-chip">
            <span style={{ borderBottom: '2px dashed #1565c0', width: '16px', display: 'inline-block' }} />
            Positive ID Limit
          </span>
        </div>

        {/* LIVE PROBE READOUT */}
        <div className="probe-readout">
          <div className="stat-mini">
            <span className="stat-mini-label">Click / Drag Probe Result</span>
            <span
              className="stat-mini-val"
              style={{
                color:
                  probeEval.chancePct >= 75
                    ? 'var(--spot-100)'
                    : probeEval.chancePct > 0
                    ? 'var(--spot-25)'
                    : 'var(--spot-0)',
              }}
            >
              {probeEval.status}
            </span>
          </div>
          <div className="stat-mini">
            <span className="stat-mini-label">Range & Bearing</span>
            <span className="stat-mini-val">
              {probeEval.distM.toLocaleString()} m · {probeEval.bearingDeg}°
            </span>
          </div>
          <div className="stat-mini">
            <span className="stat-mini-label">Crew Observing ({probeEval.observingCrew.length})</span>
            <span className="stat-mini-val">
              {probeEval.observingCrew.length > 0
                ? `${probeEval.observingCrew.length} station${probeEval.observingCrew.length > 1 ? 's' : ''}${probeEval.overlapBonus > 0 ? ` (+${probeEval.overlapBonus}% overlap)` : ''}`
                : 'None (Blind Spot / Blocked)'}
            </span>
          </div>
          <div className="stat-mini">
            <span className="stat-mini-label">Radio Intel Relay</span>
            <span className="stat-mini-val">
              {unit.vision_profile.has_radio ? 'Radio Equipped' : 'Local LOS / Signals Only'}
            </span>
          </div>
        </div>

        <p style={{ margin: '0.65rem 0 0', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
          <strong>Tip:</strong> Click or drag anywhere on the map to place the Enemy Contact probe. Compare{' '}
          <em>Buttoned Up</em> vs. <em>Unbuttoned</em> on tanks (especially Early T-34-76 vs. Panther), or switch to{' '}
          <em>Normandy Bocage</em> and <em>Urban Ruins</em> to inspect hard line-of-sight shadow corridors.
        </p>
      </div>
    </div>
  )
}
