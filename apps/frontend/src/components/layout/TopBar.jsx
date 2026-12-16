import { useEffect, useState } from 'react'
import {
  Menu,
  Search,
  Sparkles,
  LogOut,
  Shield,
  MessageSquarePlus,
  Activity,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useChat } from '../../context/ChatContext'
import { api } from '../../services/api'
import { Badge, Button } from '../ui'

const ROUTE_META = {
  '/': { title: 'Command Center', subtitle: 'Visão executiva da plataforma' },
  '/dashboard': { title: 'Command Center', subtitle: 'KPIs, saúde dos motores e atalhos' },
  '/chat': { title: 'Chat Studio', subtitle: 'Workspace multiagente com preview de artefatos' },
  '/tasks': { title: 'Tarefas & Aprovações', subtitle: 'Execução orquestrada e governança HITL' },
  '/agents': { title: 'Agentes Especializados', subtitle: 'Hermes, RuFlo e OpenHands' },
  '/models': { title: 'Hub de Modelos', subtitle: 'Gateway unificado FreeLLMAPI' },
  '/files': { title: 'Cofre de Arquivos', subtitle: 'Documentos, planilhas e artefatos' },
  '/admin': { title: 'Governança & Auditoria', subtitle: 'Usuários, logs e status da infra' },
}

export function TopBar({ onOpenMobileMenu, onOpenCommandPalette }) {
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [apiOnline, setApiOnline] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { createConversation } = useChat()

  const meta = ROUTE_META[location.pathname] || {
    title: 'AVYNT AI',
    subtitle: 'Enterprise AI Workspace',
  }

  useEffect(() => {
    let mounted = true
    api
      .health()
      .then((res) => {
        if (mounted) setApiOnline(res?.status === 'ok')
      })
      .catch(() => {
        if (mounted) setApiOnline(false)
      })
    return () => {
      mounted = false
    }
  }, [location.pathname])

  const handleQuickChat = () => {
    createConversation({ title: 'Nova conversa' })
    navigate('/chat')
  }

  const handleLogout = async () => {
    setUserMenuOpen(false)
    await logout()
    navigate('/login')
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface/80 px-4 lg:px-6 backdrop-blur-md z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-foreground truncate">
              {meta.title}
            </h1>
            {apiOnline !== null && (
              <Badge variant={apiOnline ? 'success' : 'warning'} className="hidden sm:inline-flex">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {apiOnline ? 'Orquestrador Online' : 'Verificando API'}
              </Badge>
            )}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground truncate">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="hidden md:flex items-center gap-2.5 rounded-xl border border-border bg-background/70 px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Ações rápidas e playbooks...</span>
          <kbd className="ml-2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
            Ctrl K
          </kbd>
        </button>

        <Button
          variant="subtle"
          size="sm"
          onClick={handleQuickChat}
          className="hidden sm:inline-flex"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          <span>Novo Chat</span>
        </Button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setUserMenuOpen((o) => !o)}
            className="flex items-center gap-2 rounded-xl border border-transparent px-2 py-1 hover:border-border hover:bg-accent/60 transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-avynt-500 to-indigo-600 font-display text-xs font-bold text-white">
              {(user?.name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
            </div>
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-semibold text-foreground leading-tight">
                {user?.name || user?.email?.split('@')[0]}
              </span>
              <span className="text-[10px] text-muted-foreground leading-tight">
                {user?.role === 'admin' ? 'Admin' : 'Membro'}
              </span>
            </div>
          </button>

          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setUserMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl z-50">
                <div className="border-b border-border px-3 py-2 mb-1">
                  <p className="text-xs font-semibold truncate">{user?.name || 'Usuário'}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false)
                    navigate('/tasks')
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs hover:bg-accent transition-colors"
                >
                  <Activity className="h-3.5 w-3.5 text-primary" />
                  Minhas Tarefas & Aprovações
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false)
                    navigate('/admin')
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs hover:bg-accent transition-colors"
                >
                  <Shield className="h-3.5 w-3.5 text-indigo-400" />
                  Governança & Auditoria
                </button>
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair da conta
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
