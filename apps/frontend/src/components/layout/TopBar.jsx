import { useState } from 'react'
import { Bell, Search, User } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function TopBar() {
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()

  const isActive = (href) => location.pathname === href

  return (
    <header className="h-12 border-b border-border bg-background/50 dark:bg-gray-900/50 backdrop-blur flex items-center justify-between px-6 z-40">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold tracking-tight">
          {location.pathname === '/' ? 'Dashboard' :
           location.pathname === '/chat' ? 'Conversas' :
           location.pathname === '/agents' ? 'Agentes' :
           location.pathname === '/tasks' ? 'Tarefas' :
           location.pathname === '/models' ? 'Modelos' :
           location.pathname === '/files' ? 'Arquivos' :
           location.pathname === '/admin' ? 'Administração' : 'AVYNT AI'}
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <Search className="absolute left-2 top-2.5 size-4 text-muted-foreground" />
          <input
            type="search"
            placeholder="Buscar..."
            className="h-9 pl-9 pr-3 rounded-md border border-input bg-background text-sm outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <Bell className="cursor-pointer hover:text-avynt-600 dark:hover:text-avynt-400 size-5" />
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 p-1 rounded-full hover:bg-accent"
          >
            <div className="w-8 h-8 rounded-full bg-avynt-600 flex items-center justify-center text-white text-xs font-medium">
              {user?.name?.[0] || user?.email?.[0] || 'U'}
            </div>
            <span className="hidden md:block text-sm font-medium text-foreground dark:text-white">
              {user?.name || user?.email}
            </span>
          </button>
          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-popover border border-border rounded-md shadow-lg py-1 z-50">
              <div className="flex items-center gap-2 px-3 py-2 text-sm border-b border-border">
                <User className="size-4 text-muted-foreground" />
                <span className="font-medium">{user?.email}</span>
              </div>
              <button
                onClick={() => {
                  setUserMenuOpen(false)
                  localStorage.removeItem('avynt_token')
                  localStorage.removeItem('avynt_user')
                  window.location.href = '/login'
                }}
                className="flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
              >
                <span className="size-4">🚪</span>
                Sair
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
