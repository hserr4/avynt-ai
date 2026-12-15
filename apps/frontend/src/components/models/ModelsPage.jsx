import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api } from '@/services/api'
import { Database, Zap, Clock } from 'lucide-react'

export default function ModelsPage() {
  const [models, setModels] = useState([])
  const [loading, setLoading] = useState(true)
  const [newModel, setNewModel] = useState('')

  useEffect(() => {
    api.getModels().then(data => {
      setModels(Array.isArray(data) ? data : [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const testModel = async (model) => {
    try {
      const response = await api.chatCompletions({
        model: model.model || model.name || 'auto',
        messages: [{ role: 'user', content: 'Olá, teste de conexão' }],
        stream: false
      })
      alert(`Modelo respondeu: ${response.choices?.[0]?.message?.content?.substring(0, 100) || 'Sem resposta'}`)
    } catch (err) {
      alert(`Erro: ${err.message}`)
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
          <h1 className="text-2xl font-bold">Modelos de IA</h1>
          <p className="text-muted-foreground">Gerencie provedores e modelos de IA</p>
        </div>
        <form onSubmit={(e) => {
          e.preventDefault()
          // Would add model provider here
          alert('Configuração de provedor em desenvolvimento')
        }} className="flex gap-2">
          <Input
            placeholder="Nome do provedor/modelo"
            value={newModel}
            onChange={(e) => setNewModel(e.target.value)}
            className="flex-1"
          />
          <Button type="submit">Adicionar</Button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {models.length > 0 ? (
          models.map((model) => (
            <Card key={model.model || model.name || Math.random()} className="dark:bg-gray-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium">{model.model || model.name || 'Modelo Desconhecido'}</CardTitle>
                <Badge variant="default">Disponível</Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-3">
                  Provedor: {model.provider || 'Não especificado'}<br />
                  Contexto: {model.context_window || 'N/A'} tokens
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => testModel(model)}
                    className="flex-1"
                  >
                    <Zap size={14} /> Testar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => {}}>
                    <Clock size={14} /> Histórico
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="dark:bg-gray-800 col-span-3">
            <CardContent className="flex flex-col items-center justify-center py-10">
              <Database className="w-16 h-16 mb-4 text-muted-foreground" />
              <h3 className="text-sm font-medium">Nenhum modelo configurado</h3>
              <p className="text-xs text-muted-foreground">Configure provedores de IA para começar.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
