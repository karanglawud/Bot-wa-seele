import general from './general.js'
import sticker from './sticker.js'
import audio from './audio.js'
import utils from './utils.js'
import admin from './admin.js'
import owner from './owner.js'

export const commandList = [...general, ...sticker, ...audio, ...utils, ...admin, ...owner]

// nama & alias -> definisi command
export const registry = new Map()
for (const d of commandList) {
  for (const n of [d.name, ...(d.aliases || [])]) {
    if (registry.has(n)) throw new Error(`Nama command ganda: ${n}`)
    registry.set(n, d)
  }
}
