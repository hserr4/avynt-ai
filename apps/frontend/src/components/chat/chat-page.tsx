import * as React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { MessageCircle, Settings, LogOut, Maximize2, Minimize2, HelpCircle, Upload, Download } from 'lucide-react'
import { Sidebar } from './sidebar'
import { MessageList } from './MessageList'
import { MessageInput } from './message-input'
import { ModelSelector } from './model-selector'
import { Button } from '../ui/button'
import { cn } from '../utils/cn'
import { useChat } from '../context/ChatContext'
import { useAuth } from '../context/AuthContext'
import type { File as FileType } from '../types'

export function ChatPage() {
  const {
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
  } = useChat()

  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [showSettings, setShowSettings] = React.useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false)
  const [uploadedFiles, setUploadedFiles] = React.useState<File[]>([])
  const [streamingMessageId, setStreamingMessageId] = React.useState<string | null>(null)

  const handleSendMessage = async (content: string, files: File[]) => {
    if (!currentConversation) {
      await createConversation('Nova Conversa', selectedModel)
    }
    await sendMessage(content, files)
    setUploadedFiles([])
  }

  const handleRegenerate = async (messageId: string) => {
    await regenerateMessage(messageId)
  }

  const handleEditMessage = async (messageId: string, newContent: string) => {
    await editMessage(messageId, newContent)
  }

  const handleNewConversation = () => {
    createConversation('Nova Conversa', selectedModel)
    setUploadedFiles([])
  }

  const handleLogout = async () => {
    await logout()
  }

  const handleFileSelect = (files: File[]) => {
    setUploadedFiles(files)
  }

  const handleDownloadFile = (id: string) => {
    downloadFile(id)
  }

  const streamingMessage = messages.find(m => m.id === streamingMessageId || m.id.startsWith('stream-'))

  return (
    <div className="flex h-full flex-col bg-background dark:bg-gray-900">
      <Sidebar
        conversations={conversations}
        currentConversationId={currentConversation?.id}
        onSelectConversation={loadConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={deleteConversation}
        onToggleFavorite={toggleFavorite}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        onSettings={() => setShowSettings(true)}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-12 border-b border-border bg-background/50 dark:bg-gray-900/50 px-6 flex items-center justify-between z-10">
          <div className="flex items-center gap-4">
            {!currentConversation && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-avynt-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">A</span>
                </div>
                <span className="font-bold text-avynt-600 dark:text-avynt-400 text-sm tracking-tight">AVYNT AI</span>
              </div>
            )}
            {currentConversation && (
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-semibold truncate max-w-[200px]">
                  {currentConversation.title || 'Nova Conversa'}
                </h1>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newTitle = prompt('Renomear conversa:', currentConversation.title)
                      if (newTitle) {
                        // Update title logic would go here
                      }
                    }}
                    title="Renomear conversa"
                  >
                    <span className="flex items-center gap-1">
                      <span className="w-3 h-3 rounded-full bg-avynt-600" />
                      Editar
                    </span>
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ModelSelector
                models={models}
                selectedModel={selectedModel}
                onSelect={selectModel}
                isLoading={modelsLoading}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowSettings(true)}
                title="Configurações"
              >
                <Settings size={16} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleLogout}
                title="Sair"
              >
                <LogOut size={16} />
              </Button>
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col min-h-0">
          {currentConversation ? (
            <>
              <div className="flex-1 overflow-y-auto p-4">
                <MessageList
                  messages={messages}
                  isStreaming={!!streamingMessage}
                  streamingMessageId={streamingMessage?.id || undefined}
                  onCopy={(content) => {
                    navigator.clipboard.writeText(content)
                  }}
                  onRegenerate={handleRegenerate}
                  onEdit={handleEditMessage}
                  onFeedback={(messageId, type) => {
                    // Feedback handling would go here
                    console.log('Feedback:', messageId, type)
                  }}
                />
              </div>
              <MessageInput
                value=""
                onChange={() => {}}
                onSubmit={handleSendMessage}
                onFilesChange={setUploadedFiles}
                isStreaming={!!streamingMessage}
                disabled={!currentConversation}
                files={uploadedFiles}
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="max-w-md text-center">
                <div className="w-16 h-16 rounded-full bg-avynt-600/20 flex items-center justify-center mb-4">
                  <MessageCircle size={32} className="text-avynt-600" />
                </div>
                <h2 className="text-xl font-bold mb-2">Bem-vindo ao AVYNT AI</h2>
                <p className="text-muted-foreground dark:text-gray-400 mb-6">
                  Comece uma conversa selecionando "Nova conversa" na barra lateral.
                </p>
                <Button
                  onClick={handleNewConversation}
                  className="w-full py-3"
                >
                  Nova conversa
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ChatPage
