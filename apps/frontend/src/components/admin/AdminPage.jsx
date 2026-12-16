import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  ShieldCheck,
  Users,
  Activity,
  Download,
  Search,
  RefreshCw,
  Lock,
  Database,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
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
  Skeleton,
} from '@/components/ui'

export default function AdminPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [users, setUsers] = useState([])
  const [audit, setAudit] = useState([])
  const [health, setHealth] = useState(null)
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [auditSearch, setAuditSearch] = useState('')

  const loadAdminData = useCallback(async () => {
    try {
      const [h, ag, u, a] = await Promise.allSettled([
        api.health(),
        api.getAgents(),
        isAdmin ? api.getUsers() : Promise.resolve([]),
        isAdmin ? api.getAudit() : Promise.resolve([]),
      ])

      if (h.status === 'fulfilled') setHealth(h.value)
      if (ag.status === 'fulfilled') setAgents(Array.isArray(ag.value) ? ag.value : [])
      if (u.status === 'fulfilled') setUsers(Array.isArray(u.value) ? u.value : [])
      if (a.status === 'fulfilled') setAudit(Array.isArray(a.value) ? a.value : [])
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    loadAdminData()
  }, [loadAdminData])

  const filteredAudit = useMemo(() => {
    const q = auditSearch.trim().toLowerCase()
    if (!q) return audit
    return audit.filter(
      (log) =>
        log.action?.toLowerCase().includes(q) ||
        log.resource?.toLowerCase().includes(q) ||
        log.email?.toLowerCase().includes(q) ||
        log.details?.toLowerCase().includes(q)
    )
  }, [audit, auditSearch])

  const exportAuditJson = () => {
    const blob = new Blob([JSON.stringify(filteredAudit, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `avynt-audit-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Log de auditoria exportado')
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-72" />
          <Skeleton className="h-72 lg:col-span-2" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Governança & Administração
          </h1>
          <p className="text-sm text-muted-foreground">
            Controle de acesso, trilha de auditoria e saúde dos serviços da plataforma.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadAdminData}>
          <RefreshCw className="h-3.5 w-3.5" /> Atualizar Status
        </Button>
      </div>

      {/* Infrastructure & Security Posture */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" />
              Saúde do Ecossistema
            </CardTitle>
            <CardDescription>Telemetria ao vivo do Orchestrator API e agentes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <span className="font-medium">AVYNT Orchestrator API</span>
              <Badge variant={health?.status === 'ok' ? 'success' : 'warning'}>
                {health?.status === 'ok' ? `Online v${health.version || '1.0'}` : 'Indisponível'}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <span className="font-medium">PostgreSQL Database</span>
              <Badge variant={health?.database === 'ok' ? 'success' : 'warning'}>
                {health?.database === 'ok' ? 'Conectado' : health?.database || 'Standby'}
              </Badge>
            </div>
            {agents.map((ag) => (
              <div
                key={ag.id}
                className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2"
              >
                <span className="font-medium">{ag.name}</span>
                <Badge variant="success">Disponível</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Controles de Segurança
            </CardTitle>
            <CardDescription>Políticas ativas no gateway corporativo</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <span>Autenticação JWT (expiração 7 dias)</span>
              <Badge variant="success">Ativo</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <span>Isolamento Multi-usuário (RBAC)</span>
              <Badge variant="success">Ativo</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <span>Rate Limiting (Auth & API)</span>
              <Badge variant="success">Ativo</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <span>Helmet & Validação de MIME Upload</span>
              <Badge variant="success">Ativo</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {!isAdmin ? (
        <EmptyState
          icon={Lock}
          title="Acesso restrito a administradores"
          description="Listagem global de usuários e trilha completa de auditoria exigem perfil 'admin'. Suas tarefas, aprovações e arquivos permanecem isolados com segurança."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Users */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  Usuários ({users.length})
                </CardTitle>
                <CardDescription>Contas cadastradas no sistema</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[420px] overflow-y-auto">
              {users.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Nenhum usuário encontrado.
                </p>
              ) : (
                users.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/70 p-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                        {(u.name?.[0] || u.email?.[0] || 'U').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{u.name || u.email}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                    <Badge variant={u.role === 'admin' ? 'default' : 'secondary'}>
                      {u.role}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Audit Log */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  Trilha de Auditoria
                </CardTitle>
                <CardDescription>Últimos 100 eventos registrados</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Filtrar eventos..."
                    className="h-8 w-44 pl-8 text-xs"
                  />
                </div>
                <Button size="sm" variant="outline" onClick={exportAuditJson}>
                  <Download className="h-3.5 w-3.5" /> JSON
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="max-h-[420px] overflow-auto rounded-xl border border-border">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/90 backdrop-blur">
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="px-3 py-2 font-semibold">Ação</th>
                      <th className="px-3 py-2 font-semibold">Recurso</th>
                      <th className="px-3 py-2 font-semibold">Usuário</th>
                      <th className="px-3 py-2 font-semibold">Detalhes</th>
                      <th className="px-3 py-2 font-semibold">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredAudit.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                          Nenhum evento de auditoria encontrado.
                        </td>
                      </tr>
                    ) : (
                      filteredAudit.map((log) => (
                        <tr key={log.id} className="hover:bg-accent/40">
                          <td className="px-3 py-2 font-mono font-medium text-primary">
                            {log.action}
                          </td>
                          <td className="px-3 py-2">{log.resource || '—'}</td>
                          <td className="px-3 py-2">{log.email || 'Sistema'}</td>
                          <td className="px-3 py-2 max-w-[220px] truncate text-muted-foreground" title={log.details}>
                            {log.details || '—'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                            {new Date(log.created_at).toLocaleString('pt-BR')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
