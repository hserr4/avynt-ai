import * as React from 'react'
import {
  Search,
  Star,
  Trash2,
  Plus,
  PanelLeftClose,
  MessageSquareText,
  Pencil,
  Check,
  X,
} from 'lucide-react'
import { Button } from '../ui'
import { cn } from '../../utils/cn'
import type { Conversation } from '../../types'

interface ChatSidebarProps {
  conversations: Conversation[]
  currentConversationId: string | null
  onSelectConversation: (id: string) => void
  onNewConversation: () => void
  onDeleteConversation: (id: string) => void
  onRenameConversation: (id: string, title: string) => void
  onToggleFavorite: (id: string) => void
  isCollapsed: boolean
  onToggleCollapse: () => void
}

export function Sidebar({
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
  onToggleFavorite,
  isCollapsed,
  onToggleCollapse,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = React.useState('')

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) => c.title.toLowerCase().includes(q))
  }, [conversations, searchQuery])

  const favorites = filtered.filter((c) => c.is_favorite)
  const regular = filtered.filter((c) => !c.is_favorite)

  if (isCollapsed) return null

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-border bg-surface/60">
      <div className="flex h-12 items-center justify-between border-b border-border px-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Histórico ({conversations.length})
        </span>
        <div className="flex items-center gap-1">
          <Button
            size="smIcon"
            variant="ghost"
            onClick={onNewConversation}
            title="Nova conversa"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            size="smIcon"
            variant="ghost"
            onClick={onToggleCollapse}
            title="Recolher histórico"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="p-3 space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Filtrar conversas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <Button onClick={onNewConversation} className="w-full h-9 text-xs">
          <Plus className="h-3.5 w-3.5" />
          Nova conversa
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-4">
        {favorites.length > 0 && (
          <div>
            <h3 className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Favoritas
            </h3>
            <div className="space-y-1">
              {favorites.map((conv) => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  isActive={conv.id === currentConversationId}
                  onSelect={() => onSelectConversation(conv.id)}
                  onDelete={() => onDeleteConversation(conv.id)}
                  onRename={(title) => onRenameConversation(conv.id, title)}
                  onToggleFavorite={() => onToggleFavorite(conv.id)}
                />
              ))}
            </div>
          </div>
        )}

        {regular.length > 0 && (
          <div>
            <h3 className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Recentes
            </h3>
            <div className="space-y-1">
              {regular.map((conv) => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  isActive={conv.id === currentConversationId}
                  onSelect={() => onSelectConversation(conv.id)}
                  onDelete={() => onDeleteConversation(conv.id)}
                  onRename={(title) => onRenameConversation(conv.id, title)}
                  onToggleFavorite={() => onToggleFavorite(conv.id)}
                />
              ))}
            </div>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="px-4 py-8 text-center text-xs text-muted-foreground">
            {searchQuery
              ? 'Nenhuma conversa encontrada.'
              : 'Suas conversas aparecerão aqui.'}
          </div>
        )}
      </div>
    </aside>
  )
}

function ConversationItem({
  conversation,
  isActive,
  onSelect,
  onDelete,
  onRename,
  onToggleFavorite,
}: {
  conversation: Conversation
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
  onRename: (title: string) => void
  onToggleFavorite: () => void
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(conversation.title)

  const submitRename = () => {
    if (draft.trim()) {
      onRename(draft.trim())
    }
    setEditing(false)
  }

  return (
    <div
      onClick={() => !editing && onSelect()}
      className={cn(
        'group flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 cursor-pointer transition-colors border',
        isActive
          ? 'border-primary/30 bg-primary/10 text-foreground'
          : 'border-transparent hover:bg-accent/70 text-muted-foreground hover:text-foreground'
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <MessageSquareText
          className={cn('h-3.5 w-3.5 shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')}
        />
        {editing ? (
          <div className="flex flex-1 items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitRename()
                if (e.key === 'Escape') setEditing(false)
              }}
              autoFocus
              className="h-6 w-full rounded border border-input bg-background px-1.5 text-xs outline-none"
            />
            <button
              type="button"
              onClick={submitRename}
              className="p-0.5 text-emerald-500 hover:bg-emerald-500/10 rounded"
            >
              <Check className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="p-0.5 text-muted-foreground hover:bg-accent rounded"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground">{conversation.title}</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {conversation.messages.length} msgs • {conversation.agentMode || 'direct'}
            </p>
          </div>
        )}
      </div>

      {!editing && (
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleFavorite()
            }}
            className="rounded p-1 hover:bg-background/80"
            title="Favoritar"
          >
            <Star
              className={cn(
                'h-3 w-3',
                conversation.is_favorite ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'
              )}
            />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setDraft(conversation.title)
              setEditing(true)
            }}
            className="rounded p-1 text-muted-foreground hover:bg-background/80 hover:text-foreground"
            title="Renomear"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="rounded p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
            title="Excluir"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  )
}
