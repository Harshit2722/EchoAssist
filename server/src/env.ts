import { z } from 'zod'

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8080),
  MONGODB_URI: z.string().min(1),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
})

export type Env = z.infer<typeof EnvSchema>

export function readEnv(input: NodeJS.ProcessEnv): Env {
  return EnvSchema.parse(input)
}

