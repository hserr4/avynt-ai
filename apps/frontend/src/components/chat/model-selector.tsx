import * as React from 'react'
import { Cpu, ChevronDown, Check, Search, RefreshCw, Sparkles } from 'lucide-react'
import { cn } from '../../utils/cn'
import type { Model } from '../../types'

interface ModelSelectorProps {
  models: Model[]
  selectedModel: string
  onSelect: (modelId: string) => void
  onRefresh?: () => void
  isLoading?: boolean
}

export function ModelSelector({
  models,
  selectedModel,
  onSelect,
  onRefresh,
  isLoading = false,
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')

  const selectedModelData = models.find((m) => m.id === selectedModel)

  const filteredModels = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? models.filter(
          (m) =>
            m.id.toLowerCase().includes(q) ||
            m.name.toLowerCase().includes(q) ||
            m.provider.toLowerCase().includes(q)
        )
      : models

    // Prioritize 'auto' and 'fusion' at top
    return [...list].sort((a, b) => {
      if (a.id === 'auto') return -1
      if (b.id === 'auto') return 1
      if (a.id === 'fusion') return -1
      if (b.id === 'fusion') return 1
      return a.id.localeCompare(b.id)
    })
  }, [models, query])

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        className="flex h-8 max-w-[260px] items-center gap-2 rounded-lg border border-border bg-background/80 px-2.5 text-xs font-medium hover:border-primary/50 transition-colors"
      >
        {selectedModel === 'auto' ? (
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
        ) : (
          <Cpu className="h-3.5 w-3.5 shrink-0 text-primary" />
        )}
        <span className="truncate">{selectedModelData?.name || selectedModel || 'auto'}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl">
            <div className="flex items-center gap-2 border-b border-border p-2.5">
              <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Buscar entre ${models.length} modelos...`}
                autoFocus
                className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  title="Recarregar modelos"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
                </button>
              )}
            </div>

            <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
              {filteredModels.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  Nenhum modelo encontrado
                </div>
              ) : (
                filteredModels.slice(0, 80).map((model) => {
                  const active = selectedModel === model.id
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => {
                        onSelect(model.id)
                        setIsOpen(false)
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                        active ? 'bg-primary/15 text-primary' : 'hover:bg-accent'
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{model.name}</p>
                        <p className="truncate text-[10px] text-muted-foreground">
                          {model.provider}
                          {model.context_window ? ` • ${model.context_window.toLocaleString()} ctx` : ''}
                        </p>
                      </div>
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
