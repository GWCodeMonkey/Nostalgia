export interface CrewArc {
  crew_position: string
  azimuth_center_deg: number
  arc_width_deg: number
  max_detection_range_m: number
  max_identification_range_m: number
  optics: string
  color_hint: string
}

export interface VisionMode {
  mode_id: string
  label: string
  crew_exposure_risk: string
  notes: string
  crew_arcs: CrewArc[]
}

export interface VisionProfile {
  vision_class: string
  has_radio: boolean
  radio_notes: string
  summary: string
  modes: VisionMode[]
}

export interface AirOperations {
  combat_radius_km: number
  ferry_or_max_range_km: number
  nominal_loiter_time_min: number
  cruise_speed_kmh: number
  basing_capability: string[]
  carrier_capable: boolean
  compatible_carrier_ids: string[]
  basing_and_range_notes: string
}

export interface CostVersion {
  version: string
  amount: number | null
  year?: string
  notes?: string
}

export interface VehicleOrAircraftEntry {
  id: string
  name: string
  domain: 'ground' | 'aircraft'
  category: string
  role: string
  origin_nation: string
  nations_deployed: string[]
  service_years: {
    introduced: number
    ww2_service: string
    overall_service: string
    display: string
  }
  variants: string[]
  fronts_deployed: string[]
  unit_cost: {
    currency: string
    by_version: CostVersion[]
    notes?: string
  }
  armament: {
    primary: string[]
    secondary_or_defensive: string[]
    ordnance_or_capacity?: string[]
    notes?: string
  }
  defensive_capability: {
    armor_mm: {
      min: number | null
      max: number | null
      summary: string
    }
    protective_features: string[]
    notes?: string
  }
  maneuverability: {
    max_speed_kmh: number | null
    max_speed_details?: string
    operational_range_km: number | null
    turning_and_agility?: Record<string, string>
    terrain_capability?: Record<string, string>
  }
  air_operations?: AirOperations
  vision_profile: VisionProfile
  source_ids: string[]
}

export interface InfantrySupportUnit {
  id: string
  name: string
  category: string
  role: string
  origin_nation: string
  nations_or_branches: string[]
  service_years: {
    ww2_service?: string
    display?: string
    start?: number
    end?: number
  }
  organization: {
    unit_size?: string
    personnel_count?: string | number
    structure_notes?: string
    associated_vehicle_ids?: string[]
  }
  training: {
    duration_weeks?: string | number
    training_cost?: {
      currency?: string
      amount?: number | null
      notes?: string
    }
    curriculum_and_notes?: string
  }
  equipment_and_costs: {
    standard_weapons_and_gear?: string[]
    estimated_per_soldier_gear_cost?: {
      currency?: string
      amount?: number | null
      notes?: string
    }
  }
  capabilities: {
    combat_roles?: string[]
    strengths?: string[]
    limitations?: string[]
  }
  fronts_deployed: string[]
  vision_profile: VisionProfile
  source_ids: string[]
}

export interface EquipmentCatalogItem {
  id: string
  name: string
  nation: string
  category: string
  currency: string
  unit_cost: number | null
  year?: string
  notes?: string
}

export interface NavalUnit {
  id: string
  name: string
  domain: 'naval'
  category: string
  role: string
  tactical_deployment_tier: string
  origin_nation: string
  nations_deployed: string[]
  service_years: {
    start: number
    end: number
    notes: string
  }
  variants: string[]
  fronts_deployed: string[]
  armament: {
    primary: string[]
    secondary_or_defensive: string[]
    ordnance_or_capacity: string[]
    notes: string
  }
  defensive_capability: {
    armor_mm: {
      min: number
      max: number
      summary: string
    }
    protective_features: string[]
    notes: string
  }
  maneuverability: {
    max_speed_knots: number
    max_speed_kmh: number
    max_speed_details: string
    operational_range_km: number
    displacement_tonnes: number
    turning_and_agility: {
      turn_rate_or_radius: string
      propulsion_and_power: string
      handling_notes: string
    }
    coastal_and_terrain_capability: {
      draft_m: number
      water_depth_and_beaching_class: string
      coastal_battlefield_role: string
    }
  }
  unit_cost: {
    currency: string
    by_version: CostVersion[]
    notes: string
  }
  associated_aircraft_or_vehicle_ids: string[]
  applicable_campaign_battle_ids: string[]
  vision_profile: VisionProfile
  source_ids: string[]
}

export interface AirBaseEntry {
  name: string
  base_type: string
  distance_to_battlefield_km: number
  associated_carrier_ids: string[]
  available_aircraft_ids: string[]
}

export interface CampaignBattle {
  id: string
  mission_order: number
  name: string
  date_range: string
  year: number
  theater: string
  location: string
  primary_opponent: string
  terrain_and_weather: string
  mission_type: string
  historical_summary: string
  player_objectives: string[]
  between_battle_logistics_hooks: string | string[]
  featured_player_vehicle_ids: string[]
  featured_player_unit_ids: string[]
  featured_enemy_vehicle_ids: string[]
  featured_enemy_unit_ids: string[]
  source_ids?: string[]
  air_support_environment: {
    coastal_or_island_access: boolean
    carrier_air_support_possible: string
    weather_and_air_superiority_notes: string
    player_air_bases: AirBaseEntry[]
    enemy_air_bases: AirBaseEntry[]
  }
}

export interface SourceRecord {
  id: string
  title?: string
  citation?: string
  author_or_org?: string
  url?: string
  notes?: string
}

export interface CampaignArc {
  id: string
  nation: string
  title: string
  era: string
  theater: string
  campaign_arc_summary: string
  battles: CampaignBattle[]
}

export interface ProbabilityRing {
  id: string
  label: string
  spotting_chance_pct: number
  inner_radius_fraction: number
  outer_radius_fraction: number
  color_hex: string
  color_rgba: string
  border_rgba: string
  description: string
}

export interface TerrainPreset {
  id: string
  name: string
  campaign_source_note: string
  sample_campaign_battle_ids: string[]
  detection_range_multiplier: number
  identification_range_multiplier: number
  concealment_baseline: string
  demo_obstacle_profile: {
    type: 'open_desert' | 'dense_trees' | 'hedgerow_grid' | 'urban_blocks'
    density: string
    los_blockers: string
  }
}

export interface ExposureModifier {
  id: string
  action: string
  spotting_chance_delta_pct: number
  effective_detection_range_multiplier: number
  description: string
}

export interface ConcealmentModifierItem {
  id: string
  name: string
  category: string
  spotting_chance_delta_pct: number
  effective_detection_range_multiplier: number
  effective_identification_range_multiplier: number
  blocks_los_plume?: boolean
  broken_by_movement?: boolean
  sources?: string[]
  notes: string
}

export interface GameMechanicsData {
  metadata: Record<string, unknown>
  spotting_and_vision: {
    overview: string
    probability_rings: ProbabilityRing[]
    detection_vs_identification: {
      summary: string
      unidentified_contact_marker: string
      default_human_eye_identification_ratio: number
      binoculars_identification_ratio: number
      telescopic_gunner_optic_identification_ratio: number
      overlapping_crew_arc_bonus: {
        per_additional_crew_arc_pct: number
        max_overlap_bonus_pct: number
        notes: string
      }
    }
    terrain_visibility_presets: TerrainPreset[]
    action_and_terrain_exposure_modifiers: ExposureModifier[]
    concealment_and_obscuration_modifiers?: {
      overview: string
      environmental_obscurants: ConcealmentModifierItem[]
      localized_battlefield_plumes: ConcealmentModifierItem[]
      unit_concealment_modifiers: ConcealmentModifierItem[]
    }
    intel_sharing_modes: { mode_id: string; label: string; description: string }[]
    per_unit_vision_coverage: {
      total_units_with_vision_profile: number
      coverage_pct: number
      counts_by_vision_class: Record<string, number>
    }
  }
  difficulty_presets: {
    id: string
    name: string
    spotting_mode: string
    mid_battle_ammo: string
    mid_battle_fuel: string
    mechanical_wear: string
  }[]
  directional_armor_and_subsystems: {
    armor_zones: string[]
    shell_types: string[]
    damage_states: { category: string; examples: string[] }[]
  }
  between_battle_persistence: { step: number; name: string; summary: string }[]
  asymmetric_capture_and_logistics: {
    battlefield_capture: string
    enemy_caliber_scarcity: string
    enemy_base_depot_raids: string
  }
}

export interface UpgradeNode {
  node_id: string
  label: string
  linked_unit_id: string
  linked_dataset: 'vehicles_and_aircraft' | 'infantry_and_support' | 'naval'
  unlock_year: number
  tier_column: number
  upgrade_type: 'base' | 'in_hull_retrofit' | 'doctrinal_next_gen' | 'field_refit'
  prerequisites: string[]
  stat_deltas: string[]
  retrofit_notes: string
}

export interface UpgradeTree {
  tree_id: string
  branch: string
  title: string
  summary: string
  nodes: UpgradeNode[]
}

export interface UpgradePathsData {
  metadata: {
    nations_covered: number
    total_trees: number
    total_upgrade_nodes: number
    unique_linked_units: number
    upgrade_type_legend: Record<string, string>
  }
  captured_trophy_track: {
    title: string
    summary: string
    mechanics: string[]
  }
  nations: {
    nation: string
    doctrine_tagline: string
    trees: UpgradeTree[]
  }[]
}

export type PortalDomain = 'ground' | 'infantry' | 'aircraft' | 'naval'

export interface PortalUnit {
  id: string
  name: string
  domain: PortalDomain
  category: string
  role: string
  origin_nation: string
  service_start: number
  service_end: number
  service_display: string
  cost_display: string
  armor_display: string
  speed_display: string
  range_display: string
  primary_armament: string
  vision_profile: VisionProfile
  carrier_capable: boolean
  raw: VehicleOrAircraftEntry | InfantrySupportUnit | NavalUnit
}

export interface PortalDatasets {
  vehiclesAndAircraft: {
    entries: VehicleOrAircraftEntry[]
    sources: SourceRecord[]
  }
  infantryAndSupport: {
    units: InfantrySupportUnit[]
    equipment_cost_catalog: EquipmentCatalogItem[]
    sources: SourceRecord[]
  }
  naval: {
    naval_units: NavalUnit[]
    tactical_deployment_tiers_guide: Record<string, string>
    sources: SourceRecord[]
  }
  campaigns: {
    campaigns: CampaignArc[]
    sources?: SourceRecord[]
  }
  mechanics: GameMechanicsData
  upgradePaths: UpgradePathsData
  allUnits: PortalUnit[]
  unitsById: Map<string, PortalUnit>
  sourceTitlesById: Map<string, { label: string; author?: string; url?: string; notes?: string }>
}
