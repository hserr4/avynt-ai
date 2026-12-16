import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { api } from '../services/api'
import { useAuth } from './AuthContext'
import { AGENT_MODES } from '../data/playbooks'
import type { AgentMode, Conversation, Message, Model } from '../types'

interface SendOptions {
  conversationOverride?: Conversation
  agentMode?: AgentMode
  modelOverride?: string
}

interface ChatContextValue {
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: Message[]
  isLoading: boolean
  error: string | null
  models: Model[]
  selectedModel: string
  modelsLoading: boolean
  createConversation: (options?: {
    title?: string
    modelId?: string
    agentMode?: AgentMode
    systemPrompt?: string
  }) => Conversation
  loadConversation: (id: string) => void
  renameConversation: (id: string, title: string) => void
  updateConversationSettings: (
    id: string,
    patch: Partial<Pick<Conversation, 'agentMode' | 'systemPrompt' | 'temperature' | 'maxTokens' | 'model'>>
  ) => void
  sendMessage: (content: string, files?: File[], options?: SendOptions) => Promise<void>
  stopGeneration: () => void
  regenerateMessage: (messageId: string) => Promise<void>
  editMessage: (messageId: string, newContent: string) => void
  setMessageFeedback: (messageId: string, type: 'positive' | 'negative') => void
  deleteConversation: (id: string) => void
  toggleFavorite: (id: string) => void
  loadModels: () => Promise<void>
  selectModel: (modelId: string) => void
  downloadFile: (id: string, filename?: string) => Promise<void>
  clearError: () => void
}

const ChatContext = createContext<ChatContextValue>({
  conversations: [],
  currentConversation: null,
  messages: [],
  isLoading: false,
  error: null,
  models: [],
  selectedModel: 'auto',
  modelsLoading: false,
  createConversation: () => ({
    id: '',
    title: '',
    created_at: '',
    updated_at: '',
    messages: [],
  }),
  loadConversation: () => {},
  renameConversation: () => {},
  updateConversationSettings: () => {},
  sendMessage: async () => {},
  stopGeneration: () => {},
  regenerateMessage: async () => {},
  editMessage: () => {},
  setMessageFeedback: () => {},
  deleteConversation: () => {},
  toggleFavorite: () => {},
  loadModels: async () => {},
  selectModel: () => {},
  downloadFile: async () => {},
  clearError: () => {},
})

function normalizeModel(raw: any): Model {
  const id = raw.id || raw.model || raw.name || 'auto'
  const inferredProvider =
    raw.provider ||
    raw.owned_by ||
    (id.includes('/') ? id.split('/')[0] : id === 'auto' || id === 'fusion' ? 'avynt-router' : 'freellmapi')

  return {
    id,
    name: raw.name || id,
    provider: inferredProvider,
    context_window: raw.context_window || raw.max_context_length,
    capabilities: raw.capabilities || [],
    available: raw.available !== false,
    owned_by: raw.owned_by,
  }
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const storageKey = `avynt_conversations_${user?.id || 'guest'}`

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState<string>(() => {
    return localStorage.getItem('avynt_default_model') || 'auto'
  })
  const [modelsLoading, setModelsLoading] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const currentConversation =
    conversations.find((c) => c.id === currentConversationId) || null
  const messages = currentConversation?.messages || []

  const persistConversations = useCallback(
    (next: Conversation[]) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        // Ignore quota errors
      }
    },
    [storageKey]
  )

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed: Conversation[] = JSON.parse(stored)
        setConversations(Array.isArray(parsed) ? parsed : [])
        if (parsed.length > 0) {
          setCurrentConversationId((prev) =>
            prev && parsed.some((c) => c.id === prev) ? prev : parsed[0].id
          )
        } else {
          setCurrentConversationId(null)
        }
      } else {
        setConversations([])
        setCurrentConversationId(null)
      }
    } catch {
      setConversations([])
      setCurrentConversationId(null)
    }
  }, [storageKey])

  const loadModels = useCallback(async () => {
    if (!isAuthenticated) return
    setModelsLoading(true)
    try {
      const data = await api.getModels()
      const rawList = Array.isArray(data) ? data : data?.data || []
      const normalized = rawList.map(normalizeModel)
      // Ensure 'auto' router is always first if present or add fallback entry
      const hasAuto = normalized.some((m: Model) => m.id === 'auto')
      const finalModels: Model[] = hasAuto
        ? normalized
        : [
            {
              id: 'auto',
              name: 'auto (Roteamento Inteligente)',
              provider: 'avynt-router',
              available: true,
            },
            ...normalized,
          ]
      setModels(finalModels)
    } catch {
      setModels([
        {
          id: 'auto',
          name: 'auto (Roteamento Inteligente)',
          provider: 'avynt-router',
          available: true,
        },
      ])
    } finally {
      setModelsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    loadModels()
  }, [loadModels])

  const updateConversations = useCallback(
    (updater: (prev: Conversation[]) => Conversation[]) => {
      setConversations((prev) => {
        const next = updater(prev)
        persistConversations(next)
        return next
      })
    },
    [persistConversations]
  )

  const createConversation = useCallback(
    (options?: {
      title?: string
      modelId?: string
      agentMode?: AgentMode
      systemPrompt?: string
    }): Conversation => {
      const mode = options?.agentMode || 'direct'
      const modeCfg = AGENT_MODES.find((m) => m.id === mode)
      const now = new Date().toISOString()
      const newConv: Conversation = {
        id: crypto.randomUUID(),
        title: options?.title || 'Nova conversa',
        user_id: user?.id,
        model: options?.modelId || selectedModel || 'auto',
        agentMode: mode,
        systemPrompt: options?.systemPrompt ?? modeCfg?.systemPrompt ?? '',
        temperature: 0.4,
        maxTokens: 2048,
        is_favorite: false,
        created_at: now,
        updated_at: now,
        messages: [],
      }
      updateConversations((prev) => [newConv, ...prev])
      setCurrentConversationId(newConv.id)
      return newConv
    },
    [selectedModel, updateConversations, user?.id]
  )

  const loadConversation = useCallback((id: string) => {
    setCurrentConversationId(id)
    setError(null)
  }, [])

  const renameConversation = useCallback(
    (id: string, title: string) => {
      const clean = title.trim()
      if (!clean) return
      updateConversations((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, title: clean, updated_at: new Date().toISOString() } : c
        )
      )
    },
    [updateConversations]
  )

  const updateConversationSettings = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<Conversation, 'agentMode' | 'systemPrompt' | 'temperature' | 'maxTokens' | 'model'>
      >
    ) => {
      updateConversations((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, ...patch, updated_at: new Date().toISOString() } : c
        )
      )
    },
    [updateConversations]
  )

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsLoading(false)
  }, [])

  const runCompletion = useCallback(
    async (conv: Conversation, historyForApi: Message[], targetAssistantId: string) => {
      setIsLoading(true)
      setError(null)
      const controller = new AbortController()
      abortControllerRef.current = controller
      const startedAt = performance.now()

      const systemText = conv.systemPrompt?.trim()
      const payloadMessages = [
        ...(systemText ? [{ role: 'system', content: systemText }] : []),
        ...historyForApi.map((m) => ({ role: m.role, content: m.content })),
      ]

      const activeModel = conv.model || selectedModel || 'auto'

      const FALLBACK_MODELS = ['auto', 'nvidia/nemotron-3.5-lightning-30b-a3b']
      let lastError: Error | null = null
      let success = false

      for (const model of [activeModel, ...FALLBACK_MODELS.filter(m => m !== activeModel)]) {
        try {
          await api.streamChatCompletions(
            {
              model,
              messages: payloadMessages,
              temperature: conv.temperature ?? 0.4,
              max_tokens: conv.maxTokens ?? 2048,
              stream: false,
            },
          (chunk: any) => {
            const deltaText =
              chunk?.choices?.[0]?.delta?.content ??
              chunk?.choices?.[0]?.message?.content ??
              ''
            if (!deltaText) return
            const elapsed = Math.round(performance.now() - startedAt)

            updateConversations((prev) =>
              prev.map((c) => {
                if (c.id !== conv.id) return c
                const exists = c.messages.some((m) => m.id === targetAssistantId)
                const nextMessages = exists
                  ? c.messages.map((m) =>
                      m.id === targetAssistantId
                        ? {
                            ...m,
                            content: m.content + deltaText,
                            model: chunk?.model || activeModel,
                            usage: chunk?.usage || m.usage,
                            latencyMs: elapsed,
                          }
                        : m
                    )
                  : [
                      ...c.messages,
                      {
                        id: targetAssistantId,
                        role: 'assistant' as const,
                        content: deltaText,
                        created_at: new Date().toISOString(),
                        model: chunk?.model || activeModel,
                        agentMode: conv.agentMode || 'direct',
                        usage: chunk?.usage,
                        latencyMs: elapsed,
                      },
                    ]
                return {
                  ...c,
                  messages: nextMessages,
                  updated_at: new Date().toISOString(),
                }
              })
            )
          },
          () => {
            setIsLoading(false)
            abortControllerRef.current = null
          },
          (err: Error) => {
            setError(err.message)
            setIsLoading(false)
            abortControllerRef.current = null
          },
          controller.signal
        )
        } catch (err: any) {
          lastError = err
          console.warn(`Modelo ${model} falhou, tentando próximo...`, err.message)
          continue
        }
      }

      if (!success && lastError) {
        setError(lastError?.message || 'Falha ao obter resposta do modelo')
        setIsLoading(false)
        abortControllerRef.current = null
      }
    },
    [selectedModel, updateConversations]
  )

  const sendMessage = useCallback(
    async (content: string, files?: File[], options?: SendOptions) => {
      const trimmed = content.trim()
      if (!trimmed && (!files || files.length === 0)) return

      const conv =
        options?.conversationOverride ||
        currentConversation ||
        createConversation({
          title: trimmed ? trimmed.slice(0, 48) : 'Análise de arquivos',
          modelId: options?.modelOverride || selectedModel,
          agentMode: options?.agentMode || 'direct',
        })

      const uploadedArtifacts: NonNullable<Message['artifacts']> = []

      if (files && files.length > 0) {
        for (const file of files) {
          try {
            const res = await api.uploadFile(file)
            uploadedArtifacts.push({
              id: crypto.randomUUID(),
              type: 'file',
              name: file.name,
              file_id: res.id,
              file_name: res.original_name || file.name,
              mime_type: file.type,
              size: file.size,
              created_at: new Date().toISOString(),
            })
          } catch (err: any) {
            setError(`Falha no upload de ${file.name}: ${err.message}`)
          }
        }
      }

      const attachmentContext =
        uploadedArtifacts.length > 0
          ? `\n\n[Arquivos anexados pelo usuário: ${uploadedArtifacts.map((a) => a.name).join(', ')}]`
          : ''

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content: `${trimmed || 'Analise os arquivos anexados.'}${attachmentContext}`,
        created_at: new Date().toISOString(),
        artifacts: uploadedArtifacts.length > 0 ? uploadedArtifacts : undefined,
      }

      const autoTitle =
        conv.messages.length === 0 && conv.title === 'Nova conversa' && trimmed
          ? trimmed.length > 48
            ? `${trimmed.slice(0, 48)}...`
            : trimmed
          : conv.title

      const updatedConv: Conversation = {
        ...conv,
        title: autoTitle,
        agentMode: options?.agentMode || conv.agentMode || 'direct',
        model: options?.modelOverride || conv.model || selectedModel,
        messages: [...conv.messages, userMessage],
        updated_at: new Date().toISOString(),
      }

      updateConversations((prev) => {
        const exists = prev.some((c) => c.id === updatedConv.id)
        if (!exists) return [updatedConv, ...prev]
        return prev.map((c) => (c.id === updatedConv.id ? updatedConv : c))
      })
      setCurrentConversationId(updatedConv.id)

      const assistantId = `stream-${crypto.randomUUID()}`
      await runCompletion(updatedConv, updatedConv.messages, assistantId)
    },
    [createConversation, currentConversation, runCompletion, selectedModel, updateConversations]
  )

  const regenerateMessage = useCallback(
    async (messageId: string) => {
      if (!currentConversation) return
      const idx = currentConversation.messages.findIndex((m) => m.id === messageId)
      if (idx === -1) return

      const truncated = currentConversation.messages.slice(0, idx)
      const hasUser = truncated.some((m) => m.role === 'user')
      if (!hasUser) return

      const updatedConv: Conversation = {
        ...currentConversation,
        messages: truncated,
        updated_at: new Date().toISOString(),
      }
      updateConversations((prev) =>
        prev.map((c) => (c.id === updatedConv.id ? updatedConv : c))
      )

      const assistantId = `stream-${crypto.randomUUID()}`
      await runCompletion(updatedConv, truncated, assistantId)
    },
    [currentConversation, runCompletion, updateConversations]
  )

  const editMessage = useCallback(
    (messageId: string, newContent: string) => {
      if (!currentConversation) return
      updateConversations((prev) =>
        prev.map((c) =>
          c.id === currentConversation.id
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === messageId ? { ...m, content: newContent } : m
                ),
                updated_at: new Date().toISOString(),
              }
            : c
        )
      )
    },
    [currentConversation, updateConversations]
  )

  const setMessageFeedback = useCallback(
    (messageId: string, type: 'positive' | 'negative') => {
      if (!currentConversation) return
      updateConversations((prev) =>
        prev.map((c) =>
          c.id === currentConversation.id
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === messageId
                    ? { ...m, feedback: m.feedback === type ? null : type }
                    : m
                ),
              }
            : c
        )
      )
    },
    [currentConversation, updateConversations]
  )

  const deleteConversation = useCallback(
    (id: string) => {
      updateConversations((prev) => {
        const next = prev.filter((c) => c.id !== id)
        if (currentConversationId === id) {
          setCurrentConversationId(next[0]?.id || null)
        }
        return next
      })
    },
    [currentConversationId, updateConversations]
  )

  const toggleFavorite = useCallback(
    (id: string) => {
      updateConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, is_favorite: !c.is_favorite } : c))
      )
    },
    [updateConversations]
  )

  const selectModel = useCallback(
    (modelId: string) => {
      setSelectedModel(modelId)
      localStorage.setItem('avynt_default_model', modelId)
      if (currentConversation) {
        updateConversationSettings(currentConversation.id, { model: modelId })
      }
    },
    [currentConversation, updateConversationSettings]
  )

  const downloadFile = useCallback(async (id: string, filename?: string) => {
    await api.downloadFile(id, filename)
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return (
    <ChatContext.Provider
      value={{
        conversations,
        currentConversation,
        messages,
        isLoading,
        error,
        models,
        selectedModel,
        modelsLoading,
        createConversation,
        loadConversation,
        renameConversation,
        updateConversationSettings,
        sendMessage,
        stopGeneration,
        regenerateMessage,
        editMessage,
        setMessageFeedback,
        deleteConversation,
        toggleFavorite,
        loadModels,
        selectModel,
        downloadFile,
        clearError,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  return useContext(ChatContext)
}
