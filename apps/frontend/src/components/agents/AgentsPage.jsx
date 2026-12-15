import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api } from '@/services/api'
import { Bot, Play, Terminal, FileCode, CheckCircle, AlertTriangle } from 'lucide-react'

export default function AgentsPage() {
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getAgents().then(data => {
      setAgents(Array.isArray(data) ? data : [])
      setLoading(false)
    }).catch(() => setLoading(false))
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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Agentes</h1>
          <p className="text-muted-foreground">Gerencie e monitore agentes de IA</p>
        </div>
        <Button onClick={() => {}}>
          Novo Agente
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {agents.map((agent) => (
          <Card key={agent.id} className="dark:bg-gray-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium">{agent.name}</CardTitle>
              <Badge variant="default">Ativo</Badge>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-3">{agent.description || 'Sem descrição'}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">{agent.type}</span>
                <div className="flex gap-2">
                  <Button size="icon" variant="outline" onClick={() => {}}>
                    <Terminal size={16} />
                  </Button>
                  <Button size="icon" variant="outline" onClick={() => {}}>
                    <FileCode size={16} />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
