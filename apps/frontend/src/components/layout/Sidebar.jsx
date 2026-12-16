import { useState } from 'react'
import {
  LayoutDashboard,
  MessageSquareText,
  Bot,
  CheckSquare,
  Cpu,
  FolderOpen,
  ShieldCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Sparkles,
  X,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../utils/cn'

const navItems = [
  { name: 'Command Center', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Chat Studio', href: '/chat', icon: MessageSquareText },
  { name: 'Tarefas & HITL', href: '/tasks', icon: CheckSquare },
  { name: 'Agentes', href: '/agents', icon: Bot },
  { name: 'Modelos IA', href: '/models', icon: Cpu },
  { name: 'Cofre de Arquivos', href: '/files', icon: FolderOpen },
]

export function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const isActive = (href) =>
    location.pathname === href || (href === '/dashboard' && location.pathname === '/')

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-surface border-r border-border select-none">
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-border px-3.5">
        {(!collapsed || isMobile) ? (
          <Link
            to="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 group"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-avynt-500 to-indigo-600 shadow-glow">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-extrabold tracking-tight text-foreground">
                AVYNT <span className="text-primary">AI</span>
              </span>
              <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                Enterprise Suite
              </span>
            </div>
          </Link>
        ) : (
          <Link
            to="/dashboard"
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-avynt-500 to-indigo-600 shadow-glow"
            title="AVYNT AI"
          >
            <Sparkles className="h-4 w-4 text-white" />
          </Link>
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Fechar menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={cn(
              'rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors',
              collapsed && 'hidden'
            )}
            title="Recolher barra lateral"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !isMobile && (
        <div className="flex justify-center border-b border-border py-2">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            title="Expandir barra lateral"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
        {(!collapsed || isMobile) && (
          <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Workspace
          </p>
        )}
        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={onCloseMobile}
              title={collapsed && !isMobile ? item.name : undefined}
              className={cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                active
                  ? 'bg-primary/12 text-primary shadow-sm'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                collapsed && !isMobile && 'justify-center px-2'
              )}
            >
              {active && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary" />
              )}
              <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} />
              {(!collapsed || isMobile) && <span className="truncate">{item.name}</span>}
            </Link>
          )
        })}

        <div className="my-3 border-t border-border/70" />

        {(!collapsed || isMobile) && (
          <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Governança
          </p>
        )}
        <Link
          to="/admin"
          onClick={onCloseMobile}
          title={collapsed && !isMobile ? 'Administração & Auditoria' : undefined}
          className={cn(
            'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
            isActive('/admin')
              ? 'bg-primary/12 text-primary shadow-sm'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            collapsed && !isMobile && 'justify-center px-2'
          )}
        >
          {isActive('/admin') && (
            <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary" />
          )}
          <ShieldCheck className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">Admin & Auditoria</span>}
        </Link>
      </nav>

      {/* Footer: Theme + User */}
      <div className="border-t border-border p-2.5 space-y-2">
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors',
            collapsed && !isMobile && 'justify-center px-2'
          )}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 shrink-0 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 shrink-0 text-indigo-500" />
          )}
          {(!collapsed || isMobile) && (
            <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>
          )}
        </button>

        {(!collapsed || isMobile) ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-surface-elevated/60 p-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 font-display text-xs font-bold text-primary">
                {(user?.name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user?.name || user?.email?.split('@')[0] || 'Usuário'}
                </p>
                <p className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                  {user?.role === 'admin' ? 'Administrador' : 'Corporativo'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors"
              title="Encerrar sessão"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            title="Encerrar sessão"
            className="flex w-full items-center justify-center rounded-xl p-2 text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop rail */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-all duration-200 h-full',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw]">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
