import * as React from 'react'
import { Search, Clock, Star, Folder, Trash2, Plus, ChevronLeft, Settings, LogOut, MessageCircle } from 'lucide-react'
import { Button } from '../ui'
import { cn } from '../../utils/cn'
import type { Conversation } from '../../types'

interface SidebarProps {
  conversations: Conversation[]
  currentConversationId: string | null
  onSelectConversation: (id: string) => void
  onNewConversation: () => void
  onDeleteConversation: (id: string) => void
  onToggleFavorite: (id: string) => void
  isCollapsed: boolean
  onToggleCollapse: () => void
  onSettings: () => void
  onLogout: () => void
}

export function Sidebar({
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onToggleFavorite,
  isCollapsed,
  onToggleCollapse,
  onSettings,
  onLogout,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = React.useState('')
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false)

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const favoriteConversations = filteredConversations.filter(c => c.is_favorite)
  const regularConversations = filteredConversations.filter(c => !c.is_favorite)

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 bottom-0 z-50 border-r border-border bg-background dark:bg-gray-900 transition-all duration-300',
        isCollapsed ? 'w-16' : 'w-80'
      )}
    >
      {!isCollapsed && (
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between h-12 px-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-avynt-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">A</span>
              </div>
              <span className="font-bold text-avynt-600 dark:text-avynt-400 text-sm tracking-tight">AVYNT AI</span>
            </div>
            <Button
              size="smIcon"
              variant="ghost"
              onClick={onToggleCollapse}
              title="Recolher sidebar"
            >
              <ChevronLeft size={18} />
            </Button>
          </div>

          {/* Search */}
          <div className="px-4 py-3">
            <div className="relative">
              <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Buscar conversas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-md border border-input bg-background text-sm outline-none focus:ring-1 focus:ring-avynt-600"
              />
            </div>
          </div>

          {/* New conversation button */}
          <div className="px-4 py-2">
            <Button
              onClick={onNewConversation}
              className="w-full flex items-center gap-2 text-sm"
            >
              <Plus size={14} />
              Nova conversa
            </Button>
          </div>

          {/* Conversations list */}
          <div className="flex-1 overflow-y-auto p-2">
            {favoriteConversations.length > 0 && (
              <div className="px-2 mb-2">
                <h3 className="text-xs font-semibold text-muted-foreground dark:text-gray-400 mb-2 uppercase tracking-wider">Favoritos</h3>
                <div className="space-y-1">
                  {favoriteConversations.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conversation={conv}
                      isActive={conv.id === currentConversationId}
                      onSelect={() => onSelectConversation(conv.id)}
                      onDelete={() => onDeleteConversation(conv.id)}
                      onToggleFavorite={() => onToggleFavorite(conv.id)}
                    />
                  ))}
                </div>
              </div>
            )}
            {regularConversations.length > 0 && (
              <div className="px-2 mb-2">
                <h3 className="text-xs font-semibold text-muted-foreground dark:text-gray-400 mb-2 uppercase tracking-wider">Conversas</h3>
                <div className="space-y-1">
                  {regularConversations.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conversation={conv}
                      isActive={conv.id === currentConversationId}
                      onSelect={() => onSelectConversation(conv.id)}
                      onDelete={() => onDeleteConversation(conv.id)}
                      onToggleFavorite={() => onToggleFavorite(conv.id)}
                    />
                  ))}
                </div>
              </div>
            )}
            {filteredConversations.length === 0 && searchQuery && (
              <div className="px-4 py-4 text-center">
                <span className="text-xs text-muted-foreground dark:text-gray-400">Nenhuma conversa encontrada</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Collapsed sidebar */}
      {isCollapsed && (
        <div className="flex flex-col items-center justify-between h-full px-1 py-4">
          <div className="flex items-center justify-center w-full h-10 group">
            <div className="w-6 h-6 bg-avynt-600 rounded flex items-center justify-center">
              <span className="text-[10px] font-bold text-white">A</span>
            </div>
          </div>
          <div className="flex items-center justify-center w-full h-10 mt-auto group">
            <Button
              size="smIcon"
              variant="ghost"
              onClick={onSettings}
              title="Configurações"
            >
              <Settings size={16} />
            </Button>
          </div>
          <div className="flex items-center justify-center w-full h-10 group">
            <Button
              size="smIcon"
              variant="destructive"
              onClick={onLogout}
              title="Sair"
            >
              <LogOut size={16} />
            </Button>
          </div>
        </div>
      )}
    </aside>
  )
}

interface ConversationItemProps {
  conversation: Conversation
  isActive: boolean
  onSelect: () => void
  onDelete: (id: string) => void
  onToggleFavorite: () => void
}

function ConversationItem({
  conversation,
  isActive,
  onSelect,
  onDelete,
  onToggleFavorite,
}: ConversationItemProps) {
  const [hovered, setHovered] = React.useState(false)

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onSelect}
      className={cn(
        'flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors',
        isActive
          ? 'bg-avynt-100 dark:bg-avynt-900/30 border border-avynt-600/30'
          : 'hover:bg-accent dark:hover:bg-gray-800/50'
      )}
    >
      <div className="flex-1 min-w-0 flex items-center gap-2">
        <MessageCircle size={14} className="text-muted-foreground dark:text-gray-400" />
        <span className="text-sm truncate text-foreground dark:text-white">{conversation.title}</span>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          size="smIcon"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation()
            onToggleFavorite()
          }}
          title="Favorito"
        >
          <Star size={14} className={conversation.is_favorite ? 'text-amber-500' : 'text-muted-foreground'} />
        </Button>
        <Button
          size="smIcon"
          variant="destructive"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(conversation.id)
          }}
          title="Excluir"
        >
          <Trash2 size={14} />
        </Button>
      </div>
    </div>
  )
}
