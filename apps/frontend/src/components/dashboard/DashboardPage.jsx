import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api } from '@/services/api'
import { LayoutDashboard, MessageCircle, Bot, ListTodo, Database, Shield, Activity, Users } from 'lucide-react'
import { cn } from '@/utils/cn'

// Simple stat card
function StatCard({ title, value, icon: Icon, trend, trendLabel }) {
  return (
    <Card className="dark:bg-gray-800">
      <CardHeader className="flex flex-row items-center justify-between py-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={cn('h-4 w-4 text-muted-foreground', trend?.includes('up') && 'text-emerald-500', trend?.includes('down') && 'text-destructive')} />
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold">{value}</span>
          {trend && (
            <span className={cn('text-xs font-medium', trend?.includes('up') ? 'text-emerald-500' : 'text-destructive')}>
              {trend} {trendLabel}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTasks: 0,
    completedTasks: 0,
    activeAgents: 3,
    modelsAvailable: 0,
    systemStatus: 'operational'
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [health, tasks, models, agents] = await Promise.allSettled([
          api.health(),
          api.getTasks(),
          api.getModels(),
          api.getAgents(),
        ])

        if (health.status === 'fulfilled') {
          setStats(prev => ({ ...prev, systemStatus: health.value.status === 'ok' ? 'operational' : 'degraded' }))
        }
        if (tasks.status === 'fulfilled') {
          const taskList = tasks.value
          setStats(prev => ({
            ...prev,
            totalTasks: taskList.length,
            completedTasks: taskList.filter(t => t.status === 'completed').length,
          }))
        }
        if (models.status === 'fulfilled') {
          const modelsData = models.value
          setStats(prev => ({
            ...prev,
            modelsAvailable: Array.isArray(modelsData) ? modelsData.length : 0,
          }))
        }
        if (agents.status === 'fulfilled') {
          setStats(prev => ({
            ...prev,
            activeAgents: Array.isArray(agents.value) ? agents.value.length : 0,
          }))
        }
      } catch (err) {
        console.error('Erro ao carregar estatísticas:', err)
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-avynt-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Visão geral da plataforma AVYNT AI</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={stats.systemStatus === 'operational' ? 'default' : 'destructive'}>
            {stats.systemStatus === 'operational' ? 'Sistema Operacional' : 'Sistema Degradado'}
          </Badge>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Usuários Totais" value={stats.totalUsers} icon={Users} trend="+12%" trendLabel="este mês" />
        <StatCard title="Tarefas" value={stats.totalTasks} icon={ListTodo} trend="+5%" trendLabel="pendentes" />
        <StatCard title="Concluídas" value={stats.completedTasks} icon={ListTodo} trend="+8%" trendLabel="esta semana" />
        <StatCard title="Agentes Ativos" value={stats.activeAgents} icon={Bot} trend="0%" trendLabel="alteração" />
        <StatCard title="Modelos" value={stats.modelsAvailable} icon={Database} trend="+2%" trendLabel="disponíveis" />
        <StatCard title="Status" value={stats.systemStatus === 'operational' ? 'Online' : 'Offline'} icon={Activity} trend="uptime: 99.9%" trendLabel="" />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Nova Conversa</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">Inicie uma conversa com a IA.</p>
            <button className="w-full py-2 px-4 bg-avynt-600 hover:bg-avynt-700 text-white rounded-md text-sm font-medium transition-colors">
              Ir para o Chat
            </button>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Criar Tarefa</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">Crie uma nova tarefa para execução.</p>
            <button className="w-full py-2 px-4 bg-avynt-600 hover:bg-avynt-700 text-white rounded-md text-sm font-medium transition-colors">
              Nova Tarefa
            </button>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Gerenciar Agentes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">Configure e monitore agentes.</p>
            <button className="w-full py-2 px-4 bg-avynt-600 hover:bg-avynt-700 text-white rounded-md text-sm font-medium transition-colors">
              Ver Agentes
            </button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="dark:bg-gray-800">
        <CardHeader>
          <CardTitle>Atividade Recente</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-avynt-500"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Sistema AVYNT AI inicializado</p>
                <p className="text-xs text-muted-foreground">Agora</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Orchestrator API online</p>
                <p className="text-xs text-muted-foreground">Há 2 minutos</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">FreeLLMAPI conectado</p>
                <p className="text-xs text-muted-foreground">Há 5 minutos</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
