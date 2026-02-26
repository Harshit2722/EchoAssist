import mongoose, { type InferSchemaType } from 'mongoose'

export const InstrumentTypes = [
  'sitar',
  'acoustic_guitar',
  'electric_guitar',
  'synth',
] as const

const FxSchema = new mongoose.Schema(
  {
    drive: { type: Number, required: true, default: 0, min: 0, max: 1 },
    reverb: { type: Number, required: true, default: 0.2, min: 0, max: 1 },
    delay: { type: Number, required: true, default: 0.1, min: 0, max: 1 },
    chorus: { type: Number, required: true, default: 0, min: 0, max: 1 },
    eqLow: { type: Number, required: true, default: 0, min: -18, max: 18 },
    eqMid: { type: Number, required: true, default: 0, min: -18, max: 18 },
    eqHigh: { type: Number, required: true, default: 0, min: -18, max: 18 }
  },
  { _id: false }
)

const TrackSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true },
    instrumentType: { type: String, required: true, enum: InstrumentTypes },
    volume: { type: Number, required: true, default: 0.8, min: 0, max: 1 },
    pan: { type: Number, required: true, default: 0, min: -1, max: 1 },
    fx: { type: FxSchema, required: true, default: () => ({}) }
  },
  { timestamps: true }
)

export type Track = InferSchemaType<typeof TrackSchema>

export const TrackModel =
  mongoose.models.Track ?? mongoose.model('Track', TrackSchema)

