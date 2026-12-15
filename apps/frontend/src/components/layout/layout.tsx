import * as React from 'react'
import { Sidebar } from '../chat/sidebar'
import { TopBar } from '../layout/top-bar'
import { useChat } from '../context/ChatContext'
import { useAuth } from '../context/AuthContext'

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    conversations,
    currentConversation,
    onNewConversation: _onNew,
    onDeleteConversation: _onDelete,
    onToggleFavorite: _onToggle,
    isLoading,
  } = useChat()
  const { logout } = useAuth()

  const [isCollapsed, setIsCollapsed] = React.useState(false)

  return (
    <div className="flex h-screen bg-background dark:bg-gray-900">
      <Sidebar
        conversations={conversations || []}
        currentConversationId={currentConversation?.id || null}
        onSelectConversation={(id) => {
          // Will be handled by ChatPage
        }}
        onNewConversation={() => {
          // Will be handled by ChatPage
        }}
        onDeleteConversation={() => {}}
        onToggleFavorite={() => {}}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        onSettings={() => {}}
        onLogout={() => logout()}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
