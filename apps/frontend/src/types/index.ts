export interface User {
  id: number
  email: string
  name: string
  role: 'user' | 'admin'
  created_at?: string
}

export type AgentMode = 'direct' | 'hermes' | 'ruflo' | 'openhands'

export interface Artifact {
  id: string
  type: 'text' | 'code' | 'spreadsheet' | 'document' | 'presentation' | 'image' | 'file' | 'html'
  name: string
  content?: string
  language?: string
  file_id?: string
  file_name?: string
  mime_type?: string
  size?: number
  created_at: string
  task_id?: number
}

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  created_at?: string
  task_id?: number
  artifacts?: Artifact[]
  model?: string
  provider?: string
  agentMode?: AgentMode
  latencyMs?: number
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
    total_tokens?: number
  }
  feedback?: 'positive' | 'negative' | null
}

export interface Conversation {
  id: string
  title: string
  user_id?: number
  model?: string
  provider?: string
  agentMode?: AgentMode
  systemPrompt?: string
  temperature?: number
  maxTokens?: number
  is_favorite?: boolean
  created_at: string
  updated_at: string
  messages: Message[]
}

export interface Model {
  id: string
  name: string
  provider: string
  context_window?: number
  capabilities?: string[]
  available: boolean
  owned_by?: string
}

export interface Task {
  id: number
  title: string
  description?: string
  status: 'pending' | 'queued' | 'running' | 'waiting_approval' | 'completed' | 'failed' | 'cancelled'
  agent?: string
  result?: string
  artifact_url?: string
  created_at: string
  updated_at: string
  user_id: number
}

export interface Approval {
  id: number
  task_id: number
  action: string
  status: 'pending' | 'approved' | 'rejected'
  approver_id?: number | null
  decided_at?: string | null
  created_at: string
}

export interface AgentInfo {
  id: string
  name: string
  type: string
  status: string
  description: string
}

export interface FileRecord {
  id: string
  original_name: string
  mime_type: string
  size: number
  created_at: string
  task_id?: number | null
}

export interface AuditEntry {
  id: number
  user_id?: number
  email?: string
  action: string
  resource?: string
  details?: string
  created_at: string
}

export interface HealthStatus {
  service: string
  status: string
  version?: string
  database?: string
  timestamp?: string
}
