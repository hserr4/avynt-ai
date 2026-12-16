import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  ArrowRight,
  Eye,
  EyeOff,
  Bot,
  ShieldCheck,
  Cpu,
  Layers,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../context/AuthContext'
import { Button, Input } from '../ui'

const HIGHLIGHTS = [
  {
    icon: Bot,
    title: 'Orquestração Multiagente',
    desc: 'Hermes, RuFlo e OpenHands coordenados para executar relatórios, scripts e fluxos completos.',
  },
  {
    icon: Cpu,
    title: 'Gateway Unificado de Modelos',
    desc: 'Roteamento inteligente via FreeLLMAPI com seleção automática ou escolha granular de modelos.',
  },
  {
    icon: ShieldCheck,
    title: 'Governança & Aprovação Humana',
    desc: 'Auditoria corporativa completa e fila de aprovação (HITL) antes de ações críticas.',
  },
  {
    icon: Layers,
    title: 'Studio de Artefatos ao Vivo',
    desc: 'Visualize tabelas CSV, dashboards HTML, código e documentos gerados lado a lado.',
  },
]

export default function LoginPage() {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { login, register, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (mode === 'register' && password.length < 8) {
      setError('A senha deve ter no mínimo 8 caracteres.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(email.trim(), password)
        toast.success('Sessão iniciada com sucesso')
      } else {
        await register(email.trim(), name.trim(), password)
        toast.success('Conta corporativa criada com sucesso')
      }
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err?.message || 'Não foi possível autenticar')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-background text-foreground grid lg:grid-cols-12">
      {/* Left Value Proposition Panel */}
      <div className="relative hidden lg:flex lg:col-span-7 flex-col justify-between overflow-hidden border-r border-border bg-[#070b14] p-12 text-slate-100">
        {/* Subtle radial glow */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-avynt-600/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-indigo-600/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-avynt-500 to-indigo-600 shadow-glow">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-display text-lg font-extrabold tracking-tight">
              AVYNT <span className="text-sky-400">AI</span>
            </span>
            <p className="text-[11px] uppercase tracking-widest text-slate-400">
              Enterprise Multiagent Workspace
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Plataforma corporativa unificada de IA
            </div>
            <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-white">
              Transforme demandas de negócio em entregas executadas por agentes.
            </h1>
            <p className="text-base leading-relaxed text-slate-400">
              Centralize conversas com múltiplos modelos, delegue automações técnicas para agentes especializados e mantenha controle total com aprovações humanas e auditoria.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-sm"
                >
                  <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-slate-800/80 pt-6 text-xs text-slate-500">
          <span>Orchestrator API • FreeLLMAPI • Hermes • RuFlo • OpenHands</span>
          <span>PostgreSQL + JWT Security</span>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-avynt-500 to-indigo-600 shadow-glow">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="font-display text-lg font-extrabold">
              AVYNT <span className="text-primary">AI</span>
            </span>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {mode === 'login' ? 'Acesse seu workspace' : 'Criar conta corporativa'}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === 'login'
                ? 'Entre com suas credenciais corporativas para continuar.'
                : 'Cadastre-se para acessar o ambiente multiagente AVYNT AI.'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-xl border border-border bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-surface text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'register'
                  ? 'bg-surface text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Criar Conta
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Nome completo</label>
                <Input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Mariana Silva"
                  autoComplete="name"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">E-mail corporativo</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@empresa.com"
                autoComplete="email"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">Senha</label>
                {mode === 'register' && (
                  <span className="text-[11px] text-muted-foreground">Mínimo 8 caracteres</span>
                )}
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full h-11">
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>{mode === 'login' ? 'Autenticando...' : 'Criando conta...'}</span>
                </>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Entrar no Workspace' : 'Criar Conta e Entrar'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            Sessão protegida via JWT e trilha de auditoria corporativa.
          </p>
        </div>
      </div>
    </div>
  )
}
