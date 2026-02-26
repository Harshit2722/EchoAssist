import mongoose, { type InferSchemaType } from 'mongoose'
import { InstrumentTypes } from './Track.js'

const PresetSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    instrumentType: { type: String, required: true, enum: InstrumentTypes },
    tags: { type: [String], required: true, default: [] },
    description: { type: String, required: true, default: '' },
    fx: {
      drive: { type: Number, required: true, default: 0, min: 0, max: 1 },
      reverb: { type: Number, required: true, default: 0.2, min: 0, max: 1 },
      delay: { type: Number, required: true, default: 0.1, min: 0, max: 1 },
      chorus: { type: Number, required: true, default: 0, min: 0, max: 1 },
      eqLow: { type: Number, required: true, default: 0, min: -18, max: 18 },
      eqMid: { type: Number, required: true, default: 0, min: -18, max: 18 },
      eqHigh: { type: Number, required: true, default: 0, min: -18, max: 18 }
    }
  },
  { timestamps: true }
)

export type Preset = InferSchemaType<typeof PresetSchema>

export const PresetModel =
  mongoose.models.Preset ?? mongoose.model('Preset', PresetSchema)

