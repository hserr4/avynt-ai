import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  LayoutDashboard,
  MessageSquareText,
  CheckSquare,
  Bot,
  Cpu,
  FolderOpen,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  ArrowRight,
  MessageSquarePlus,
} from 'lucide-react'
import { useChat } from '../../context/ChatContext'
import { useTheme } from '../../context/ThemeContext'
import { CORPORATE_PLAYBOOKS } from '../../data/playbooks'
import { cn } from '../../utils/cn'

interface CommandItem {
  id: string
  group: string
  label: string
  hint?: string
  icon: React.ElementType
  action: () => void
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [query, setQuery] = React.useState('')
  const [activeIndex, setActiveIndex] = React.useState(0)
  const navigate = useNavigate()
  const { createConversation, sendMessage, conversations, loadConversation } = useChat()
  const { theme, toggleTheme } = useTheme()
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  const items: CommandItem[] = React.useMemo(() => {
    const base: CommandItem[] = [
      {
        id: 'new-chat',
        group: 'Ações Rápidas',
        label: 'Iniciar nova conversa no Chat Studio',
        hint: 'Workspace',
        icon: MessageSquarePlus,
        action: () => {
          createConversation({ title: 'Nova conversa' })
          navigate('/chat')
        },
      },
      {
        id: 'toggle-theme',
        group: 'Ações Rápidas',
        label: theme === 'dark' ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro',
        hint: 'Aparência',
        icon: theme === 'dark' ? Sun : Moon,
        action: () => toggleTheme(),
      },
      {
        id: 'nav-dashboard',
        group: 'Navegação',
        label: 'Ir para Command Center (Dashboard)',
        icon: LayoutDashboard,
        action: () => navigate('/dashboard'),
      },
      {
        id: 'nav-chat',
        group: 'Navegação',
        label: 'Ir para Chat Studio',
        icon: MessageSquareText,
        action: () => navigate('/chat'),
      },
      {
        id: 'nav-tasks',
        group: 'Navegação',
        label: 'Ir para Tarefas & Aprovações HITL',
        icon: CheckSquare,
        action: () => navigate('/tasks'),
      },
      {
        id: 'nav-agents',
        group: 'Navegação',
        label: 'Ir para Agentes (Hermes, RuFlo, OpenHands)',
        icon: Bot,
        action: () => navigate('/agents'),
      },
      {
        id: 'nav-models',
        group: 'Navegação',
        label: 'Ir para Hub de Modelos IA',
        icon: Cpu,
        action: () => navigate('/models'),
      },
      {
        id: 'nav-files',
        group: 'Navegação',
        label: 'Ir para Cofre de Arquivos',
        icon: FolderOpen,
        action: () => navigate('/files'),
      },
      {
        id: 'nav-admin',
        group: 'Navegação',
        label: 'Ir para Governança & Auditoria',
        icon: ShieldCheck,
        action: () => navigate('/admin'),
      },
    ]

    const playbookItems: CommandItem[] = CORPORATE_PLAYBOOKS.map((pb) => ({
      id: `pb-${pb.id}`,
      group: 'Playbooks Corporativos',
      label: pb.title,
      hint: `${pb.category} • ${pb.agentMode}`,
      icon: Sparkles,
      action: () => {
        const conv = createConversation({
          title: pb.title,
          agentMode: pb.agentMode,
        })
        navigate('/chat')
        void sendMessage(pb.prompt, [], {
          conversationOverride: conv,
          agentMode: pb.agentMode,
        })
      },
    }))

    const recentConvs: CommandItem[] = conversations.slice(0, 5).map((conv) => ({
      id: `conv-${conv.id}`,
      group: 'Conversas Recentes',
      label: conv.title,
      hint: `${conv.messages.length} msgs`,
      icon: MessageSquareText,
      action: () => {
        loadConversation(conv.id)
        navigate('/chat')
      },
    }))

    return [...base, ...playbookItems, ...recentConvs]
  }, [conversations, createConversation, loadConversation, navigate, sendMessage, theme, toggleTheme])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        i.hint?.toLowerCase().includes(q)
    )
  }, [items, query])

  React.useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      )
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault()
      filtered[activeIndex].action()
      onClose()
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Digite um comando, página, playbook ou conversa..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              Nenhum comando encontrado para "{query}"
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon
              const active = idx === activeIndex
              const showGroupHeader =
                idx === 0 || filtered[idx - 1].group !== item.group
              return (
                <div key={item.id}>
                  {showGroupHeader && (
                    <div className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.action()
                      onClose()
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors',
                      active ? 'bg-primary/15 text-primary' : 'hover:bg-accent'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate font-medium">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.hint && (
                        <span className="text-[10px] text-muted-foreground">{item.hint}</span>
                      )}
                      {active && <ArrowRight className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
