import { Hono } from 'hono'
import { cors } from 'hono/cors'
import PQueue from 'p-queue'
import { createHash } from 'node:crypto'
import { getCache, setCache, flushCache } from './cache'

const app = new Hono()
const queue = new PQueue({ concurrency: 5, interval: 1000, intervalCap: 10 })

app.use('*', async (c, next) => {
  try {
    return await next()
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return c.json({ error: message }, 500)
  }
})

app.use('/api/*', cors({ origin: '*' }))

app.get('/api/proxy/pxweb/:language/*', async (c) => {
  const language = c.req.param('language')
  const rawPath = c.req.path
  const path = rawPath.split('/').slice(5).join('/')
  const queryParams = new URLSearchParams(c.req.query() as Record<string, string>)
  const queryString = queryParams.toString()
  const cacheKey = `pxweb:GET:${language}:${path}:${queryString}`

  console.log('[proxy][GET] incoming:', c.req.method, c.req.path)
  console.log('[proxy][GET] language=', language, 'path=', path)

  const cached = getCache<any>(cacheKey)
  if (cached !== undefined) {
    return c.json(cached, { headers: { 'X-Cache': 'HIT' } })
  }

  const url = `https://pxdata.stat.fi/PxWeb/api/v1/${language}/${path}${queryString ? `?${queryString}` : ''}`
  console.log('[proxy][GET] upstream url=', url)

  const result = await queue.add(async () => {
    const upstream = await fetch(url, { method: 'GET' })
    console.log('[proxy][GET] upstream status=', upstream.status)
    if (!upstream.ok) {
      return { error: `Upstream request failed: ${upstream.status} ${upstream.statusText}` }
    }
    return upstream.json()
  })

  if (result && typeof result === 'object' && 'error' in result) {
    return c.json({ error: result.error }, 502)
  }

  setCache(cacheKey, result)
  return c.json(result, { headers: { 'X-Cache': 'MISS' } })
})

app.post('/api/proxy/pxweb/:language/*', async (c) => {
  const language = c.req.param('language')
  const rawPath = c.req.path
  const path = rawPath.split('/').slice(5).join('/')
  const bodyText = await c.req.text()
  const requestBody = bodyText ? JSON.parse(bodyText) : {}
  const hash = createHash('sha256').update(bodyText).digest('hex')
  const cacheKey = `pxweb:POST:${language}:${path}:${hash}`

  console.log('[proxy][POST] incoming:', c.req.method, c.req.path)
  console.log('[proxy][POST] language=', language, 'path=', path)

  const cached = getCache<any>(cacheKey)
  if (cached !== undefined) {
    return c.json(cached, { headers: { 'X-Cache': 'HIT' } })
  }

  const url = `https://pxdata.stat.fi/PxWeb/api/v1/${language}/${path}`
  console.log('[proxy][POST] upstream url=', url)

  const result = await queue.add(async () => {
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    })
    console.log('[proxy][POST] upstream status=', upstream.status)
    if (!upstream.ok) {
      return { error: `Upstream request failed: ${upstream.status} ${upstream.statusText}` }
    }
    return upstream.json()
  })

  if (result && typeof result === 'object' && 'error' in result) {
    return c.json({ error: result.error }, 502)
  }

  setCache(cacheKey, result)
  return c.json(result, { headers: { 'X-Cache': 'MISS' } })
})

app.post('/api/admin/cache/flush', (c) => {
  flushCache()
  return c.json({ flushed: true })
})

export default app
