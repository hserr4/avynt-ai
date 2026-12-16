import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Plus,
  Play,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Search,
  LayoutGrid,
  List,
  RefreshCw,
  Bot,
  Clock,
  Check,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/services/api'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Skeleton,
  Textarea,
} from '@/components/ui'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const STATUS_META = {
  pending: { label: 'Pendente', variant: 'warning' },
  queued: { label: 'Na fila', variant: 'info' },
  running: { label: 'Executando', variant: 'default' },
  waiting_approval: { label: 'Aguardando HITL', variant: 'warning' },
  completed: { label: 'Concluída', variant: 'success' },
  failed: { label: 'Falhou', variant: 'destructive' },
  cancelled: { label: 'Cancelada', variant: 'outline' },
}

const KANBAN_COLUMNS = [
  { key: 'pending', title: 'Pendentes', statuses: ['pending', 'waiting_approval'] },
  { key: 'active', title: 'Em Fila / Execução', statuses: ['queued', 'running'] },
  { key: 'done', title: 'Concluídas', statuses: ['completed'] },
  { key: 'closed', title: 'Falha / Canceladas', statuses: ['failed', 'cancelled'] },
]

export default function TasksPage() {
  const [tasks, setTasks] = useState([])
  const [approvals, setApprovals] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [viewMode, setViewMode] = useState('kanban')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Create Task Modal
  const [createOpen, setCreateOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newAgent, setNewAgent] = useState('hermes')
  const [autoExecute, setAutoExecute] = useState(false)
  const [creating, setCreating] = useState(false)

  // Request Approval Modal
  const [approvalModalTask, setApprovalModalTask] = useState(null)
  const [approvalAction, setApprovalAction] = useState('')

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const [tRes, aRes] = await Promise.allSettled([api.getTasks(), api.getApprovals()])
      if (tRes.status === 'fulfilled') setTasks(Array.isArray(tRes.value) ? tRes.value : [])
      if (aRes.status === 'fulfilled') setApprovals(Array.isArray(aRes.value) ? aRes.value : [])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadAll(false)
  }, [loadAll])

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks.filter((t) => {
      const matchSearch =
        !q ||
        t.title?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.agent?.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'all' || t.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [tasks, search, statusFilter])

  const handleCreateTask = async (e) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    setCreating(true)
    try {
      const created = await api.createTask({
        title: newTitle.trim(),
        description: newDesc.trim(),
      })
      if (autoExecute && created?.id) {
        await api.executeTask(created.id, newAgent)
        toast.success(`Tarefa criada e enfileirada no agente ${newAgent}`)
      } else {
        toast.success('Tarefa criada com sucesso')
      }
      setNewTitle('')
      setNewDesc('')
      setCreateOpen(false)
      loadAll(true)
    } catch (err) {
      toast.error(err?.message || 'Erro ao criar tarefa')
    } finally {
      setCreating(false)
    }
  }

  const handleExecuteTask = async (id, agent = 'openhands') => {
    try {
      await api.executeTask(id, agent)
      toast.success(`Tarefa #${id} enfileirada para ${agent}`)
      loadAll(true)
    } catch (err) {
      toast.error(err?.message || 'Erro ao executar tarefa')
    }
  }

  const handleStatusChange = async (id, status) => {
    try {
      await api.updateTaskStatus(id, status)
      toast.success(`Status atualizado para ${STATUS_META[status]?.label || status}`)
      loadAll(true)
    } catch (err) {
      toast.error(err?.message || 'Erro ao atualizar status')
    }
  }

  const handleRequestApproval = async (e) => {
    e.preventDefault()
    if (!approvalModalTask || !approvalAction.trim()) return
    try {
      await api.createApproval({
        taskId: approvalModalTask.id,
        action: approvalAction.trim(),
      })
      await api.updateTaskStatus(approvalModalTask.id, 'waiting_approval').catch(() => {})
      toast.success('Solicitação de aprovação enviada à fila HITL')
      setApprovalModalTask(null)
      setApprovalAction('')
      loadAll(true)
    } catch (err) {
      toast.error(err?.message || 'Erro ao solicitar aprovação')
    }
  }

  const handleDecideApproval = async (id, decision) => {
    try {
      await api.decideApproval(id, decision)
      toast.success(decision === 'approved' ? 'Aprovação concedida' : 'Aprovação rejeitada')
      loadAll(true)
    } catch (err) {
      toast.error(err?.message || 'Erro ao registrar decisão')
    }
  }

  const pendingApprovalsCount = approvals.filter((a) => a.status === 'pending').length

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <Skeleton className="h-14 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Tarefas & Governança HITL
          </h1>
          <p className="text-sm text-muted-foreground">
            Orquestre execuções entre Hermes, RuFlo e OpenHands com aprovações humanas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => loadAll(true)} disabled={refreshing}>
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Nova Tarefa
          </Button>
        </div>
      </div>

      <Tabs defaultValue="pipeline">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <TabsList>
            <TabsTrigger value="pipeline">Pipeline ({tasks.length})</TabsTrigger>
            <TabsTrigger value="approvals">
              Aprovações HITL
              {pendingApprovalsCount > 0 && (
                <Badge variant="warning" className="ml-1 px-1.5 py-0 text-[10px]">
                  {pendingApprovalsCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar tarefas..."
                className="h-9 w-52 pl-8 text-xs"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-surface px-2.5 text-xs outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">Todos os status</option>
              {Object.entries(STATUS_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>

            <div className="flex rounded-lg border border-border bg-surface p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`rounded-md p-1.5 ${
                  viewMode === 'kanban' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                }`}
                title="Visão Kanban"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded-md p-1.5 ${
                  viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                }`}
                title="Visão Lista"
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <TabsContent value="pipeline">
          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="Nenhuma tarefa encontrada"
              description="Crie sua primeira tarefa ou ajuste os filtros de busca."
              action={
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" /> Criar Tarefa
                </Button>
              }
            />
          ) : viewMode === 'kanban' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {KANBAN_COLUMNS.map((col) => {
                const colTasks = filteredTasks.filter((t) => col.statuses.includes(t.status))
                return (
                  <div
                    key={col.key}
                    className="flex flex-col rounded-2xl border border-border bg-surface/50 p-3 min-h-[320px]"
                  >
                    <div className="mb-3 flex items-center justify-between px-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {col.title}
                      </span>
                      <Badge variant="secondary">{colTasks.length}</Badge>
                    </div>
                    <div className="space-y-3">
                      {colTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onExecute={handleExecuteTask}
                          onStatusChange={handleStatusChange}
                          onRequestApproval={() => {
                            setApprovalModalTask(task)
                            setApprovalAction(`Aprovar execução da tarefa: ${task.title}`)
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onExecute={handleExecuteTask}
                  onStatusChange={handleStatusChange}
                  onRequestApproval={() => {
                    setApprovalModalTask(task)
                    setApprovalAction(`Aprovar execução da tarefa: ${task.title}`)
                  }}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="approvals">
          {approvals.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="Nenhuma aprovação registrada"
              description="Solicite revisão humana em qualquer tarefa sensível antes da execução."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {approvals.map((appr) => (
                <Card key={appr.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                    <div>
                      <CardTitle className="text-sm">{appr.action}</CardTitle>
                      <CardDescription>
                        Tarefa #{appr.task_id} • Criada em{' '}
                        {new Date(appr.created_at).toLocaleString('pt-BR')}
                      </CardDescription>
                    </div>
                    <Badge
                      variant={
                        appr.status === 'approved'
                          ? 'success'
                          : appr.status === 'rejected'
                            ? 'destructive'
                            : 'warning'
                      }
                    >
                      {appr.status === 'approved'
                        ? 'Aprovada'
                        : appr.status === 'rejected'
                          ? 'Rejeitada'
                          : 'Pendente'}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    {appr.status === 'pending' ? (
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleDecideApproval(appr.id, 'approved')}
                        >
                          <Check className="h-3.5 w-3.5" /> Aprovar Ação
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleDecideApproval(appr.id, 'rejected')}
                        >
                          <X className="h-3.5 w-3.5" /> Rejeitar
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Decidida em{' '}
                        {appr.decided_at
                          ? new Date(appr.decided_at).toLocaleString('pt-BR')
                          : '—'}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Task Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nova Tarefa Corporativa"
        description="Crie uma tarefa estruturada e opcionalmente enfileire para um agente."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Título da tarefa</label>
            <Input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ex.: Auditar planilha de custos Q4"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Descrição e critérios de aceite</label>
            <Textarea
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Detalhe os dados de entrada, formato esperado e restrições..."
            />
          </div>

          <div className="rounded-xl border border-border bg-surface-elevated/50 p-3 space-y-3">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={autoExecute}
                onChange={(e) => setAutoExecute(e.target.checked)}
                className="rounded border-border accent-primary"
              />
              Enfileirar imediatamente para execução por agente
            </label>

            {autoExecute && (
              <div className="space-y-1.5">
                <label className="text-[11px] text-muted-foreground">Agente responsável</label>
                <select
                  value={newAgent}
                  onChange={(e) => setNewAgent(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="hermes">Hermes — Memória persistente & relatórios</option>
                  <option value="ruflo">RuFlo — Orquestração multiagente</option>
                  <option value="openhands">OpenHands — Execução técnica & scripts</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Salvando...' : 'Criar Tarefa'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Request Approval Modal */}
      <Modal
        open={!!approvalModalTask}
        onClose={() => setApprovalModalTask(null)}
        title="Solicitar Aprovação Humana (HITL)"
        description={`Tarefa #${approvalModalTask?.id}: ${approvalModalTask?.title}`}
      >
        <form onSubmit={handleRequestApproval} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Ação que requer aprovação</label>
            <Input
              required
              value={approvalAction}
              onChange={(e) => setApprovalAction(e.target.value)}
              placeholder="Ex.: Autorizar envio de relatório externo / deploy"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setApprovalModalTask(null)}>
              Cancelar
            </Button>
            <Button type="submit">Solicitar Aprovação</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function TaskCard({ task, onExecute, onStatusChange, onRequestApproval }) {
  const [selectedAgent, setSelectedAgent] = useState(task.agent || 'openhands')
  const meta = STATUS_META[task.status] || { label: task.status, variant: 'outline' }

  return (
    <Card className="hover:border-primary/40 transition-colors">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm font-semibold leading-snug">{task.title}</CardTitle>
          <Badge variant={meta.variant}>{meta.label}</Badge>
        </div>
        <p className="text-[11px] text-muted-foreground">
          #{task.id} • {new Date(task.created_at).toLocaleDateString('pt-BR')}
        </p>
      </CardHeader>

      <CardContent className="p-4 pt-1 space-y-3">
        <p className="text-xs text-muted-foreground line-clamp-3">
          {task.description || 'Sem descrição detalhada.'}
        </p>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/60 pt-2">
          <span className="inline-flex items-center gap-1">
            <Bot className="h-3 w-3 text-primary" />
            {task.agent || 'Não atribuído'}
          </span>

          {task.status !== 'completed' && task.status !== 'running' && (
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] outline-none"
              aria-label="Selecionar agente"
            >
              <option value="hermes">hermes</option>
              <option value="ruflo">ruflo</option>
              <option value="openhands">openhands</option>
            </select>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {task.status !== 'completed' && task.status !== 'running' && (
            <Button
              size="sm"
              className="flex-1 h-8 text-xs"
              onClick={() => onExecute(task.id, selectedAgent)}
            >
              <Play className="h-3 w-3" /> Executar
            </Button>
          )}

          {task.status !== 'completed' ? (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={() => onStatusChange(task.id, 'completed')}
              title="Marcar como concluída"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="flex-1 h-8 text-xs"
              onClick={() => onStatusChange(task.id, 'pending')}
            >
              Reabrir
            </Button>
          )}

          {task.status !== 'waiting_approval' && task.status !== 'completed' && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={onRequestApproval}
              title="Solicitar aprovação HITL"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
            </Button>
          )}

          {task.status !== 'cancelled' && task.status !== 'completed' && (
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-muted-foreground hover:text-destructive"
              onClick={() => onStatusChange(task.id, 'cancelled')}
              title="Cancelar tarefa"
            >
              <XCircle className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
