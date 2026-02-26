import mongoose, { type InferSchemaType } from 'mongoose'

const ProjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    bpm: { type: Number, required: true, default: 120, min: 40, max: 240 },
  },
  { timestamps: true }
)

export type Project = InferSchemaType<typeof ProjectSchema>

export const ProjectModel =
  mongoose.models.Project ?? mongoose.model('Project', ProjectSchema)

