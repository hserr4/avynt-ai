import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MessageSquarePlus,
  CheckSquare,
  Bot,
  Cpu,
  FolderOpen,
  ShieldAlert,
  ArrowUpRight,
  Sparkles,
  Check,
  X,
  RefreshCw,
  Activity,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useChat } from '@/context/ChatContext'
import { CORPORATE_PLAYBOOKS } from '@/data/playbooks'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from '@/components/ui'

const TASK_BADGE = {
  pending: { label: 'Pendente', variant: 'warning' },
  queued: { label: 'Na fila', variant: 'info' },
  running: { label: 'Em execução', variant: 'default' },
  waiting_approval: { label: 'Aguardando HITL', variant: 'warning' },
  completed: { label: 'Concluída', variant: 'success' },
  failed: { label: 'Falhou', variant: 'destructive' },
  cancelled: { label: 'Cancelada', variant: 'outline' },
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { createConversation, sendMessage } = useChat()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [health, setHealth] = useState(null)
  const [tasks, setTasks] = useState([])
  const [approvals, setApprovals] = useState([])
  const [modelsCount, setModelsCount] = useState(0)
  const [agents, setAgents] = useState([])
  const [filesCount, setFilesCount] = useState(0)

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const [h, t, a, m, ag, f] = await Promise.allSettled([
        api.health(),
        api.getTasks(),
        api.getApprovals(),
        api.getModels(),
        api.getAgents(),
        api.getFiles(),
      ])

      if (h.status === 'fulfilled') setHealth(h.value)
      if (t.status === 'fulfilled') setTasks(Array.isArray(t.value) ? t.value : [])
      if (a.status === 'fulfilled') setApprovals(Array.isArray(a.value) ? a.value : [])
      if (m.status === 'fulfilled') {
        const list = Array.isArray(m.value) ? m.value : m.value?.data || []
        setModelsCount(list.length)
      }
      if (ag.status === 'fulfilled') setAgents(Array.isArray(ag.value) ? ag.value : [])
      if (f.status === 'fulfilled') setFilesCount(Array.isArray(f.value) ? f.value.length : 0)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadData(false)
  }, [loadData])

  const handlePlaybook = (playbook) => {
    const conv = createConversation({
      title: playbook.title,
      agentMode: playbook.agentMode,
    })
    navigate('/chat')
    void sendMessage(playbook.prompt, [], {
      conversationOverride: conv,
      agentMode: playbook.agentMode,
    })
  }

  const handleDecideApproval = async (id, decision) => {
    try {
      await api.decideApproval(id, decision)
      toast.success(decision === 'approved' ? 'Aprovação concedida' : 'Solicitação rejeitada')
      loadData(true)
    } catch (err) {
      toast.error(err?.message || 'Erro ao decidir aprovação')
    }
  }

  const completedTasks = tasks.filter((t) => t.status === 'completed').length
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0
  const pendingApprovals = approvals.filter((a) => a.status === 'pending')
  const firstName = user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'Equipe'

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Executive Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-surface via-surface to-primary/10 p-6 sm:p-8 shadow-card-subtle">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={health?.status === 'ok' ? 'success' : 'warning'}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {health?.status === 'ok'
                  ? `Orchestrator Online • DB ${health?.database === 'ok' ? 'Conectado' : 'Standby'}`
                  : 'Conectando ao Orquestrador'}
              </Badge>
              <Badge variant="outline">{agents.length || 3} motores de agentes prontos</Badge>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Olá, {firstName}. Seu centro de comando AVYNT AI.
            </h2>
            <p className="text-sm text-muted-foreground">
              Inicie fluxos corporativos com agentes especializados, aprove ações críticas e acompanhe entregas em tempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(true)}
              disabled={refreshing}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            <Button variant="outline" onClick={() => navigate('/tasks')}>
              <CheckSquare className="h-4 w-4" />
              Gerenciar Tarefas
            </Button>
            <Button
              onClick={() => {
                createConversation({ title: 'Nova conversa' })
                navigate('/chat')
              }}
            >
              <MessageSquarePlus className="h-4 w-4" />
              Abrir Chat Studio
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-primary/40 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Tarefas Orquestradas
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CheckSquare className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold">{tasks.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              <span className="font-semibold text-emerald-500">{completionRate}%</span> concluídas ({completedTasks})
            </p>
          </CardContent>
        </Card>

        <Card className="hover:border-amber-500/40 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Aprovações Pendentes (HITL)
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold">{pendingApprovals.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {approvals.length} registros totais de governança
            </p>
          </CardContent>
        </Card>

        <Card className="hover:border-cyan-500/40 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Modelos FreeLLMAPI
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-500">
              <Cpu className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold">{modelsCount || 'Auto'}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Roteamento prioritário e catálogo unificado
            </p>
          </CardContent>
        </Card>

        <Card className="hover:border-violet-500/40 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Arquivos no Cofre
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-500">
              <FolderOpen className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold">{filesCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Anexos seguros PDF, XLSX, DOCX e mídia
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Playbooks + HITL Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Corporate Playbooks */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Playbooks Corporativos (1-Clique)
              </CardTitle>
              <CardDescription>
                Inicie entregas estruturadas direto no Chat Studio com o agente ideal pré-configurado.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/chat')}>
              Ir ao Studio <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CORPORATE_PLAYBOOKS.map((pb) => (
              <button
                key={pb.id}
                type="button"
                onClick={() => handlePlaybook(pb)}
                className="group flex flex-col justify-between rounded-xl border border-border bg-surface-elevated/40 p-4 text-left hover:border-primary/50 hover:bg-primary/5 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="secondary">{pb.category}</Badge>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-primary">
                      Modo {pb.agentMode}
                    </span>
                  </div>
                  <h4 className="font-display text-sm font-semibold group-hover:text-primary transition-colors">
                    {pb.title}
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    {pb.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                  <span>Entrega: {pb.deliverable}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Human-in-the-Loop Approvals Queue */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Fila de Aprovação (HITL)</CardTitle>
              <CardDescription>Decisões pendentes de governança</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/tasks')}>
              Ver tudo
            </Button>
          </CardHeader>
          <CardContent>
            {pendingApprovals.length === 0 ? (
              <EmptyState
                icon={ShieldAlert}
                title="Nenhuma pendência"
                description="Todas as ações críticas foram revisadas."
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {pendingApprovals.slice(0, 4).map((appr) => (
                  <div
                    key={appr.id}
                    className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{appr.action}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Tarefa #{appr.task_id} • {new Date(appr.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <Badge variant="warning">Pendente</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1 h-7"
                        onClick={() => handleDecideApproval(appr.id, 'approved')}
                      >
                        <Check className="h-3 w-3" /> Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-7"
                        onClick={() => handleDecideApproval(appr.id, 'rejected')}
                      >
                        <X className="h-3 w-3" /> Rejeitar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Tasks + Agents Ecosystem */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Tarefas Recentes</CardTitle>
              <CardDescription>Últimas automações criadas ou delegadas a agentes</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/tasks')}>
              Abrir Pipeline
            </Button>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="Nenhuma tarefa registrada"
                description="Crie uma tarefa para delegar execução a Hermes, RuFlo ou OpenHands."
                action={
                  <Button size="sm" onClick={() => navigate('/tasks')}>
                    Criar primeira tarefa
                  </Button>
                }
                className="py-8"
              />
            ) : (
              <div className="divide-y divide-border/70">
                {tasks.slice(0, 5).map((task) => {
                  const statusCfg = TASK_BADGE[task.status] || {
                    label: task.status,
                    variant: 'outline',
                  }
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{task.title}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {task.agent ? `Agente: ${task.agent}` : 'Sem agente atribuído'} •{' '}
                          {new Date(task.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-500" />
              Ecossistema de Motores
            </CardTitle>
            <CardDescription>Agentes e serviços conectados ao orquestrador</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(agents.length > 0
              ? agents
              : [
                  { id: 'hermes', name: 'Hermes', description: 'Memória persistente', status: 'available' },
                  { id: 'ruflo', name: 'RuFlo', description: 'Swarms multiagente', status: 'available' },
                  { id: 'openhands', name: 'OpenHands', description: 'Execução técnica', status: 'available' },
                ]
            ).map((ag) => (
              <div
                key={ag.id}
                onClick={() => navigate('/agents')}
                className="flex items-center justify-between rounded-xl border border-border/80 bg-surface-elevated/40 p-3 cursor-pointer hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{ag.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{ag.description}</p>
                  </div>
                </div>
                <Badge variant="success">Ativo</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
