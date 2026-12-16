import { useState } from 'react'
import { Menu, X, Sun, Moon, LayoutDashboard, MessageCircle, Bot, ListTodo, FileText, Database, Shield, LogOut, Settings } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../utils/cn'

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Chat', href: '/chat', icon: MessageCircle },
  { name: 'Agentes', href: '/agents', icon: Bot },
  { name: 'Tarefas', href: '/tasks', icon: ListTodo },
  { name: 'Modelos', href: '/models', icon: Database },
  { name: 'Arquivos', href: '/files', icon: FileText },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const isActive = (href) => location.pathname === href

  return (
    <aside className={cn(
      'fixed left-0 top-0 bottom-0 z-50 flex flex-col border-r border-border bg-background dark:bg-gray-900 transition-all duration-300',
      collapsed ? 'w-16' : 'w-64'
    )}>
      <div className="flex items-center justify-between h-12 px-4">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-avynt-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">A</span>
            </div>
            <span className="font-bold text-avynt-600 dark:text-avynt-400 text-sm tracking-tight">AVYNT AI</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-md hover:bg-accent text-foreground"
        >
          <Menu className={cn(collapsed ? '' : 'hidden', collapsed && 'block')} size={20} />
        </button>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive(item.href)
                  ? 'bg-avynt-100 text-avynt-600 dark:bg-avynt-900/30 dark:text-avynt-300'
                  : 'text-foreground dark:text-muted-foreground hover:bg-accent dark:hover:bg-gray-800'
              )}
            >
              <Icon size={18} />
              {!collapsed && item.name}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent cursor-pointer" onClick={() => navigate('/admin')}>
          <Shield size={18} />
          {!collapsed && <span className="text-sm font-medium">Administração</span>}
        </div>
        <div className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent cursor-pointer" onClick={logout}>
          <LogOut size={18} />
          {!collapsed && <span className="text-sm font-medium">Sair</span>}
        </div>
      </div>

      <div className="p-3">
        <button
          onClick={() => {
            document.documentElement.classList.toggle('dark')
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-md hover:bg-accent text-sm"
        >
          <span className="flex items-center gap-2">
            <Sun className={cn(collapsed && 'hidden', !collapsed && 'block')} size={16} />
            <Moon className={cn(collapsed && 'block', !collapsed && 'hidden')} size={16} />
            {!collapsed && <span>Tema</span>}
          </span>
        </button>
      </div>
    </aside>
  )
}
