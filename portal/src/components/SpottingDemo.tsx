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

const SMOKE_PLUME_CIRCLES: ObstacleCircle[] = [
  { kind: 'circle', x: -0.22, y: -0.34, r: 0.10 },
  { kind: 'circle', x: -0.10, y: -0.38, r: 0.11 },
  { kind: 'circle', x: 0.03, y: -0.35, r: 0.095 },
]

const DUST_PLUME_CIRCLES: ObstacleCircle[] = [
  { kind: 'circle', x: 0.24, y: -0.22, r: 0.10 },
  { kind: 'circle', x: 0.35, y: -0.13, r: 0.11 },
  { kind: 'circle', x: 0.43, y: -0.01, r: 0.095 },
]

function rayIntersectsCirclesBefore(angleRad: number, circles: ObstacleCircle[], distNorm: number): boolean {
  const dx = Math.sin(angleRad)
  const dy = -Math.cos(angleRad)
  for (const c of circles) {
    // Also check if probe lies directly inside the plume circle
    const px = dx * distNorm
    const py = dy * distNorm
    if (Math.hypot(px - c.x, py - c.y) <= c.r) return true
    const t = rayCircleDist(dx, dy, c.x, c.y, c.r)
    if (t !== null && t < distNorm) return true
  }
  return false
}

// Neutral top-down line-drawn tactical map (blue rivers, black roads, no nations marked)
function drawLineDrawnTacticalMap(
  ctx: CanvasRenderingContext2D,
  size: number,
  cx: number,
  cy: number,
  maxPx: number,
  terrainType: TerrainPreset['demo_obstacle_profile']['type'],
  isNight: boolean
) {
  const toX = (nx: number) => cx + nx * maxPx
  const toY = (ny: number) => cy + ny * maxPx

  // 1. Clean archival drafting-paper base (or dark slate night-map base)
  ctx.fillStyle = isNight ? '#1f2833' : '#f5f1e6'
  ctx.fillRect(0, 0, size, size)

  // 2. Clip map linework neatly inside the printed neatline frame (no political/nation markings)
  ctx.save()
  ctx.beginPath()
  ctx.rect(5, 5, size - 10, size - 10)
  ctx.clip()

  ctx.save()
  ctx.strokeStyle = isNight ? 'rgba(180, 198, 218, 0.11)' : 'rgba(60, 54, 46, 0.10)'
  ctx.lineWidth = 0.75
  const gridStep = size / 8
  for (let i = 1; i < 8; i++) {
    const pos = Math.round(i * gridStep) + 0.5
    ctx.beginPath()
    ctx.moveTo(pos, 5)
    ctx.lineTo(pos, size - 5)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(5, pos)
    ctx.lineTo(size - 5, pos)
    ctx.stroke()
  }
  ctx.restore()

  // 3. Faint hand-drawn pencil elevation contour lines & terrain line-work
  const drawSmoothPolyline = (pts: [number, number][]) => {
    if (pts.length < 2) return
    ctx.beginPath()
    ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]))
    if (pts.length === 2) {
      ctx.lineTo(toX(pts[1][0]), toY(pts[1][1]))
      return
    }
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2
      const my = (pts[i][1] + pts[i + 1][1]) / 2
      ctx.quadraticCurveTo(toX(pts[i][0]), toY(pts[i][1]), toX(mx), toY(my))
    }
    const last = pts[pts.length - 1]
    ctx.lineTo(toX(last[0]), toY(last[1]))
  }

  ctx.save()
  ctx.strokeStyle = isNight ? 'rgba(186, 202, 218, 0.14)' : 'rgba(128, 114, 92, 0.24)'
  ctx.lineWidth = 0.9
  const contourLoops: { x: number; y: number; rx: number; ry: number; rot: number }[] =
    terrainType === 'open_desert'
      ? [
          { x: -0.58, y: -0.44, rx: 0.28, ry: 0.16, rot: -0.4 },
          { x: -0.58, y: -0.44, rx: 0.44, ry: 0.26, rot: -0.4 },
          { x: 0.62, y: 0.36, rx: 0.22, ry: 0.14, rot: 0.3 },
        ]
      : terrainType === 'dense_trees'
      ? [
          { x: -0.46, y: -0.34, rx: 0.34, ry: 0.22, rot: -0.25 },
          { x: 0.48, y: -0.38, rx: 0.28, ry: 0.18, rot: 0.35 },
          { x: -0.36, y: 0.56, rx: 0.30, ry: 0.18, rot: 0.15 },
        ]
      : terrainType === 'hedgerow_grid'
      ? [
          { x: -0.42, y: 0.24, rx: 0.38, ry: 0.22, rot: -0.15 },
          { x: 0.44, y: -0.28, rx: 0.32, ry: 0.20, rot: 0.2 },
        ]
      : [
          { x: -0.52, y: -0.42, rx: 0.36, ry: 0.24, rot: -0.2 },
        ]

  for (const loop of contourLoops) {
    ctx.beginPath()
    ctx.ellipse(toX(loop.x), toY(loop.y), loop.rx * maxPx, loop.ry * maxPx, loop.rot, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Subtle agricultural parcel lines for hedgerow countryside
  if (terrainType === 'hedgerow_grid') {
    ctx.strokeStyle = isNight ? 'rgba(175, 194, 210, 0.14)' : 'rgba(92, 86, 74, 0.18)'
    ctx.lineWidth = 0.8
    ctx.setLineDash([2, 3])
    const fieldLines: [number, number][][] = [
      [[-0.86, -0.02], [-0.22, -0.02]],
      [[0.12, 0.14], [0.84, 0.14]],
      [[-0.64, -0.92], [-0.64, -0.36]],
      [[0.62, -0.90], [0.62, -0.36]],
      [[-0.58, 0.40], [-0.58, 0.94]],
      [[0.36, 0.54], [0.36, 0.96]],
    ]
    for (const fl of fieldLines) {
      drawSmoothPolyline(fl)
      ctx.stroke()
    }
    ctx.setLineDash([])
  }
  ctx.restore()

  // 4. BLUE LINE-DRAWN RIVERS & STREAMS
  const drawRiver = (pts: [number, number][], widthPx: number, isStream = false) => {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // Outer blue bank casing
    drawSmoothPolyline(pts)
    ctx.strokeStyle = isNight ? '#5fa8eb' : '#1e5fa0'
    ctx.lineWidth = widthPx + 2.4
    ctx.stroke()

    // Light blue water body fill
    drawSmoothPolyline(pts)
    ctx.strokeStyle = isNight ? '#2a5885' : '#b8d9f4'
    ctx.lineWidth = Math.max(widthPx - 0.6, 1.8)
    ctx.stroke()

    // Fine blue current/flow centerline
    if (!isStream && widthPx >= 5) {
      drawSmoothPolyline(pts)
      ctx.strokeStyle = isNight ? 'rgba(155, 206, 250, 0.55)' : 'rgba(30, 95, 160, 0.48)'
      ctx.lineWidth = 0.9
      ctx.setLineDash([7, 5])
      ctx.stroke()
      ctx.setLineDash([])
    }
    ctx.restore()
  }

  if (terrainType === 'open_desert') {
    // Broad winding blue river along eastern flank + southern tributary
    drawRiver(
      [
        [0.98, -0.78],
        [0.68, -0.44],
        [0.54, -0.14],
        [0.48, 0.22],
        [0.36, 0.54],
        [0.16, 1.12],
      ],
      8.5
    )
    drawRiver(
      [
        [-0.56, 1.12],
        [-0.22, 0.84],
        [0.08, 0.68],
        [0.36, 0.54],
      ],
      3.8,
      true
    )
  } else if (terrainType === 'dense_trees') {
    // Meandering woodland river + northern brook
    drawRiver(
      [
        [-1.12, -0.56],
        [-0.68, -0.34],
        [-0.36, -0.06],
        [0.06, 0.22],
        [0.52, 0.36],
        [0.82, 0.62],
        [1.12, 0.78],
      ],
      7.5
    )
    drawRiver(
      [
        [0.42, -1.12],
        [0.36, -0.64],
        [0.18, -0.18],
        [0.06, 0.22],
      ],
      3.4,
      true
    )
  } else if (terrainType === 'hedgerow_grid') {
    // Northern countryside river + southeastern brook
    drawRiver(
      [
        [-1.12, -0.68],
        [-0.66, -0.56],
        [-0.22, -0.62],
        [0.18, -0.64],
        [0.64, -0.54],
        [1.12, -0.46],
      ],
      7.2
    )
    drawRiver(
      [
        [0.52, 1.12],
        [0.48, 0.78],
        [0.74, 0.66],
        [1.12, 0.58],
      ],
      3.6,
      true
    )
  } else {
    // Urban river sweeping along the eastern side of the town
    drawRiver(
      [
        [0.88, -1.12],
        [0.82, -0.56],
        [0.75, -0.10],
        [0.71, 0.32],
        [0.58, 0.74],
        [0.34, 1.12],
      ],
      11.5
    )
  }

  // 5. BLACK LINE-DRAWN ROADS, SECONDARY LANES & TRACKS
  const drawPrimaryRoad = (pts: [number, number][], widthPx = 4.6) => {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (isNight) {
      // Subtle pale shoulder outline so black ink roads remain crisp on dark night maps
      drawSmoothPolyline(pts)
      ctx.strokeStyle = 'rgba(205, 218, 232, 0.45)'
      ctx.lineWidth = widthPx + 2.6
      ctx.stroke()
    }

    // Crisp black outer road lines
    drawSmoothPolyline(pts)
    ctx.strokeStyle = '#141414'
    ctx.lineWidth = widthPx + 1.4
    ctx.stroke()

    // Narrow roadbed interior creating classic double-line black cartographic road
    drawSmoothPolyline(pts)
    ctx.strokeStyle = isNight ? '#354252' : '#f7f4ec'
    ctx.lineWidth = Math.max(widthPx - 1.6, 1.5)
    ctx.stroke()
    ctx.restore()
  }

  const drawSecondaryRoad = (pts: [number, number][], dashed = false) => {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    drawSmoothPolyline(pts)
    if (isNight) {
      ctx.strokeStyle = 'rgba(215, 226, 238, 0.55)'
      ctx.lineWidth = dashed ? 2.4 : 3.2
      if (dashed) ctx.setLineDash([5, 5])
      ctx.stroke()
    }
    ctx.strokeStyle = '#161616'
    ctx.lineWidth = dashed ? 1.4 : 2.1
    if (dashed) ctx.setLineDash([5, 5])
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()
  }

  // Classic military cartography bridge ticks (`] [`) where a black road crosses a blue river
  const drawBridgeSymbol = (nx: number, ny: number, angleRad: number, spanPx = 11) => {
    ctx.save()
    ctx.translate(toX(nx), toY(ny))
    ctx.rotate(angleRad)
    ctx.strokeStyle = isNight ? '#dce6f2' : '#121212'
    ctx.fillStyle = isNight ? '#2b3644' : '#f5f1e6'
    ctx.lineWidth = 1.6
    // Clear deck across river
    ctx.fillRect(-spanPx / 2, -3.5, spanPx, 7)
    // Parallel bridge deck rails with flared wing walls
    ctx.beginPath()
    ctx.moveTo(-spanPx / 2 - 2.5, -5.5)
    ctx.lineTo(-spanPx / 2, -3.5)
    ctx.lineTo(spanPx / 2, -3.5)
    ctx.lineTo(spanPx / 2 + 2.5, -5.5)

    ctx.moveTo(-spanPx / 2 - 2.5, 5.5)
    ctx.lineTo(-spanPx / 2, 3.5)
    ctx.lineTo(spanPx / 2, 3.5)
    ctx.lineTo(spanPx / 2 + 2.5, 5.5)
    ctx.stroke()
    ctx.restore()
  }

  if (terrainType === 'open_desert') {
    drawPrimaryRoad([
      [-1.12, 0.24],
      [-0.48, 0.12],
      [0.0, 0.0],
      [0.54, -0.14],
      [1.12, -0.26],
    ])
    drawSecondaryRoad([
      [-0.22, -1.12],
      [-0.14, -0.46],
      [0.0, 0.0],
      [-0.08, 0.56],
      [-0.18, 1.12],
    ])
    drawSecondaryRoad(
      [
        [-1.12, -0.68],
        [-0.44, -0.64],
        [-0.14, -0.46],
      ],
      true
    )
    drawBridgeSymbol(0.54, -0.14, -0.24, 13)
    drawBridgeSymbol(-0.14, 0.78, 1.48, 9)
  } else if (terrainType === 'dense_trees') {
    drawPrimaryRoad([
      [-1.12, 0.34],
      [-0.36, 0.12],
      [0.0, 0.0],
      [0.44, -0.14],
      [1.12, -0.18],
    ])
    drawSecondaryRoad([
      [-0.12, -1.12],
      [-0.08, -0.42],
      [0.0, 0.0],
      [0.02, 0.54],
      [0.08, 1.12],
    ])
    drawSecondaryRoad(
      [
        [-0.08, -0.42],
        [0.42, -0.58],
        [1.12, -0.74],
      ],
      true
    )
    drawBridgeSymbol(0.01, 0.20, 1.54, 12)
    drawBridgeSymbol(0.22, -0.07, -0.32, 9)
  } else if (terrainType === 'hedgerow_grid') {
    // Roads thread cleanly through the hedgerow lanes
    drawPrimaryRoad([
      [-1.12, 0.04],
      [-0.46, 0.02],
      [0.0, 0.0],
      [0.20, -0.16],
      [0.64, -0.18],
      [1.12, -0.16],
    ])
    drawPrimaryRoad(
      [
        [-0.05, -1.12],
        [-0.03, -0.62],
        [-0.02, -0.34],
        [0.0, 0.0],
        [-0.06, 0.48],
        [-0.10, 1.12],
      ],
      4.0
    )
    drawSecondaryRoad(
      [
        [-0.06, 0.48],
        [-0.58, 0.72],
        [-1.12, 0.82],
      ],
      true
    )
    drawBridgeSymbol(-0.03, -0.62, 1.55, 12)
  } else {
    // Urban road grid framing city blocks + bridges over the eastern river
    drawPrimaryRoad(
      [
        [-1.12, 0.14],
        [-0.64, 0.12],
        [-0.32, 0.0],
        [0.0, 0.0],
        [0.74, 0.0],
        [1.12, 0.0],
      ],
      5.2
    )
    drawPrimaryRoad(
      [
        [0.20, -1.12],
        [0.18, -0.62],
        [0.0, -0.44],
        [0.0, 0.0],
        [0.0, 0.60],
        [0.0, 1.12],
      ],
      5.0
    )
    // Secondary urban cross-streets framing the blocks
    drawSecondaryRoad([
      [-1.12, -0.60],
      [0.62, -0.60],
      [1.12, -0.56],
    ])
    drawSecondaryRoad([
      [-1.12, 0.58],
      [0.64, 0.58],
      [1.12, 0.62],
    ])
    drawSecondaryRoad([
      [-0.64, -1.12],
      [-0.64, 1.12],
    ])
    drawSecondaryRoad([
      [0.60, -0.60],
      [0.60, 0.58],
    ])
    drawBridgeSymbol(0.74, 0.0, 0, 15)
    drawBridgeSymbol(0.64, 0.59, 0.08, 13)
    drawBridgeSymbol(0.82, -0.58, 0.06, 13)
  }

  ctx.restore()

  // Crisp outer neatline border frame
  ctx.save()
  ctx.strokeStyle = isNight ? 'rgba(200, 214, 230, 0.40)' : 'rgba(30, 28, 24, 0.52)'
  ctx.lineWidth = 1.2
  ctx.strokeRect(4.5, 4.5, size - 9, size - 9)
  ctx.restore()
}

export function SpottingDemo({ datasets, initialUnitId, onOpenDossier }: Props) {
  const [unitId, setUnitId] = useState<string>(initialUnitId)
  const [unitFilter, setUnitFilter] = useState<string>('')
  const [modeIndex, setModeIndex] = useState<number>(0)
  const [terrainId, setTerrainId] = useState<string>(
    datasets.mechanics.spotting_and_vision.terrain_visibility_presets[0].id
  )
  const [envId, setEnvId] = useState<string>('env-clear-day')
  const [showSmokePlume, setShowSmokePlume] = useState<boolean>(false)
  const [showDustPlume, setShowDustPlume] = useState<boolean>(false)
  const [activeConcealment, setActiveConcealment] = useState<Record<string, boolean>>({})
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

  const concealCfg = datasets.mechanics.spotting_and_vision.concealment_and_obscuration_modifiers
  const envList = concealCfg?.environmental_obscurants ?? []
  const concList = concealCfg?.unit_concealment_modifiers ?? []
  const dustCfg = concealCfg?.localized_battlefield_plumes.find((p) => p.id === 'plume-other-unit-dust')

  const activeEnv = envList.find((e) => e.id === envId) || envList[0]
  const envDetMult = activeEnv ? activeEnv.effective_detection_range_multiplier : 1.0
  const envIdMult = activeEnv ? activeEnv.effective_identification_range_multiplier : 1.0
  const envChanceDelta = activeEnv ? activeEnv.spotting_chance_delta_pct : 0

  const selectedConcealItems = concList.filter((c) => activeConcealment[c.id])
  const concDetMult = Math.max(
    0.22,
    selectedConcealItems.reduce((acc, c) => acc * c.effective_detection_range_multiplier, 1.0)
  )
  const concIdMult = Math.max(
    0.2,
    selectedConcealItems.reduce((acc, c) => acc * c.effective_identification_range_multiplier, 1.0)
  )
  const concChanceDelta = selectedConcealItems.reduce((acc, c) => acc + c.spotting_chance_delta_pct, 0)

  const exposure = datasets.mechanics.spotting_and_vision.action_and_terrain_exposure_modifiers.find(
    (e) => e.id === exposureId
  )
  const expRangeMult = exposure ? exposure.effective_detection_range_multiplier : 1.0
  const expChanceDelta = exposure ? exposure.spotting_chance_delta_pct : 0

  const totalDetMult = terrain.detection_range_multiplier * envDetMult * concDetMult * expRangeMult
  const totalIdMult = terrain.identification_range_multiplier * envIdMult * concIdMult * expRangeMult
  const totalChanceDelta = envChanceDelta + concChanceDelta + expChanceDelta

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

  const blockingObstacles = useMemo(
    () => (showSmokePlume ? [...obstacles, ...SMOKE_PLUME_CIRCLES] : obstacles),
    [obstacles, showSmokePlume]
  )

  // Evaluate live spotting probability at the probe coordinates
  const probeEval = useMemo(() => {
    const normDist = Math.hypot(probe.x, probe.y)
    const distM = Math.round(normDist * maxUnitOpenRangeM)
    const bearingDeg = ((Math.atan2(probe.x, -probe.y) * 180) / Math.PI + 360) % 360
    const angleRad = Math.atan2(probe.x, -probe.y)

    const terrainRayLimit = castRayNormalized(angleRad, obstacles, 1.4)
    const terrainBlocked = normDist > terrainRayLimit + 0.008
    const smokeHit = showSmokePlume && rayIntersectsCirclesBefore(angleRad, SMOKE_PLUME_CIRCLES, normDist)
    const dustHit = showDustPlume && rayIntersectsCirclesBefore(angleRad, DUST_PLUME_CIRCLES, normDist)

    if (terrainBlocked) {
      return {
        distM,
        bearingDeg: Math.round(bearingDeg),
        losBlocked: true,
        chancePct: 0,
        status: 'LOS Blocked by Terrain',
        observingCrew: [] as string[],
        overlapBonus: 0,
        obscurantNote: 'Hard terrain cover',
      }
    }

    if (smokeHit) {
      return {
        distM,
        bearingDeg: Math.round(bearingDeg),
        losBlocked: true,
        chancePct: 0,
        status: '0% — Obscured by Unit Smoke Screen',
        observingCrew: [] as string[],
        overlapBonus: 0,
        obscurantNote: 'Unit Smoke Plume (-85% / LOS blocked)',
      }
    }

    const dustDetMult = dustHit ? dustCfg?.effective_detection_range_multiplier ?? 0.62 : 1.0
    const dustIdMult = dustHit ? dustCfg?.effective_identification_range_multiplier ?? 0.55 : 1.0
    const dustDelta = dustHit ? dustCfg?.spotting_chance_delta_pct ?? -25 : 0

    let bestBaseChance = 0
    let identified = false
    const observingCrew: string[] = []

    for (const { arc } of activeCrewArcs) {
      const center = (arc.azimuth_center_deg + headingDeg + 360) % 360
      if (!isAngleInArc(bearingDeg, center, arc.arc_width_deg)) continue
      const effDet = arc.max_detection_range_m * totalDetMult * dustDetMult
      const effId = arc.max_identification_range_m * totalIdMult * dustIdMult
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

    const notes: string[] = []
    if (activeEnv && activeEnv.id !== 'env-clear-day') notes.push(activeEnv.name.split('—')[0].trim())
    if (dustHit) notes.push('Drifting Dust (-25%)')
    for (const c of selectedConcealItems) notes.push(c.name.split('(')[0].trim())
    const obscurantNote = notes.length > 0 ? notes.join(' · ') : 'Clear daylight / Unconcealed'

    if (observingCrew.length === 0) {
      return {
        distM,
        bearingDeg: Math.round(bearingDeg),
        losBlocked: false,
        chancePct: 0,
        status: '0% — Out of Visual Range / Blind Spot',
        observingCrew,
        overlapBonus: 0,
        obscurantNote,
      }
    }

    const overlapCfg = datasets.mechanics.spotting_and_vision.detection_vs_identification.overlapping_crew_arc_bonus
    const overlapBonus = Math.min(
      Math.max(observingCrew.length - 1, 0) * overlapCfg.per_additional_crew_arc_pct,
      overlapCfg.max_overlap_bonus_pct
    )

    const finalChance = Math.max(0, Math.min(100, bestBaseChance + overlapBonus + totalChanceDelta + dustDelta))
    const status =
      finalChance <= 0
        ? '0% — Concealed / Obscured'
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
      obscurantNote,
    }
  }, [
    probe,
    maxUnitOpenRangeM,
    obstacles,
    showSmokePlume,
    showDustPlume,
    dustCfg,
    activeCrewArcs,
    headingDeg,
    totalDetMult,
    totalIdMult,
    totalChanceDelta,
    activeEnv,
    selectedConcealItems,
    datasets,
  ])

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
    const isNight = envId === 'env-night'

    // 1. Neutral Top-Down Line-Drawn Tactical Map Background (blue rivers, black roads, no nations marked)
    drawLineDrawnTacticalMap(ctx, size, cx, cy, maxPx, terrain.demo_obstacle_profile.type, isNight)

    // 2. Transparent Red 0% outer background circle (area where unit will not spot enemies)
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, maxPx, 0, Math.PI * 2)
    ctx.fillStyle = isNight ? 'rgba(198, 40, 40, 0.20)' : 'rgba(198, 40, 40, 0.10)'
    ctx.fill()
    ctx.strokeStyle = isNight ? 'rgba(239, 108, 108, 0.55)' : 'rgba(198, 40, 40, 0.42)'
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.restore()

    // 3. Ray-marched Concentric Spotting Probability Bands (25% -> 50% -> 75% -> 100%)
    // Clipped cleanly to active crew vision arcs, terrain LOS blockers, AND active unit smoke screens!
    const bands = [
      { frac: 1.0, fill: 'rgba(239, 108, 0, 0.21)', stroke: 'rgba(239, 108, 0, 0.78)' }, // 25%
      { frac: 0.75, fill: 'rgba(249, 168, 37, 0.23)', stroke: 'rgba(249, 168, 37, 0.80)' }, // 50%
      { frac: 0.5, fill: 'rgba(124, 179, 66, 0.26)', stroke: 'rgba(124, 179, 66, 0.84)' }, // 75%
      { frac: 0.25, fill: 'rgba(46, 139, 87, 0.34)', stroke: 'rgba(46, 139, 87, 0.92)' }, // 100%
    ]

    const raySteps = 360
    const rayBlockNorm = new Float32Array(raySteps)
    const rayDustMult = new Float32Array(raySteps)
    const dustMultVal = dustCfg?.effective_detection_range_multiplier ?? 0.62
    for (let s = 0; s < raySteps; s++) {
      const ang = (s * Math.PI) / 180
      rayBlockNorm[s] = castRayNormalized(ang, blockingObstacles, 1.05)
      rayDustMult[s] =
        showDustPlume && rayIntersectsCirclesBefore(ang, DUST_PLUME_CIRCLES, 1.05) ? dustMultVal : 1.0
    }

    // Draw each active crew arc's concentric 25%->100% bands so overlapping crew sectors naturally stack!
    for (const { arc } of activeCrewArcs) {
      const effDetNorm = Math.min((arc.max_detection_range_m * totalDetMult) / maxUnitOpenRangeM, 1.0)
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
          const rNorm = Math.min(radiusNorm * rayDustMult[idx], rayBlockNorm[idx])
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
        const effIdNorm = Math.min((arc.max_identification_range_m * totalIdMult) / maxUnitOpenRangeM, 1.0)
        drawSectorPolygon(effIdNorm, '', isNight ? '#90caf9' : arc.color_hint, true)
      }
    }

    // 4. Concentric Range Reference Circles & Meter Labels (100% / 75% / 50% / 25% scale guide)
    ctx.save()
    ctx.strokeStyle = isNight ? 'rgba(235, 240, 246, 0.24)' : 'rgba(33, 28, 22, 0.24)'
    ctx.lineWidth = 0.85
    ctx.setLineDash([3, 4])
    ctx.font = '600 10px "IBM Plex Mono", monospace'
    ctx.fillStyle = isNight ? 'rgba(235, 240, 246, 0.84)' : 'rgba(33, 28, 22, 0.74)'
    for (let step = 1; step <= 4; step++) {
      const r = (maxPx * step) / 4
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
      const meters = Math.round((maxUnitOpenRangeM * step) / 4)
      ctx.fillText(`${meters}m`, cx + 4, cy - r + 12)
    }
    ctx.restore()

    // 5. Render Terrain Obstacles in matching top-down line-drawn cartographic style
    ctx.save()
    for (const obs of obstacles) {
      if (obs.kind === 'circle') {
        const ox = cx + obs.x * maxPx
        const oy = cy + obs.y * maxPx
        const or = obs.r * maxPx
        const isTrees = terrain.demo_obstacle_profile.type === 'dense_trees'

        ctx.beginPath()
        ctx.arc(ox, oy, or, 0, Math.PI * 2)
        ctx.fillStyle = isTrees
          ? isNight
            ? 'rgba(54, 78, 52, 0.78)'
            : 'rgba(116, 138, 96, 0.36)'
          : isNight
          ? 'rgba(92, 86, 76, 0.72)'
          : 'rgba(164, 148, 122, 0.34)'
        ctx.fill()
        ctx.strokeStyle = isNight ? '#b9c9d8' : '#23201c'
        ctx.lineWidth = 1.2
        ctx.stroke()

        // Inner cartographic line detail (canopy ring + trunk dot for woods, ridge hachures for desert rock)
        if (isTrees) {
          ctx.beginPath()
          ctx.arc(ox, oy, or * 0.58, 0.4, Math.PI * 1.75)
          ctx.strokeStyle = isNight ? 'rgba(185, 205, 185, 0.65)' : 'rgba(35, 52, 28, 0.62)'
          ctx.lineWidth = 0.9
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(ox, oy, 1.8, 0, Math.PI * 2)
          ctx.fillStyle = isNight ? '#d2e0cc' : '#23201c'
          ctx.fill()
        } else {
          ctx.strokeStyle = isNight ? 'rgba(205, 214, 224, 0.55)' : 'rgba(42, 36, 28, 0.55)'
          ctx.lineWidth = 0.85
          for (let a = 0; a < 6; a++) {
            const ang = (a * Math.PI) / 3
            ctx.beginPath()
            ctx.moveTo(ox + Math.cos(ang) * (or * 0.45), oy + Math.sin(ang) * (or * 0.45))
            ctx.lineTo(ox + Math.cos(ang) * (or * 0.92), oy + Math.sin(ang) * (or * 0.92))
            ctx.stroke()
          }
        }
      } else {
        const rx = cx + obs.x * maxPx
        const ry = cy + obs.y * maxPx
        const rw = obs.w * maxPx
        const rh = obs.h * maxPx
        const isHedge = terrain.demo_obstacle_profile.type === 'hedgerow_grid'

        ctx.fillStyle = isHedge
          ? isNight
            ? 'rgba(56, 78, 48, 0.84)'
            : 'rgba(98, 120, 74, 0.52)'
          : isNight
          ? 'rgba(72, 76, 84, 0.86)'
          : 'rgba(186, 178, 166, 0.68)'
        ctx.fillRect(rx, ry, rw, rh)

        // Diagonal architectural hatching clipped inside the footprint
        ctx.save()
        ctx.beginPath()
        ctx.rect(rx, ry, rw, rh)
        ctx.clip()
        ctx.strokeStyle = isNight ? 'rgba(200, 214, 228, 0.40)' : 'rgba(30, 26, 22, 0.45)'
        ctx.lineWidth = 0.85
        const step = isHedge ? 6 : 7
        for (let d = -rh; d < rw + rh; d += step) {
          ctx.beginPath()
          ctx.moveTo(rx + d, ry)
          ctx.lineTo(rx + d - rh, ry + rh)
          ctx.stroke()
        }
        ctx.restore()

        ctx.strokeStyle = isNight ? '#cad6e2' : '#1b1916'
        ctx.lineWidth = 1.3
        ctx.strokeRect(rx, ry, rw, rh)
      }
    }
    ctx.restore()

    // 5b. Render Active Localized Battlefield Plumes (Unit Smoke Screen & Drifting Dust Cloud)
    if (showSmokePlume) {
      ctx.save()
      for (const s of SMOKE_PLUME_CIRCLES) {
        ctx.beginPath()
        ctx.arc(cx + s.x * maxPx, cy + s.y * maxPx, s.r * maxPx, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(232, 236, 238, 0.80)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(95, 104, 112, 0.75)'
        ctx.setLineDash([4, 3])
        ctx.lineWidth = 1.2
        ctx.stroke()
      }
      ctx.setLineDash([])
      ctx.font = '700 9px "IBM Plex Mono", monospace'
      ctx.fillStyle = '#2c353d'
      ctx.textAlign = 'center'
      ctx.fillText('SMOKE SCREEN', cx - 0.1 * maxPx, cy - 0.37 * maxPx)
      ctx.restore()
    }

    if (showDustPlume) {
      ctx.save()
      for (const d of DUST_PLUME_CIRCLES) {
        ctx.beginPath()
        ctx.arc(cx + d.x * maxPx, cy + d.y * maxPx, d.r * maxPx, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(194, 162, 112, 0.56)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(138, 104, 54, 0.72)'
        ctx.setLineDash([3, 3])
        ctx.lineWidth = 1.1
        ctx.stroke()
      }
      ctx.setLineDash([])
      ctx.font = '700 9px "IBM Plex Mono", monospace'
      ctx.fillStyle = isNight ? '#f6e7c8' : '#573f1b'
      ctx.textAlign = 'center'
      ctx.fillText('DRIFTING DUST', cx + 0.34 * maxPx, cy - 0.12 * maxPx)
      ctx.restore()
    }

    // 5c. Atmospheric Weather Wash (Rain / Heavy Fog / Sandstorm)
    if (envId === 'env-weather-rain-snow') {
      ctx.save()
      ctx.fillStyle = 'rgba(72, 96, 116, 0.12)'
      ctx.fillRect(0, 0, size, size)
      ctx.strokeStyle = 'rgba(72, 96, 116, 0.22)'
      ctx.lineWidth = 1
      for (let rx = -size; rx < size * 2; rx += 26) {
        ctx.beginPath()
        ctx.moveTo(rx, 0)
        ctx.lineTo(rx - 45, size)
        ctx.stroke()
      }
      ctx.restore()
    } else if (envId === 'env-weather-fog-storm') {
      ctx.save()
      ctx.fillStyle =
        terrain.demo_obstacle_profile.type === 'open_desert'
          ? 'rgba(196, 168, 118, 0.28)'
          : 'rgba(218, 224, 228, 0.34)'
      ctx.fillRect(0, 0, size, size)
      ctx.restore()
    }

    // 6. Compass Bearings (N/E/S/W) with subtle cartographic halo for crisp legibility over roads
    ctx.save()
    ctx.font = '700 11px "IBM Plex Mono", monospace'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = isNight ? 'rgba(31, 40, 51, 0.92)' : 'rgba(245, 241, 230, 0.94)'
    ctx.fillStyle = isNight ? '#e8eef4' : '#26211b'

    const drawCompassLabel = (text: string, x: number, y: number, align: CanvasTextAlign) => {
      ctx.textAlign = align
      ctx.strokeText(text, x, y)
      ctx.fillText(text, x, y)
    }

    drawCompassLabel('N (0°)', cx, 19, 'center')
    drawCompassLabel('S (180°)', cx, size - 10, 'center')
    drawCompassLabel('W', 11, cy + 4, 'left')
    drawCompassLabel('E', size - 11, cy + 4, 'right')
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
  }, [
    activeCrewArcs,
    headingDeg,
    maxUnitOpenRangeM,
    obstacles,
    blockingObstacles,
    probe,
    probeEval,
    showIdRings,
    terrain,
    totalDetMult,
    totalIdMult,
    envId,
    showSmokePlume,
    showDustPlume,
    dustCfg,
  ])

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

        {/* WEATHER, NIGHT & LOCALIZED SMOKE / DUST PLUMES */}
        <div className="control-block">
          <span className="field-label">Weather, Night & Battlefield Obscurants</span>
          <div className="segmented-group">
            {envList.map((ev) => (
              <button
                key={ev.id}
                id={`env-btn-${ev.id}`}
                className={`seg-btn ${envId === ev.id ? 'active' : ''}`}
                onClick={() => setEnvId(ev.id)}
              >
                {ev.id === 'env-clear-day'
                  ? 'Clear Day'
                  : ev.id === 'env-weather-rain-snow'
                  ? 'Rain / Snow'
                  : ev.id === 'env-weather-fog-storm'
                  ? 'Fog / Storm'
                  : 'Night'}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.32rem', marginTop: '0.35rem', fontSize: '0.78rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
              <input
                id="toggle-smoke-plume"
                type="checkbox"
                checked={showSmokePlume}
                onChange={(e) => setShowSmokePlume(e.target.checked)}
              />
              <span>
                <strong>Unit Smoke Screen</strong> (blocks LOS behind plume, -85%)
              </span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
              <input
                id="toggle-dust-plume"
                type="checkbox"
                checked={showDustPlume}
                onChange={(e) => setShowDustPlume(e.target.checked)}
              />
              <span>
                <strong>Drifting Unit Dust Cloud</strong> (kicked up by other units, -25%)
              </span>
            </label>
          </div>
        </div>

        {/* TARGET CONCEALMENT (CAMOUFLAGE, CAMO NETTING, DUG-IN) */}
        <div className="control-block">
          <span className="field-label">Enemy Concealment & Fortifications (Stackable)</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.32rem', fontSize: '0.78rem' }}>
            {concList.map((c) => (
              <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <input
                  id={`toggle-${c.id}`}
                  type="checkbox"
                  checked={Boolean(activeConcealment[c.id])}
                  onChange={() =>
                    setActiveConcealment((prev) => ({
                      ...prev,
                      [c.id]: !prev[c.id],
                    }))
                  }
                />
                <span>
                  <strong>{c.name.split('(')[0].trim()}</strong> ({c.spotting_chance_delta_pct}% ·{' '}
                  {c.effective_detection_range_multiplier}×)
                </span>
              </label>
            ))}
          </div>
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
                    {Math.round(a.max_detection_range_m * totalDetMult)}m detect ·{' '}
                    {Math.round(a.max_identification_range_m * totalIdMult)}m ID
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
          <span className="legend-chip">
            <span
              style={{
                width: '16px',
                height: '5px',
                background: '#b8d9f4',
                borderTop: '1.5px solid #1e5fa0',
                borderBottom: '1.5px solid #1e5fa0',
                display: 'inline-block',
              }}
            />
            River / Stream
          </span>
          <span className="legend-chip">
            <span
              style={{
                width: '16px',
                height: '4px',
                background: '#f7f4ec',
                borderTop: '1.5px solid #141414',
                borderBottom: '1.5px solid #141414',
                display: 'inline-block',
              }}
            />
            Road / Track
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
            <span className="stat-mini-label">Active Concealment / Conditions</span>
            <span className="stat-mini-val">{probeEval.obscurantNote}</span>
          </div>
        </div>

        <p style={{ margin: '0.65rem 0 0', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
          <strong>Tip:</strong> Click or drag anywhere on the map to position the Enemy Contact probe. Toggle{' '}
          <em>Night</em>, <em>Fog</em>, <em>Unit Smoke Screen</em>, <em>Drifting Unit Dust</em>, or stack{' '}
          <em>Camouflage + Camo Netting + Dug-In</em> to watch spotting probability and LOS shadows respond live.
        </p>
      </div>
    </div>
  )
}
