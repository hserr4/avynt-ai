export interface User {
  id: number
  email: string
  name: string
  role: 'user' | 'admin'
  created_at: string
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
}

export interface Conversation {
  id: string
  title: string
  user_id: number
  model?: string
  provider?: string
  is_favorite?: boolean
  project_id?: string
  created_at: string
  updated_at: string
  messages?: Message[]
}

export interface Model {
  id: string
  name: string
  provider: string
  context_window?: number
  capabilities?: string[]
  available: boolean
}

export interface Artifact {
  id: string
  type: 'text' | 'code' | 'spreadsheet' | 'document' | 'presentation' | 'image' | 'file'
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

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
}

export interface ChatState {
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: Message[]
  isLoading: boolean
  error: string | null
}

export interface ModelState {
  models: Model[]
  selectedModel: string | null
  isLoading: boolean
  error: string | null
}
