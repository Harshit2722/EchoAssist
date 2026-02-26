import 'dotenv/config'
import { readEnv } from './env.js'
import { connectDb } from './db.js'
import { PresetModel } from './models/Preset.js'

async function main() {
  const env = readEnv(process.env)
  await connectDb(env.MONGODB_URI)

  const presets = [
    {
      name: 'Fuzzy Rock',
      instrumentType: 'electric_guitar',
      tags: ['fuzzy', 'rock', 'distorted'],
      description: 'Aggressive fuzzy rock tone with bite.',
      fx: { drive: 0.78, reverb: 0.12, delay: 0.06, chorus: 0.0, eqLow: 2, eqMid: 3, eqHigh: 4 },
    },
    {
      name: 'Vintage Calm',
      instrumentType: 'acoustic_guitar',
      tags: ['vintage', 'warm', 'calm'],
      description: 'Warm, vintage-like tone with gentle space.',
      fx: { drive: 0.12, reverb: 0.48, delay: 0.2, chorus: 0.25, eqLow: 2, eqMid: -1, eqHigh: -2 },
    },
    {
      name: 'Warm & Spacey Sitar',
      instrumentType: 'sitar',
      tags: ['warm', 'spacey', 'ambient'],
      description: 'Ambient sitar with lush reverb and delay.',
      fx: { drive: 0.08, reverb: 0.78, delay: 0.35, chorus: 0.2, eqLow: 2, eqMid: -2, eqHigh: -1 },
    },
  ] as const

  for (const p of presets) {
    await PresetModel.updateOne(
      { name: p.name, instrumentType: p.instrumentType },
      { $set: p },
      { upsert: true }
    )
  }

  // eslint-disable-next-line no-console
  console.log(`Seeded ${presets.length} presets.`)
  process.exit(0)
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err)
  process.exit(1)
})

