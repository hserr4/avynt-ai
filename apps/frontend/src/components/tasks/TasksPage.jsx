import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api } from '@/services/api'
import { ListTodo, Clock, CheckCircle, Play } from 'lucide-react'

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  queued: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  running: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  waiting_approval: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400',
}

export default function TasksPage() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')

  useEffect(() => {
    loadTasks()
  }, [])

  const loadTasks = async () => {
    try {
      const data = await api.getTasks()
      setTasks(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Erro ao carregar tarefas:', err)
    } finally {
      setLoading(false)
    }
  }

  const createTask = async (e) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    try {
      await api.createTask({ title: newTitle, description: newDesc })
      setNewTitle('')
      setNewDesc('')
      loadTasks()
    } catch (err) {
      alert(err.message)
    }
  }

  const runTask = async (id) => {
    try {
      await api.executeTask(id, 'openhands')
      loadTasks()
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-avynt-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Tarefas</h1>
          <p className="text-muted-foreground">Crie e gerencie tarefas de automação</p>
        </div>
        <form onSubmit={createTask} className="flex gap-2">
          <Input
            placeholder="Título da tarefa"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="flex-1"
          />
          <Input
            placeholder="Descrição (opcional)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="flex-1"
          />
          <Button type="submit">Criar</Button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {tasks.map((task) => (
          <Card key={task.id} className="dark:bg-gray-800">
            <CardHeader className="flex flex-row items-center justify-between py-2">
              <CardTitle className="text-sm font-medium">{task.title}</CardTitle>
              <Badge
                variant="default"
                className={cn('text-xs', statusColors[task.status] || 'bg-gray-100 text-gray-800')}
              >
                {task.status}
              </Badge>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-3">{task.description || 'Sem descrição'}</p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Criado: {new Date(task.created_at).toLocaleDateString('pt-BR')}</span>
                <span>Agente: {task.agent || 'Não definido'}</span>
              </div>
              <div className="flex gap-2 mt-3">
                {task.status !== 'completed' && task.status !== 'running' && (
                  <Button
                    size="sm"
                    onClick={() => runTask(task.id)}
                    className="flex-1"
                  >
                    <Play size={14} /> Executar
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const newStatus = task.status === 'completed' ? 'pending' : 'completed'
                    api.updateTaskStatus(task.id, newStatus).then(loadTasks)
                  }}
                >
                  {task.status === 'completed' ? 'Reabrir' : 'Concluir'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
