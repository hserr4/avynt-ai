import * as React from 'react'
import { Bell, Search, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function TopBar() {
  const { user } = useAuth()

  return (
    <header className="h-12 border-b border-border bg-background/50 dark:bg-gray-900/50 backdrop-blur flex items-center justify-between px-6 z-40">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold tracking-tight">AVYNT AI</h1>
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
          <div className="flex items-center gap-2 p-1 rounded-full hover:bg-accent">
            <div className="w-8 h-8 rounded-full bg-avynt-600 flex items-center justify-center text-white text-xs font-bold">
              {user?.name?.[0] || user?.email?.[0] || 'U'}
            </div>
            <span className="hidden md:block text-sm font-medium text-foreground dark:text-white">
              {user?.name || user?.email}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
