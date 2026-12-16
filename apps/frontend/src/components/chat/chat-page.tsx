import * as React from 'react'
import {
  PanelLeftOpen,
  SlidersHorizontal,
  Download,
  Sparkles,
  Bot,
  AlertCircle,
  X,
  ArrowRight,
  ListTodo,
} from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { Sidebar } from './sidebar'
import { MessageList } from './MessageList'
import { MessageInput } from './message-input'
import { ModelSelector } from './model-selector'
import { ArtifactStudio } from './ArtifactStudio'
import { Badge, Button, Modal, Textarea } from '../ui'
import { useChat } from '../../context/ChatContext'
import { AGENT_MODES, CORPORATE_PLAYBOOKS } from '../../data/playbooks'
import { api } from '../../services/api'
import { cn } from '../../utils/cn'
import type { ExtractedCodeBlock } from '../ui/markdown'
import type { AgentMode } from '../../types'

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
  } = useChat()

  const navigate = useNavigate()
  const [inputValue, setInputValue] = React.useState('')
  const [uploadedFiles, setUploadedFiles] = React.useState<File[]>([])
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false)
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const [activeArtifact, setActiveArtifact] = React.useState<ExtractedCodeBlock | null>(null)

  const activeAgentMode: AgentMode = currentConversation?.agentMode || 'direct'
  const activeAgentConfig = AGENT_MODES.find((a) => a.id === activeAgentMode) || AGENT_MODES[0]

  // Mapeamento de modelo recomendado por agente
  const AGENT_MODEL_MAP: Record<AgentMode, string> = {
    direct: 'auto',
    hermes: 'auto',
    ruflo: 'auto',
    openhands: 'auto',
  }

  const getRecommendedModel = (mode: AgentMode): string => {
    return AGENT_MODEL_MAP[mode] || 'auto'
  }

  const [draftSystemPrompt, setDraftSystemPrompt] = React.useState('')
  const [draftTemp, setDraftTemp] = React.useState(0.4)
  const [draftMaxTokens, setDraftMaxTokens] = React.useState(2048)

  React.useEffect(() => {
    if (settingsOpen && currentConversation) {
      setDraftSystemPrompt(currentConversation.systemPrompt || activeAgentConfig.systemPrompt)
      setDraftTemp(currentConversation.temperature ?? 0.4)
      setDraftMaxTokens(currentConversation.maxTokens ?? 2048)
    }
  }, [settingsOpen, currentConversation, activeAgentConfig.systemPrompt])

  const handleAgentModeChange = (mode: AgentMode) => {
    const cfg = AGENT_MODES.find((m) => m.id === mode)
    if (!currentConversation) {
      createConversation({
        title: 'Nova conversa',
        agentMode: mode,
        modelId: getRecommendedModel(mode),
      })
      return
    }
    updateConversationSettings(currentConversation.id, {
      agentMode: mode,
      systemPrompt: cfg?.systemPrompt || '',
      model: getRecommendedModel(mode),
    })
    selectModel(getRecommendedModel(mode))
    toast.success(`Modo alterado para ${cfg?.label}`)
  }

  const handleSend = async (content: string, files: File[]) => {
    await sendMessage(content, files, { agentMode: activeAgentMode })
  }

  const handleExportMarkdown = () => {
    if (!currentConversation || messages.length === 0) return
    const md = [
      `# ${currentConversation.title}`,
      `Modelo: ${currentConversation.model || selectedModel} | Modo: ${activeAgentConfig.label}`,
      '',
      ...messages.map(
        (m) => `### ${m.role === 'user' ? 'Usuário' : 'AVYNT AI'}\n\n${m.content}\n`
      ),
    ].join('\n')

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${currentConversation.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Conversa exportada em Markdown')
  }

  const handlePromoteToTask = async () => {
    if (!currentConversation || messages.length === 0) return
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant')
    const description = (lastAssistant?.content || messages[0]?.content || '').slice(0, 4000)
    try {
      await api.createTask({
        title: currentConversation.title,
        description,
      })
      toast.success('Tarefa criada a partir desta conversa')
      navigate('/tasks')
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível criar tarefa')
    }
  }

  return (
    <div className="flex h-full w-full overflow-hidden bg-background">
      {/* Conversations History Drawer */}
      <Sidebar
        conversations={conversations}
        currentConversationId={currentConversation?.id || null}
        onSelectConversation={loadConversation}
        onNewConversation={() => createConversation({ title: 'Nova conversa', agentMode: activeAgentMode })}
        onDeleteConversation={deleteConversation}
        onRenameConversation={renameConversation}
        onToggleFavorite={toggleFavorite}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(true)}
      />

      {/* Main Chat Column */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        {/* Studio Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface/60 px-4 py-2">
          <div className="flex items-center gap-2 min-w-0">
            {isSidebarCollapsed && (
              <Button
                size="smIcon"
                variant="ghost"
                onClick={() => setIsSidebarCollapsed(false)}
                title="Mostrar histórico"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            )}

            {/* Agent Mode Selector Pills */}
            <div className="flex items-center gap-1 overflow-x-auto py-0.5">
              {AGENT_MODES.map((mode) => {
                const active = activeAgentMode === mode.id
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleAgentModeChange(mode.id)}
                    title={mode.tagline}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-all',
                      active
                        ? mode.accent
                        : 'border-transparent text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <Bot className="h-3.5 w-3.5" />
                    <span>{mode.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ModelSelector
              models={models}
              selectedModel={currentConversation?.model || selectedModel}
              onSelect={selectModel}
              onRefresh={loadModels}
              isLoading={modelsLoading}
            />

            <Button
              size="smIcon"
              variant="outline"
              onClick={() => setSettingsOpen(true)}
              title="Parâmetros do modelo & System Prompt"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </Button>

            {messages.length > 0 && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handlePromoteToTask}
                  title="Transformar em Tarefa Orquestrada"
                  className="hidden sm:inline-flex"
                >
                  <ListTodo className="h-3.5 w-3.5" />
                  <span>Virar Tarefa</span>
                </Button>
                <Button
                  size="smIcon"
                  variant="outline"
                  onClick={handleExportMarkdown}
                  title="Exportar conversa (.md)"
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button type="button" onClick={clearError} className="rounded p-1 hover:bg-destructive/15">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Messages or Empty Welcome Canvas */}
        {messages.length > 0 ? (
          <MessageList
            messages={messages}
            isLoading={isLoading}
            onCopy={(content) => {
              navigator.clipboard.writeText(content)
              toast.success('Texto copiado')
            }}
            onRegenerate={regenerateMessage}
            onEdit={editMessage}
            onFeedback={setMessageFeedback}
            onDownloadFile={downloadFile}
            onOpenArtifact={(block) => setActiveArtifact(block)}
          />
        ) : (
          <div className="flex-1 overflow-y-auto px-4 py-10">
            <div className="mx-auto max-w-3xl space-y-8">
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-avynt-500 to-indigo-600 text-white shadow-glow">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <Badge variant="default">{activeAgentConfig.label}</Badge>
                  <Badge variant="outline">{activeAgentConfig.badge}</Badge>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Como o AVYNT AI pode acelerar seu trabalho hoje?
                </h2>
                <p className="mx-auto max-w-xl text-sm text-muted-foreground">
                  {activeAgentConfig.tagline}. Envie uma solicitação abaixo, anexe arquivos ou selecione um playbook corporativo pronto.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CORPORATE_PLAYBOOKS.map((pb) => (
                  <button
                    key={pb.id}
                    type="button"
                    onClick={() => {
                      const conv = createConversation({
                        title: pb.title,
                        agentMode: pb.agentMode,
                      })
                      void sendMessage(pb.prompt, [], {
                        conversationOverride: conv,
                        agentMode: pb.agentMode,
                      })
                    }}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 text-left hover:border-primary/50 hover:bg-primary/5 transition-all"
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <Badge variant="secondary">{pb.category}</Badge>
                        <span className="text-[10px] font-mono uppercase text-primary">
                          {pb.agentMode}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-semibold group-hover:text-primary transition-colors">
                        {pb.title}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                        {pb.description}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{pb.deliverable}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Controlled Input Bar */}
        <MessageInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSend}
          onStop={stopGeneration}
          onFilesChange={setUploadedFiles}
          isStreaming={isLoading}
          files={uploadedFiles}
        />
      </div>

      {/* Live Artifacts Studio Split Panel */}
      <ArtifactStudio artifact={activeArtifact} onClose={() => setActiveArtifact(null)} />

      {/* Parameters Modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Parâmetros da Conversa"
        description="Ajuste o comportamento do modelo e instruções de sistema para esta conversa."
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">System Prompt ({activeAgentConfig.label})</label>
            <Textarea
              value={draftSystemPrompt}
              onChange={(e) => setDraftSystemPrompt(e.target.value)}
              rows={4}
              placeholder="Instruções de contexto corporativo..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Temperatura ({draftTemp})</label>
              <input
                type="range"
                min="0"
                max="1.2"
                step="0.1"
                value={draftTemp}
                onChange={(e) => setDraftTemp(parseFloat(e.target.value))}
                className="w-full accent-primary"
              />
              <p className="text-[10px] text-muted-foreground">
                0.0 = determinístico • 1.0 = criativo
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Máximo de Tokens</label>
              <input
                type="number"
                min={256}
                max={16384}
                step={256}
                value={draftMaxTokens}
                onChange={(e) => setDraftMaxTokens(Number(e.target.value) || 2048)}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                const target =
                  currentConversation ||
                  createConversation({ title: 'Nova conversa', agentMode: activeAgentMode })
                updateConversationSettings(target.id, {
                  systemPrompt: draftSystemPrompt,
                  temperature: draftTemp,
                  maxTokens: draftMaxTokens,
                })
                setSettingsOpen(false)
                toast.success('Parâmetros aplicados')
              }}
            >
              Salvar Parâmetros
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default ChatPage
