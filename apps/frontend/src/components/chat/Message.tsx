import * as React from 'react'
import { Copy, Edit, Trash2, RefreshCw, ThumbsUp, ThumbsDown, Loader2, FileText, Code2, FileImage, FileSpreadsheet, FileDocument, FilePresentation } from 'lucide-react'
import { Markdown } from './markdown'
import { Button } from './index'
import { cn } from '../utils/cn'
import type { Message, Artifact } from '../types'

interface MessageProps {
  message: Message
  isStreaming?: boolean
  onCopy: (content: string) => void
  onRegenerate: () => void
  onEdit: (content: string) => void
  onFeedback: (type: 'positive' | 'negative') => void
}

const ICON_MAP: Record<string, React.ElementType> = {
  'text': FileText,
  'code': Code2,
  'spreadsheet': FileSpreadsheet,
  'document': FileDocument,
  'presentation': FilePresentation,
  'image': FileImage,
  'file': FileText,
}

export function Message({ message, isStreaming = false, onCopy, onRegenerate, onEdit, onFeedback }: MessageProps) {
  const isUser = message.role === 'user'
  const [copied, setCopied] = React.useState(false)
  const [feedback, setFeedback] = React.useState<'positive' | 'negative' | null>(null)

  const handleCopy = () => {
    onCopy(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const renderArtifacts = () => {
    if (!message.artifacts || message.artifacts.length === 0) return null
    return (
      <div className="mt-3 space-y-2">
        {message.artifacts.map((artifact) => {
          const Icon = ICON_MAP[artifact.type] || FileText
          return (
            <div key={artifact.id} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted dark:bg-gray-800/50">
              <div className="flex-shrink-0 mt-0.5">
                <Icon size={16} className="text-avynt-600 dark:text-avynt-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-foreground dark:text-white">{artifact.name}</span>
                  <span className="text-xs text-muted-foreground dark:text-gray-400">{artifact.type}</span>
                </div>
                {artifact.content && (
                  <div className="mt-1 max-h-48 overflow-y-auto p-2 rounded border border-border/50 text-xs font-mono text-muted-foreground dark:text-gray-300 bg-background dark:bg-gray-900">
                    {artifact.content.length > 500 ? artifact.content.slice(0, 500) + '...' : artifact.content}
                  </div>
                )}
                {artifact.file_id && (
                  <div className="mt-2 flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => {}}>
                      <span className="flex items-center gap-1">
                        <FileText size={12} /> Baixar {artifact.file_name || artifact.name}
                      </span>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )
  })

  return (
    <div className={cn(
      'flex gap-3 max-w-[85%]',
      isUser ? 'flex-row-reverse ml-auto' : 'ml-0'
    )}>
    {!isUser && (
      <div className="flex-shrink-0 mt-1">
        <div className="w-8 h-8 rounded-full bg-avynt-600 flex items-center justify-center text-white text-xs font-bold">
          A
        </div>
      </div>
    )}
    <div className={cn(
      'flex flex-col max-w-full',
      isUser ? 'ml-3' : 'mr-3'
    )}>
      <div className={cn(
        'rounded-xl px-4 py-3 text-sm',
        isUser
          ? 'bg-avynt-600 text-white rounded-tr-none'
          : 'bg-muted dark:bg-gray-800 text-foreground dark:text-white rounded-tl-none'
      )}>
        <Markdown content={message.content} />
        {isStreaming && (
          <span className="animate-pulse inline-block">▋</span>
        )}
      </div>
      <div className="flex items-center justify-between mt-1">
        <span className="text-[10px] text-muted-foreground dark:text-gray-400">
          {message.role === 'user' ? 'Você' : 'AVYNT AI'}
        </span>
        {!isUser && (
          <div className="flex items-center gap-1">
            {!isStreaming && (
              <>
                <Button size="smIcon" variant="ghost" onClick={() => handleCopy()} title="Copiar">
                  {copied ? (
                    <svg class="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                  ) : (
                    <Copy size={14} />
                  )}
                </Button>
                <Button size="smIcon" variant="ghost" onClick={onRegenerate} title="Regenerar">
                  <RefreshCw size={14} />
                </Button>
                <Button size="smIcon" variant="ghost" onClick={() => onEdit(message.content)} title="Editar">
                  <Edit size={14} />
                </Button>
                <div className="flex items-center gap-1">
                  <Button
                    size="smIcon"
                    variant={feedback === 'positive' ? 'success' : 'ghost'}
                    onClick={() => onFeedback('positive')}
                    title="Gostei"
                  >
                    <ThumbsUp size={14} />
                  </Button>
                  <Button
                    size="smIcon"
                    variant={feedback === 'negative' ? 'destructive' : 'ghost'}
                    onClick={() => onFeedback('negative')}
                    title="Não gostei"
                  >
                    <ThumbsDown size={14} />
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
    {renderArtifacts()}
  </div>
)
