import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { api } from '../services/api'
import type { Conversation, Message, Model, Artifact, ChatState, ModelState } from '../types'

const ChatContext = createContext<{
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: Message[]
  isLoading: boolean
  error: string | null
  models: Model[]
  selectedModel: string | null
  modelsLoading: boolean
  createConversation: (title?: string, modelId?: string) => Promise<void>
  loadConversation: (id: string) => Promise<void>
  sendMessage: (content: string, files?: File[]) => Promise<void>
  stopGeneration: () => void
  regenerateMessage: (messageId: string) => Promise<void>
  editMessage: (messageId: string, newContent: string) => Promise<void>
  deleteConversation: (id: string) => Promise<void>
  toggleFavorite: (id: string) => Promise<void>
  loadModels: () => Promise<void>
  selectModel: (modelId: string) => void
  uploadFile: (file: File) => Promise<any>
  downloadFile: (id: string) => Promise<void>
  abortController: AbortController | null
}>({
  conversations: [],
  currentConversation: null,
  messages: [],
  isLoading: false,
  error: null,
  models: [],
  selectedModel: null,
  modelsLoading: false,
  createConversation: async () => {},
  loadConversation: async () => {},
  sendMessage: async () => {},
  stopGeneration: () => {},
  regenerateMessage: async () => {},
  editMessage: async () => {},
  deleteConversation: async () => {},
  toggleFavorite: async () => {},
  loadModels: async () => {},
  selectModel: () => {},
  uploadFile: async () => {},
  downloadFile: async () => {},
  abortController: null,
})

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState<string | null>(null)
  const [modelsLoading, setModelsLoading] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const loadConversations = useCallback(async () => {
    try {
      const data = await api.getConversations()
      setConversations(Array.isArray(data) ? data : [])
    } catch {
      // Conversations endpoint may not exist yet, use localStorage fallback
      const stored = localStorage.getItem('avynt_conversations')
      if (stored) {
        setConversations(JSON.parse(stored))
      }
    }
  }, [])

  const loadModels = useCallback(async () => {
    setModelsLoading(true)
    try {
      const data = await api.getModels()
      const modelsData = Array.isArray(data) ? data : data.data || []
      setModels(modelsData.map((m: any) => ({
        id: m.id || m.model || m.name,
        name: m.name || m.id || m.model,
        provider: m.provider || 'unknown',
        context_window: m.context_window,
        capabilities: m.capabilities || [],
        available: m.available !== false,
      })))
      if (modelsData.length > 0 && !selectedModel) {
        setSelectedModel(modelsData[0].id || modelsData[0].model || modelsData[0].name)
      }
    } catch (err) {
      console.error('Failed to load models:', err)
    } finally {
      setModelsLoading(false)
    }
  }, [selectedModel])

  useEffect(() => {
    loadConversations()
    loadModels()
  }, [loadConversations, loadModels])

  const createConversation = useCallback(async (title = 'Nova Conversa', modelId?: string) => {
    try {
      setIsLoading(true)
      const conversation: Conversation = {
        id: crypto.randomUUID(),
        title,
        user_id: 0, // Will be set by backend
        model: modelId || selectedModel,
        is_favorite: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        messages: [],
      }

      // Try backend first, fallback to localStorage
      try {
        const created = await api.createConversation({ title, model: conversation.model })
        conversation.id = created.id || conversation.id
      } catch {
        // Backend may not have conversations endpoint yet
      }

      const updated = [...conversations, conversation]
      setConversations(updated)
      localStorage.setItem('avynt_conversations', JSON.stringify(updated))
      setCurrentConversation(conversation)
      setMessages([])
    } finally {
      setIsLoading(false)
    }
  }, [conversations, selectedModel])

  const loadConversation = useCallback(async (id: string) => {
    try {
      setIsLoading(true)
      const conv = conversations.find(c => c.id === id)
      if (conv) {
        setCurrentConversation(conv)
        setMessages(conv.messages || [])
      } else {
        // Try backend
        try {
          const data = await api.getConversation(id)
          setCurrentConversation(data)
          setMessages(data.messages || [])
        } catch {
          // Conversation not found
        }
      }
    } finally {
      setIsLoading(false)
    }
  }, [conversations])

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsLoading(false)
  }, [])

  const sendMessage = useCallback(async (content: string, files?: File[]) => {
    if (!currentConversation) {
      await createConversation('Nova Conversa', selectedModel)
    }

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      created_at: new Date().toISOString(),
    }

    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)
    setError(null)

    // Handle file uploads
    if (files && files.length > 0) {
      for (const file of files) {
        try {
          const uploadResult = await api.uploadFile(file, currentConversation?.id)
          // Add file message
          const fileMessage: Message = {
            id: crypto.randomUUID(),
            role: 'user',
            content: `[Arquivo anexado: ${file.name}]`,
            created_at: new Date().toISOString(),
            artifacts: [{
              id: crypto.randomUUID(),
              type: 'file',
              name: file.name,
              file_id: uploadResult.id,
              file_name: file.name,
              mime_type: file.type,
              size: file.size,
              created_at: new Date().toISOString(),
            }],
          }
          setMessages(prev => [...prev, fileMessage])
        } catch (err) {
          setError(`Erro no upload do arquivo ${file.name}: ${(err as Error).message}`)
        }
      }
    }

    abortControllerRef.current = new AbortController()

    try {
      await api.streamChatCompletions(
        {
          model: currentConversation?.model || selectedModel,
          messages: [...messages, userMessage].map(m => ({ role: m.role, content: m.content })),
          stream: true,
        },
        (chunk: any) => {
          // Handle streaming chunks
          if (chunk.choices?.[0]?.delta?.content) {
            const content = chunk.choices[0].delta.content
            setMessages(prev => {
              const last = prev[prev.length - 1]
              if (last?.role === 'assistant' && last.id.startsWith('stream-')) {
                return [
                  ...prev.slice(0, -1),
                  { ...last, content: last.content + content },
                ]
              }
              return [
                ...prev,
                {
                  id: 'stream-' + userMessage.id,
                  role: 'assistant',
                  content,
                  created_at: new Date().toISOString(),
                },
              ]
            })
          }
        },
        () => {
          // Stream done
          setIsLoading(false)
          abortControllerRef.current = null
          // Save conversation
          saveConversation()
        },
        (err: Error) => {
          setError(err.message)
          setIsLoading(false)
          abortControllerRef.current = null
        }
      )
    } catch (err: any) {
      setError(err.message)
      setIsLoading(false)
      abortControllerRef.current = null
    }
  }, [currentConversation, selectedModel, messages, userMessage])

  const regenerateMessage = useCallback(async (messageId: string) => {
    const msgIndex = messages.findIndex(m => m.id === messageId)
    if (msgIndex === -1) return

    const message = messages[msgIndex]
    if (message.role !== 'assistant') return

    // Get the previous user message
    const userMsgIndex = messages.lastIndexOf(
      messages.find(m => m.role === 'user' && messages.indexOf(m) < msgIndex) || messages[0]
    )

    if (userMsgIndex === -1) return

    const userMessage = messages[userMsgIndex]
    setMessages(prev => prev.filter((_, i) => i >= msgIndex))
    setIsLoading(true)

    try {
      await api.streamChatCompletions(
        {
          model: currentConversation?.model || selectedModel,
          messages: messages.slice(0, userMsgIndex + 1).map(m => ({ role: m.role, content: m.content })),
          stream: true,
        },
        (chunk: any) => {
          if (chunk.choices?.[0]?.delta?.content) {
            const content = chunk.choices[0].delta.content
            setMessages(prev => {
              const last = prev[prev.length - 1]
              if (last?.role === 'assistant' && last.id.startsWith('stream-')) {
                return [
                  ...prev.slice(0, -1),
                  { ...last, content: last.content + content },
                ]
              }
              return [
                ...prev,
                {
                  id: 'stream-' + messageId,
                  role: 'assistant',
                  content,
                  created_at: new Date().toISOString(),
                },
              ]
            })
          }
        },
        () => {
          setIsLoading(false)
          saveConversation()
        },
        (err: Error) => {
          setError(err.message)
          setIsLoading(false)
        }
      )
    } catch (err: any) {
      setError(err.message)
      setIsLoading(false)
    }
  }, [messages, currentConversation, selectedModel])

  const editMessage = useCallback(async (messageId: string, newContent: string) => {
    setMessages(prev =>
      prev.map(m =>
        m.id === messageId ? { ...m, content: newContent } : m
      )
    )
    saveConversation()
  }, [])

  const deleteConversation = useCallback(async (id: string) => {
    try {
      await api.deleteConversation(id)
    } catch {
      // Backend may not support deletion
    }
    setConversations(prev => {
      const updated = prev.filter(c => c.id !== id)
      localStorage.setItem('avynt_conversations', JSON.stringify(updated))
      return updated
    })
    if (currentConversation?.id === id) {
      setCurrentConversation(null)
      setMessages([])
    }
  }, [currentConversation])

  const toggleFavorite = useCallback(async (id: string) => {
    try {
      await api.updateConversation(id, { is_favorite: true })
    } catch {
      // Backend may not support
    }
    setConversations(prev =>
      prev.map(c =>
        c.id === id ? { ...c, is_favorite: !c.is_favorite } : c
      )
    )
    localStorage.setItem('avynt_conversations', JSON.stringify(
      prev.map(c => c.id === id ? { ...c, is_favorite: !c.is_favorite } : c)
    ))
  }, [])

  const selectModel = useCallback((modelId: string) => {
    setSelectedModel(modelId)
    if (currentConversation) {
      setCurrentConversation({ ...currentConversation, model: modelId })
    }
  }, [currentConversation])

  const uploadFile = useCallback(async (file: File) => {
    if (!currentConversation) {
      throw new Error('Nenhuma conversa ativa')
    }
    return await api.uploadFile(file, currentConversation.id)
  }, [currentConversation])

  const downloadFile = useCallback(async (id: string) => {
    await api.downloadFile(id)
  }, [])

  const saveConversation = useCallback(() => {
    if (!currentConversation) return
    const updated = conversations.map(c =>
      c.id === currentConversation.id
        ? { ...currentConversation, messages, updated_at: new Date().toISOString() }
        : c
    )
    setConversations(updated)
    localStorage.setItem('avynt_conversations', JSON.stringify(updated))
  }, [currentConversation, messages, conversations])

  return (
    <ChatContext.Provider value={{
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
      sendMessage,
      stopGeneration,
      regenerateMessage,
      editMessage,
      deleteConversation,
      toggleFavorite,
      loadModels,
      selectModel,
      uploadFile,
      downloadFile,
      abortController: abortControllerRef.current,
    }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (!context) {
    throw new Error('useChat must be used within ChatProvider')
  }
  return context
}
