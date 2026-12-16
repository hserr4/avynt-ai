import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bot,
  MessageSquareText,
  Play,
  Brain,
  Network,
  Terminal,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/services/api'
import { useChat } from '@/context/ChatContext'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Skeleton,
  Textarea,
} from '@/components/ui'

const AGENT_DETAILS = {
  hermes: {
    icon: Brain,
    role: 'Agente Persistente & Memória',
    color: 'text-violet-400 bg-violet-500/10 border-violet-500/25',
    capabilities: [
      'Continuidade de contexto e políticas internas',
      'Síntese de documentos executivos e atas',
      'Skills reutilizáveis por departamento',
    ],
  },
  ruflo: {
    icon: Network,
    role: 'Orquestrador Multiagente & Swarms',
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    capabilities: [
      'Decomposição paralela de tarefas complexas',
      'Coordenação entre múltiplos especialistas',
      'Planejamento operacional com governança',
    ],
  },
  openhands: {
    icon: Terminal,
    role: 'Motor de Execução Técnica',
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    capabilities: [
      'Scripts Python, SQL e análise de planilhas',
      'Prototipagem web e automações em sandbox',
      'Validação técnica e geração de artefatos',
    ],
  },
}

export default function AgentsPage() {
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [taskAgent, setTaskAgent] = useState(null)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDesc, setTaskDesc] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const navigate = useNavigate()
  const { createConversation } = useChat()

  useEffect(() => {
    api
      .getAgents()
      .then((data) => setAgents(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleOpenChatWithAgent = (agent) => {
    const mode = ['hermes', 'ruflo', 'openhands'].includes(agent.id) ? agent.id : 'direct'
    createConversation({
      title: `Sessão ${agent.name}`,
      agentMode: mode,
    })
    navigate('/chat')
  }

  const handleCreateAndExecute = async (e) => {
    e.preventDefault()
    if (!taskAgent || !taskTitle.trim()) return
    setSubmitting(true)
    try {
      const created = await api.createTask({
        title: taskTitle.trim(),
        description: taskDesc.trim(),
      })
      await api.executeTask(created.id, taskAgent.id)
      toast.success(`Tarefa delegada ao agente ${taskAgent.name}`)
      setTaskAgent(null)
      setTaskTitle('')
      setTaskDesc('')
      navigate('/tasks')
    } catch (err) {
      toast.error(err?.message || 'Erro ao delegar tarefa')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-3 gap-6">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Agentes Especializados</h1>
        <p className="text-sm text-muted-foreground">
          Motores conectados ao Orchestrator API para conversar em modo especialista ou executar tarefas em fila.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {agents.map((agent) => {
          const details = AGENT_DETAILS[agent.id] || {
            icon: Bot,
            role: agent.type,
            color: 'text-primary bg-primary/10 border-primary/25',
            capabilities: ['Execução assistida por IA'],
          }
          const Icon = details.icon

          return (
            <Card key={agent.id} className="flex flex-col justify-between hover:border-primary/40 transition-colors">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${details.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <Badge variant={agent.status === 'available' ? 'success' : 'warning'}>
                    {agent.status === 'available' ? 'Disponível' : agent.status}
                  </Badge>
                </div>
                <CardTitle className="pt-3 text-lg">{agent.name}</CardTitle>
                <CardDescription>{details.role}</CardDescription>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {agent.description}
                  </p>
                  <div className="space-y-1.5 border-t border-border/60 pt-3">
                    {details.capabilities.map((cap) => (
                      <div key={cap} className="flex items-start gap-2 text-xs text-foreground/90">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500 mt-0.5" />
                        <span>{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleOpenChatWithAgent(agent)}
                  >
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Chat
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => setTaskAgent(agent)}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Delegar Tarefa
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Modal
        open={!!taskAgent}
        onClose={() => setTaskAgent(null)}
        title={`Delegar Tarefa para ${taskAgent?.name || ''}`}
        description="A tarefa será criada no banco e enfileirada imediatamente para este agente."
      >
        <form onSubmit={handleCreateAndExecute} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Título da tarefa</label>
            <Input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Ex.: Gerar relatório consolidado de vendas"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Instruções detalhadas</label>
            <Textarea
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Descreva objetivos, formatos de saída e regras..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTaskAgent(null)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Enfileirando...' : `Executar com ${taskAgent?.name}`}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
