#!/usr/bin/env node
/**
 * Syncs the six canonical shared WWII JSON datasets from the repository's
 * top-level /data/ directory into portal/public/data/ so both the future PC
 * game engine and the /Nostalgia/ web portal share the exact same datasets.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const portalRoot = path.resolve(__dirname, '..')
const dataRoot = path.resolve(portalRoot, '..', 'data')
const destDir = path.join(portalRoot, 'public', 'data')

const DATASETS = [
  'ww2_vehicles_and_aircraft.json',
  'ww2_infantry_and_support_units.json',
  'ww2_naval_units.json',
  'ww2_campaigns_and_battles.json',
  'ww2_game_mechanics.json',
  'ww2_upgrade_paths.json',
]

fs.mkdirSync(destDir, { recursive: true })

for (const filename of DATASETS) {
  const src = path.join(dataRoot, filename)
  const dst = path.join(destDir, filename)
  if (!fs.existsSync(src)) {
    console.error(`Missing canonical dataset: ${src}`)
    process.exit(1)
  }
  fs.copyFileSync(src, dst)
  const stat = fs.statSync(dst)
  console.log(`Synced ${filename} (${(stat.size / 1024).toFixed(1)} KB)`)
}
