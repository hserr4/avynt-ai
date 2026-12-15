import { createBrowserClient } from '@supabase/supabase-js'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

export const api = {
  async request(endpoint, options = {}) {
    const token = localStorage.getItem('avynt_token')
    const headers = {
      'Content-Type': 'application/json',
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

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.error || 'Erro na requisição')
    }
    return data
  },

  // Auth
  async register(data) {
    return this.request('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async login(data) {
    return this.request('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async logout() {
    return this.request('/api/v1/auth/logout', {
      method: 'POST',
    })
  },

  // Users
  async getUsers() {
    return this.request('/api/v1/users')
  },

  // Tasks
  async getTasks() {
    return this.request('/api/v1/tasks')
  },

  async createTask(data) {
    return this.request('/api/v1/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async getTask(id) {
    return this.request(`/api/v1/tasks/${id}`)
  },

  async updateTaskStatus(id, status) {
    return this.request(`/api/v1/tasks/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },

  async executeTask(id, agent) {
    return this.request(`/api/v1/tasks/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ agent }),
    })
  },

  // Models
  async getModels() {
    return this.request('/api/v1/models')
  },

  async chatCompletions(data) {
    return this.request('/api/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  // Agents
  async getAgents() {
    return this.request('/api/v1/agents')
  },

  // Approvals
  async createApproval(data) {
    return this.request('/api/v1/approvals', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async decideApproval(id, decision) {
    return this.request(`/api/v1/approvals/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    })
  },

  // Audit
  async getAudit() {
    return this.request('/api/v1/audit')
  },

  // Health
  async health() {
    return this.request('/health')
  },
}
