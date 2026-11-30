import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { BroadcastChannel } from 'node:worker_threads'
import { server } from './mocks/server'

// MSW's WebSocket interceptor needs BroadcastChannel, which happy-dom inside
// a vmThreads pool does not provide.
if (!globalThis.BroadcastChannel) globalThis.BroadcastChannel = BroadcastChannel

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  server.resetHandlers()
  localStorage.clear()
})

afterAll(() => server.close())
