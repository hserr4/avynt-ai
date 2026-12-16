import * as React from 'react'
import { Brain, RefreshCw } from 'lucide-react'
import { Button } from '../ui'
import type { Model } from '../../types'

interface ModelSelectorProps {
  models: Model[]
  selectedModel: string | null
  onSelect: (modelId: string) => void
  isLoading?: boolean
}

export function ModelSelector({
  models,
  selectedModel,
  onSelect,
  isLoading = false,
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = React.useState(false)

  const selectedModelData = models.find(m => m.id === selectedModel)

  return (
    <div className="relative w-full">
      <Button
        onClick={() => setIsOpen(!isOpen)}
        variant="outline"
        size="sm"
        className="w-full flex items-center justify-between text-sm disabled:opacity-50"
        disabled={isLoading || models.length === 0}
      >
        <div className="flex items-center gap-2">
          <Brain size={14} className="text-avynt-600 dark:text-avynt-400" />
          <span className="font-medium">{selectedModelData?.name || 'Selecionar modelo'}</span>
          {selectedModelData?.provider && (
            <span className="text-xs bg-muted dark:bg-gray-800 px-1.5 py-0.5 rounded text-muted-foreground dark:text-gray-400">
              {selectedModelData.provider}
            </span>
          )}
        </div>
        <RefreshCw size={14} className="text-muted-foreground" />
      </Button>

      {isOpen && models.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-lg border border-border bg-background dark:bg-gray-900 shadow-lg py-2">
          {models.map((model) => (
            <Button
              key={model.id}
              onClick={() => {
                onSelect(model.id)
                setIsOpen(false)
              }}
              variant={selectedModel === model.id ? 'default' : 'ghost'}
              className="w-full flex items-center justify-between text-sm px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <Brain size={14} className="text-avynt-600 dark:text-avynt-400" />
                <span className="font-medium">{model.name}</span>
                <span className="text-xs bg-muted dark:bg-gray-800 px-1.5 py-0.5 rounded text-muted-foreground dark:text-gray-400">
                  {model.provider}
                </span>
              </div>
              {selectedModel === model.id && (
                <svg class="w-4 h-4 text-avynt-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
