import { serve } from '@hono/node-server'
import app from './server'

const port = Number(process.env.PORT ?? 3001)

serve({ fetch: app.fetch, port })
console.log(`Backend proxy running on port ${port}`)
