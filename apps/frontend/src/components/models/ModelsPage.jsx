import { useState, useMemo } from 'react'
import {
  Cpu,
  Zap,
  Search,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Clock,
  Play,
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
  EmptyState,
  Input,
  Modal,
  Skeleton,
  Textarea,
} from '@/components/ui'

export default function ModelsPage() {
  const { models, modelsLoading, selectedModel, selectModel, loadModels } = useChat()

  const [search, setSearch] = useState('')
  const [providerFilter, setProviderFilter] = useState('all')
  const [visibleLimit, setVisibleLimit] = useState(24)

  // Live Playground modal
  const [testTarget, setTestTarget] = useState(null)
  const [testPrompt, setTestPrompt] = useState('Resuma em 3 tópicos o valor da automação com agentes de IA.')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)

  const providers = useMemo(() => {
    const set = new Set(models.map((m) => m.provider).filter(Boolean))
    return ['all', ...Array.from(set).sort()]
  }, [models])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return models.filter((m) => {
      const matchProvider = providerFilter === 'all' || m.provider === providerFilter
      const matchQuery =
        !q ||
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q)
      return matchProvider && matchQuery
    })
  }, [models, search, providerFilter])

  const runPlayground = async (e) => {
    e.preventDefault()
    if (!testTarget || !testPrompt.trim()) return
    setTesting(true)
    setTestResult(null)
    const start = performance.now()
    try {
      const res = await api.chatCompletions({
        model: testTarget.id,
        messages: [{ role: 'user', content: testPrompt.trim() }],
        max_tokens: 400,
        stream: false,
      })
      const latency = Math.round(performance.now() - start)
      setTestResult({
        ok: true,
        latency,
        model: res?.model || testTarget.id,
        content: res?.choices?.[0]?.message?.content || 'Resposta vazia',
        usage: res?.usage,
      })
    } catch (err) {
      const latency = Math.round(performance.now() - start)
      setTestResult({
        ok: false,
        latency,
        content: err?.message || 'Erro ao testar modelo',
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Hub de Modelos IA</h1>
          <p className="text-sm text-muted-foreground">
            Catálogo unificado via FreeLLMAPI ({models.length} modelos disponíveis). Escolha o padrão ou faça benchmark ao vivo.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadModels} disabled={modelsLoading}>
          <RefreshCw className={`h-3.5 w-3.5 ${modelsLoading ? 'animate-spin' : ''}`} />
          Sincronizar Catálogo
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setVisibleLimit(24)
            }}
            placeholder="Buscar modelo por nome, ID ou provedor..."
            className="pl-9"
          />
        </div>

        <select
          value={providerFilter}
          onChange={(e) => {
            setProviderFilter(e.target.value)
            setVisibleLimit(24)
          }}
          className="h-10 rounded-lg border border-input bg-surface px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Todos os provedores ({providers.length - 1})</option>
          {providers
            .filter((p) => p !== 'all')
            .map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
        </select>
      </div>

      {modelsLoading && models.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Cpu}
          title="Nenhum modelo encontrado"
          description="Ajuste os filtros ou sincronize o catálogo com o FreeLLMAPI."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.slice(0, visibleLimit).map((model) => {
              const isDefault = selectedModel === model.id
              return (
                <Card
                  key={model.id}
                  className={`flex flex-col justify-between transition-colors ${
                    isDefault ? 'border-primary/60 bg-primary/5' : 'hover:border-primary/40'
                  }`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant={model.id === 'auto' ? 'default' : 'secondary'}>
                        {model.id === 'auto' ? (
                          <span className="inline-flex items-center gap-1">
                            <Sparkles className="h-3 w-3" /> {model.provider}
                          </span>
                        ) : (
                          model.provider
                        )}
                      </Badge>
                      {isDefault && (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" /> Padrão
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="pt-2 text-sm font-mono break-all">
                      {model.name}
                    </CardTitle>
                    <CardDescription>
                      Contexto:{' '}
                      {model.context_window
                        ? `${model.context_window.toLocaleString()} tokens`
                        : 'Automático'}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      variant={isDefault ? 'secondary' : 'outline'}
                      className="flex-1"
                      disabled={isDefault}
                      onClick={() => {
                        selectModel(model.id)
                        toast.success(`Modelo padrão alterado para ${model.id}`)
                      }}
                    >
                      {isDefault ? 'Selecionado' : 'Usar no Chat'}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setTestTarget(model)
                        setTestResult(null)
                      }}
                    >
                      <Zap className="h-3.5 w-3.5" /> Testar
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {filtered.length > visibleLimit && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={() => setVisibleLimit((v) => v + 24)}
              >
                Mostrar mais ({filtered.length - visibleLimit} restantes)
              </Button>
            </div>
          )}
        </>
      )}

      {/* Playground & Latency Benchmark Modal */}
      <Modal
        open={!!testTarget}
        onClose={() => setTestTarget(null)}
        title={`Benchmark ao Vivo — ${testTarget?.id || ''}`}
        description="Envie um prompt rápido para medir latência real e qualidade de resposta."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={runPlayground} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Prompt de teste</label>
            <Textarea
              rows={3}
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={testing}>
              <Play className="h-3.5 w-3.5" />
              {testing ? 'Executando no FreeLLMAPI...' : 'Executar Teste'}
            </Button>
          </div>

          {testResult && (
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                testResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/5'
                  : 'border-destructive/30 bg-destructive/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <Badge variant={testResult.ok ? 'success' : 'destructive'}>
                  {testResult.ok ? 'Resposta OK' : 'Falha'}
                </Badge>
                <div className="flex items-center gap-3 text-muted-foreground font-mono">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {testResult.latency} ms
                  </span>
                  {testResult.usage?.total_tokens && (
                    <span>{testResult.usage.total_tokens} tokens</span>
                  )}
                </div>
              </div>
              <pre className="whitespace-pre-wrap text-xs leading-relaxed text-foreground max-h-60 overflow-y-auto">
                {testResult.content}
              </pre>
            </div>
          )}
        </form>
      </Modal>
    </div>
  )
}
