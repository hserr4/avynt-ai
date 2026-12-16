import { describe, it, expect, vi, beforeEach } from 'vitest'
import { buildApiUrl, api } from './api'

describe('buildApiUrl', () => {
  it('preserves /api/v1/... when base is empty', () => {
    expect(buildApiUrl('/api/v1/auth/login', '')).toBe('/api/v1/auth/login')
    expect(buildApiUrl('/health', '')).toBe('/health')
  })

  it('prevents doubling /api when VITE_API_URL is /api', () => {
    expect(buildApiUrl('/api/v1/auth/login', '/api')).toBe('/api/v1/auth/login')
    expect(buildApiUrl('/health', '/api')).toBe('/health')
  })

  it('handles full origin base URLs cleanly', () => {
    expect(buildApiUrl('/api/v1/tasks', 'https://api.avynt.ai')).toBe(
      'https://api.avynt.ai/api/v1/tasks'
    )
    expect(buildApiUrl('/api/v1/tasks', 'https://api.avynt.ai/api')).toBe(
      'https://api.avynt.ai/api/v1/tasks'
    )
  })
})

describe('ApiService', () => {
  beforeEach(() => {
    const store = new Map()
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    }
    vi.restoreAllMocks()
  })

  it('attaches Content-Type application/json and Authorization header on POST requests', async () => {
    localStorage.setItem('avynt_token', 'jwt-123')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ id: 1, title: 'Teste' }),
    })
    globalThis.fetch = fetchMock

    const task = await api.createTask({ title: 'Teste' })
    expect(task).toEqual({ id: 1, title: 'Teste' })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/tasks')
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(init.headers['Authorization']).toBe('Bearer jwt-123')
  })

  it('handles JSON chat completion responses cleanly in streamChatCompletions', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        model: 'nvidia/nemotron',
        choices: [{ message: { role: 'assistant', content: 'Resposta gerada' } }],
        usage: { total_tokens: 42 },
      }),
    })
    globalThis.fetch = fetchMock

    const chunks = []
    let donePayload = null
    await api.streamChatCompletions(
      { model: 'auto', messages: [{ role: 'user', content: 'Oi' }] },
      (chunk) => chunks.push(chunk),
      (data) => {
        donePayload = data
      }
    )

    expect(chunks).toHaveLength(1)
    expect(chunks[0].choices[0].delta.content).toBe('Resposta gerada')
    expect(donePayload.usage.total_tokens).toBe(42)
  })
})
