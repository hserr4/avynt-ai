const API_BASE = import.meta.env.VITE_API_URL || '/api'

class ApiService {
  async request(endpoint, options = {}) {
    const token = localStorage.getItem('avynt_token')
    const headers = {
      ...options.headers,
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    })

    if (response.status === 401) {
      localStorage.removeItem('avynt_token')
      localStorage.removeItem('avynt_user')
      window.location.href = '/login'
      throw new Error('Não autorizado')
    }

    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Erro na requisição')
      }
      return data
    }
    return response
  }

  async streamRequest(endpoint, body, onMessage, onDone, onError) {
    const token = localStorage.getItem('avynt_token')
    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || 'Erro na requisição de streaming')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith('data: ')) {
            const data = trimmed.slice(6)
            if (data === '[DONE]') {
              onDone()
              return
            }
            try {
              const parsed = JSON.parse(data)
              onMessage(parsed)
            } catch {
              // Ignore parse errors for partial data
            }
          }
        }
      }
      onDone()
    } catch (err) {
      onError(err)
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

  // Models
  async getModels() {
    return this.request('/api/v1/models')
  }

  async chatCompletions(data) {
    return this.request('/api/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async streamChatCompletions(data, onMessage, onDone, onError) {
    return this.streamRequest('/api/v1/chat/completions', data, onMessage, onDone, onError)
  }

  // Agents
  async getAgents() {
    return this.request('/api/v1/agents')
  }

  // Approvals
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
    return this.request('/health')
  }

  // Files
  async uploadFile(file, taskId = null) {
    const token = localStorage.getItem('avynt_token')
    const formData = new FormData()
    formData.append('file', file)
    if (taskId) {
      formData.append('task_id', taskId)
    }

    const response = await fetch(`${API_BASE}/api/v1/files/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: formData,
    })

    if (response.status === 401) {
      localStorage.removeItem('avynt_token')
      localStorage.removeItem('avynt_user')
      window.location.href = '/login'
      throw new Error('Não autorizado')
    }

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.error || 'Erro no upload')
    }
    return data
  }

  async getFiles() {
    return this.request('/api/v1/files')
  }

  async downloadFile(id) {
    const token = localStorage.getItem('avynt_token')
    const response = await fetch(`${API_BASE}/api/v1/files/${id}/download`, {
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
    })

    if (!response.ok) {
      throw new Error('Erro ao baixar arquivo')
    }

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = response.headers.get('content-disposition')?.split('filename=')[1] || 'download'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  // Conversations (local + backend sync)
  async getConversations() {
    return this.request('/api/v1/conversations')
  }

  async createConversation(data) {
    return this.request('/api/v1/conversations', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getConversation(id) {
    return this.request(`/api/v1/conversations/${id}`)
  }

  async updateConversation(id, data) {
    return this.request(`/api/v1/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteConversation(id) {
    return this.request(`/api/v1/conversations/${id}`, {
      method: 'DELETE',
    })
  }
}

export const api = new ApiService()
