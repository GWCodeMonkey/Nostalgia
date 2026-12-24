import type {
  InfantrySupportUnit,
  NavalUnit,
  PortalDatasets,
  PortalUnit,
  VehicleOrAircraftEntry,
} from '../types/ww2'

function formatCurrency(amount: number, currency: string): string {
  const sym =
    currency === 'USD' ? '$'
    : currency === 'GBP' ? '£'
    : currency === 'JPY' ? '¥'
    : currency === 'CAD' ? 'C$'
    : ''
  const suffix = sym ? '' : ` ${currency}`
  if (amount >= 1_000_000) {
    return `${sym}${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 2)}M${suffix}`
  }
  return `${sym}${amount.toLocaleString('en-US')}${suffix}`
}

function summarizeCost(
  currency: string,
  byVersion?: { amount: number | null; version?: string }[]
): string {
  const valid = (byVersion ?? []).filter((v) => typeof v.amount === 'number' && v.amount > 0)
  if (!valid.length) return 'Archival cost unverified'
  const amounts = valid.map((v) => v.amount as number)
  const min = Math.min(...amounts)
  const max = Math.max(...amounts)
  if (min === max) return formatCurrency(min, currency)
  return `${formatCurrency(min, currency)} – ${formatCurrency(max, currency)}`
}

function parseYearRange(text?: string, fallbackStart = 1939, fallbackEnd = 1945): [number, number] {
  if (!text) return [fallbackStart, fallbackEnd]
  const matches = text.match(/19\d\d/g)
  if (!matches || matches.length === 0) return [fallbackStart, fallbackEnd]
  const nums = matches.map(Number)
  return [Math.min(...nums), Math.max(...nums)]
}

function normalizeVehicleOrAircraft(e: VehicleOrAircraftEntry): PortalUnit {
  const [start, end] = parseYearRange(e.service_years?.ww2_service, e.service_years?.introduced || 1939, 1945)
  const armor = e.defensive_capability?.armor_mm
  const armorStr =
    armor && armor.max !== null && armor.max !== undefined
      ? armor.min === armor.max
        ? `${armor.max} mm`
        : `${armor.min ?? 0}–${armor.max} mm`
      : 'Unarmored / Light'
  const speedStr = e.maneuverability?.max_speed_kmh ? `${e.maneuverability.max_speed_kmh} km/h` : 'N/A'
  const rangeStr =
    e.domain === 'aircraft' && e.air_operations
      ? `${e.air_operations.combat_radius_km} km radius`
      : e.maneuverability?.operational_range_km
      ? `${e.maneuverability.operational_range_km} km`
      : 'N/A'

  return {
    id: e.id,
    name: e.name,
    domain: e.domain,
    category: e.category,
    role: e.role,
    origin_nation: e.origin_nation,
    service_start: start,
    service_end: end,
    service_display: e.service_years?.ww2_service || `${start}–${end}`,
    cost_display: summarizeCost(e.unit_cost?.currency || 'USD', e.unit_cost?.by_version),
    armor_display: armorStr,
    speed_display: speedStr,
    range_display: rangeStr,
    primary_armament: e.armament?.primary?.[0] || 'Unarmed / Support',
    vision_profile: e.vision_profile,
    carrier_capable: Boolean(e.air_operations?.carrier_capable),
    raw: e,
  }
}

function normalizeInfantry(u: InfantrySupportUnit): PortalUnit {
  const [start, end] = parseYearRange(
    u.service_years?.ww2_service || u.service_years?.display,
    u.service_years?.start || 1939,
    u.service_years?.end || 1945
  )
  const gearCost = u.equipment_and_costs?.estimated_per_soldier_gear_cost
  const costDisplay =
    gearCost && typeof gearCost.amount === 'number'
      ? `${formatCurrency(gearCost.amount, gearCost.currency || 'USD')} / soldier`
      : 'See TO&E / Catalog'

  return {
    id: u.id,
    name: u.name,
    domain: 'infantry',
    category: u.category,
    role: u.role,
    origin_nation: u.origin_nation,
    service_start: start,
    service_end: end,
    service_display: u.service_years?.ww2_service || u.service_years?.display || `${start}–${end}`,
    cost_display: costDisplay,
    armor_display: u.id.includes('sapper') ? 'SN-42 Steel Bib' : 'Cover / Entrenched',
    speed_display: 'Foot / Motorized',
    range_display: `${u.vision_profile.modes[0]?.crew_arcs[0]?.max_detection_range_m ?? 800} m vision`,
    primary_armament: u.equipment_and_costs?.standard_weapons_and_gear?.[0] || u.role,
    vision_profile: u.vision_profile,
    carrier_capable: false,
    raw: u,
  }
}

function normalizeNaval(n: NavalUnit): PortalUnit {
  const armor = n.defensive_capability?.armor_mm
  const armorStr =
    armor.max === 0 ? 'Unarmored (0 mm)' : armor.min === armor.max ? `${armor.max} mm` : `${armor.min}–${armor.max} mm`
  return {
    id: n.id,
    name: n.name,
    domain: 'naval',
    category: n.category,
    role: n.role,
    origin_nation: n.origin_nation,
    service_start: n.service_years.start,
    service_end: n.service_years.end,
    service_display: `${n.service_years.start}–${n.service_years.end}`,
    cost_display: summarizeCost(n.unit_cost.currency, n.unit_cost.by_version),
    armor_display: armorStr,
    speed_display: `${n.maneuverability.max_speed_knots} kt (${n.maneuverability.max_speed_kmh} km/h)`,
    range_display: `${n.maneuverability.coastal_and_terrain_capability.draft_m} m draft`,
    primary_armament: n.armament.primary[0] || n.role,
    vision_profile: n.vision_profile,
    carrier_capable: n.tactical_deployment_tier === 'offshore_air_support',
    raw: n,
  }
}

export async function loadAllDatasets(): Promise<PortalDatasets> {
  const base = `${import.meta.env.BASE_URL}data/`
  const files = [
    'ww2_vehicles_and_aircraft.json',
    'ww2_infantry_and_support_units.json',
    'ww2_naval_units.json',
    'ww2_campaigns_and_battles.json',
    'ww2_game_mechanics.json',
    'ww2_upgrade_paths.json',
  ]

  const responses = await Promise.all(
    files.map(async (f) => {
      const res = await fetch(`${base}${f}`)
      if (!res.ok) {
        throw new Error(`Failed to load ${base}${f} (HTTP ${res.status})`)
      }
      return res.json()
    })
  )

  const [vehiclesAndAircraft, infantryAndSupport, naval, campaigns, mechanics, upgradePaths] = responses

  const allUnits: PortalUnit[] = [
    ...(vehiclesAndAircraft.entries as VehicleOrAircraftEntry[]).map(normalizeVehicleOrAircraft),
    ...(infantryAndSupport.units as InfantrySupportUnit[]).map(normalizeInfantry),
    ...(naval.naval_units as NavalUnit[]).map(normalizeNaval),
  ]

  const unitsById = new Map<string, PortalUnit>()
  for (const u of allUnits) {
    unitsById.set(u.id, u)
  }

  const sourceTitlesById = new Map<string, { label: string; author?: string; url?: string; notes?: string }>()
  for (const s of [
    ...(vehiclesAndAircraft.sources || []),
    ...(infantryAndSupport.sources || []),
    ...(naval.sources || []),
    ...(campaigns.sources || []),
  ]) {
    sourceTitlesById.set(s.id, {
      label: s.title || s.citation || s.id,
      author: s.author_or_org,
      url: s.url || undefined,
      notes: s.notes,
    })
  }

  return {
    vehiclesAndAircraft,
    infantryAndSupport,
    naval,
    campaigns,
    mechanics,
    upgradePaths,
    allUnits,
    unitsById,
    sourceTitlesById,
  }
}
