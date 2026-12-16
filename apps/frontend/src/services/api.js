const RAW_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export function buildApiUrl(endpoint, base = RAW_BASE) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  if (!base) return cleanEndpoint
  const cleanBase = base.replace(/\/$/, '')
  if (cleanBase.endsWith('/api') && (cleanEndpoint.startsWith('/api/') || cleanEndpoint === '/health')) {
    return `${cleanBase.slice(0, -4)}${cleanEndpoint}`
  }
  return `${cleanBase}${cleanEndpoint}`
}

class ApiService {
  handleUnauthorized(endpoint) {
    const isAuthAttempt =
      endpoint.includes('/auth/login') || endpoint.includes('/auth/register')
    if (!isAuthAttempt) {
      localStorage.removeItem('avynt_token')
      localStorage.removeItem('avynt_user')
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
  }

  async request(endpoint, options = {}) {
    const token = localStorage.getItem('avynt_token')
    const headers = {
      ...(typeof options.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const response = await fetch(buildApiUrl(endpoint), {
      ...options,
      headers,
    })

    if (response.status === 401) {
      this.handleUnauthorized(endpoint)
      const errBody = await response.json().catch(() => ({}))
      throw new Error(errBody.error || 'Credenciais inválidas ou sessão expirada')
    }

    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || data.detail || 'Erro na requisição')
      }
      return data
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      throw new Error(text || `Erro HTTP ${response.status}`)
    }

    return response
  }

  async streamChatCompletions(body, onMessage, onDone, onError, signal) {
    const token = localStorage.getItem('avynt_token')
    const endpoint = '/api/v1/chat/completions'

    try {
      const response = await fetch(buildApiUrl(endpoint), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
        signal,
      })

      if (response.status === 401) {
        this.handleUnauthorized(endpoint)
        throw new Error('Sessão expirada. Faça login novamente.')
      }

      const contentType = response.headers.get('content-type') || ''

      if (!response.ok) {
        const errorData = contentType.includes('application/json')
          ? await response.json().catch(() => ({}))
          : {}
        throw new Error(errorData.error || errorData.detail || `Erro HTTP ${response.status}`)
      }

      // Orchestrator currently proxies JSON responses from FreeLLMAPI when stream is JSON
      if (contentType.includes('application/json')) {
        const data = await response.json()
        const content = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? ''
        onMessage({
          choices: [{ delta: { content }, message: data?.choices?.[0]?.message }],
          model: data?.model,
          usage: data?.usage,
        })
        onDone(data)
        return data
      }

      if (!response.body) {
        onDone()
        return null
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || !trimmed.startsWith('data: ')) continue
          const payload = trimmed.slice(6)
          if (payload === '[DONE]') {
            onDone()
            return null
          }
          try {
            const parsed = JSON.parse(payload)
            onMessage(parsed)
          } catch {
            // Ignore partial chunk
          }
        }
      }

      onDone()
      return null
    } catch (err) {
      if (err?.name === 'AbortError') {
        onDone()
        return null
      }
      onError?.(err)
      throw err
    }
  }

  // Auth
  async register(data) {
    return this.request('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async login(data) {
    return this.request('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async logout() {
    return this.request('/api/v1/auth/logout', {
      method: 'POST',
    })
  }

  // Users
  async getUsers() {
    return this.request('/api/v1/users')
  }

  // Tasks
  async getTasks() {
    return this.request('/api/v1/tasks')
  }

  async createTask(data) {
    return this.request('/api/v1/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getTask(id) {
    return this.request(`/api/v1/tasks/${id}`)
  }

  async updateTaskStatus(id, status) {
    return this.request(`/api/v1/tasks/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  }

  async executeTask(id, agent) {
    return this.request(`/api/v1/tasks/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ agent }),
    })
  }

  // Models & Chat
  async getModels() {
    return this.request('/api/v1/models')
  }

  async chatCompletions(data) {
    return this.request('/api/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Agents
  async getAgents() {
    return this.request('/api/v1/agents')
  }

  // Approvals
  async getApprovals() {
    return this.request('/api/v1/approvals')
  }

  async createApproval(data) {
    return this.request('/api/v1/approvals', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async decideApproval(id, decision) {
    return this.request(`/api/v1/approvals/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    })
  }

  // Audit
  async getAudit() {
    return this.request('/api/v1/audit')
  }

  // Health
  async health() {
    const response = await fetch(buildApiUrl('/health'))
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      throw new Error('Health endpoint indisponível')
    }
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Healthcheck falhou')
    return data
  }

  // Files
  async uploadFile(file, taskId = null) {
    const token = localStorage.getItem('avynt_token')
    const formData = new FormData()
    formData.append('file', file)
    if (taskId) {
      formData.append('task_id', String(taskId))
    }

    const endpoint = '/api/v1/files/upload'
    const response = await fetch(buildApiUrl(endpoint), {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    })

    if (response.status === 401) {
      this.handleUnauthorized(endpoint)
      throw new Error('Não autorizado')
    }

    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data.error || 'Erro no upload do arquivo')
    }
    return data
  }

  async getFiles() {
    return this.request('/api/v1/files')
  }

  async downloadFile(id, fallbackName = 'arquivo') {
    const token = localStorage.getItem('avynt_token')
    const response = await fetch(buildApiUrl(`/api/v1/files/${id}/download`), {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    if (!response.ok) {
      throw new Error('Erro ao baixar arquivo')
    }

    const blob = await response.blob()
    const disposition = response.headers.get('content-disposition') || ''
    const match = disposition.match(/filename="?([^"]+)"?/i)
    const filename = match?.[1] || fallbackName

    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }
}

export const api = new ApiService()
