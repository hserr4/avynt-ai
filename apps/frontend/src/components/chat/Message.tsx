import * as React from 'react'
import {
  Copy,
  Check,
  Pencil,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  FileText,
  Download,
  Sparkles,
  Clock,
} from 'lucide-react'
import { Markdown, type ExtractedCodeBlock } from '../ui/markdown'
import { Badge, Button } from '../ui'
import { cn } from '../../utils/cn'
import type { Message as MessageType } from '../../types'

interface MessageProps {
  message: MessageType
  isStreaming?: boolean
  onCopy: (content: string) => void
  onRegenerate: () => void
  onEdit: (content: string) => void
  onFeedback: (type: 'positive' | 'negative') => void
  onDownloadFile?: (fileId: string, filename?: string) => void
  onOpenArtifact?: (block: ExtractedCodeBlock) => void
}

export function Message({
  message,
  isStreaming = false,
  onCopy,
  onRegenerate,
  onEdit,
  onFeedback,
  onDownloadFile,
  onOpenArtifact,
}: MessageProps) {
  const isUser = message.role === 'user'
  const [copied, setCopied] = React.useState(false)
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(message.content)

  const handleCopy = () => {
    onCopy(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleSaveEdit = () => {
    if (draft.trim()) {
      onEdit(draft.trim())
    }
    setEditing(false)
  }

  return (
    <div
      className={cn(
        'group flex gap-3 w-full',
        isUser ? 'justify-end' : 'justify-start'
      )}
    >
      {!isUser && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-avynt-500 to-indigo-600 text-white shadow-sm">
          <Sparkles className="h-4 w-4" />
        </div>
      )}

      <div
        className={cn(
          'flex flex-col max-w-[88%] sm:max-w-[82%]',
          isUser ? 'items-end' : 'items-start'
        )}
      >
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-sm shadow-sm',
            isUser
              ? 'bg-primary text-primary-foreground rounded-tr-sm'
              : 'border border-border bg-surface text-foreground rounded-tl-sm'
          )}
        >
          {editing ? (
            <div className="space-y-2 min-w-[260px] sm:min-w-[420px]">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-border bg-background p-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                  Cancelar
                </Button>
                <Button size="sm" onClick={handleSaveEdit}>
                  Salvar
                </Button>
              </div>
            </div>
          ) : isUser ? (
            <div className="whitespace-pre-wrap leading-relaxed">{message.content}</div>
          ) : (
            <div>
              <Markdown content={message.content} onOpenArtifact={onOpenArtifact} />
              {isStreaming && (
                <span className="ml-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-primary align-middle" />
              )}
            </div>
          )}

          {message.artifacts && message.artifacts.length > 0 && (
            <div className="mt-3 space-y-2">
              {message.artifacts.map((artifact) => (
                <div
                  key={artifact.id}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-xs',
                    isUser
                      ? 'border-white/20 bg-white/10 text-white'
                      : 'border-border bg-surface-elevated text-foreground'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="truncate font-medium">
                      {artifact.file_name || artifact.name}
                    </span>
                  </div>
                  {artifact.file_id && onDownloadFile && (
                    <button
                      type="button"
                      onClick={() =>
                        onDownloadFile(artifact.file_id!, artifact.file_name || artifact.name)
                      }
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium hover:bg-black/15 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Baixar
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Metadata + Actions */}
        <div
          className={cn(
            'mt-1.5 flex flex-wrap items-center gap-2 px-1 text-[11px] text-muted-foreground',
            isUser && 'justify-end'
          )}
        >
          <span>{isUser ? 'Você' : 'AVYNT AI'}</span>

          {!isUser && message.model && (
            <Badge variant="outline" className="py-0 px-2 text-[10px] font-mono">
              {message.model}
            </Badge>
          )}

          {!isUser && message.latencyMs && (
            <span className="inline-flex items-center gap-1 text-[10px]">
              <Clock className="h-3 w-3" />
              {(message.latencyMs / 1000).toFixed(1)}s
            </span>
          )}

          {!isUser && message.usage?.total_tokens && (
            <span className="text-[10px] font-mono">
              {message.usage.total_tokens} tokens
            </span>
          )}

          {!isStreaming && (
            <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-md p-1 hover:bg-accent hover:text-foreground"
                title="Copiar mensagem"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDraft(message.content)
                  setEditing(true)
                }}
                className="rounded-md p-1 hover:bg-accent hover:text-foreground"
                title="Editar mensagem"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>

              {!isUser && (
                <>
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="rounded-md p-1 hover:bg-accent hover:text-foreground"
                    title="Regenerar resposta"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFeedback('positive')}
                    className={cn(
                      'rounded-md p-1 hover:bg-accent',
                      message.feedback === 'positive' && 'text-emerald-500'
                    )}
                    title="Resposta útil"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFeedback('negative')}
                    className={cn(
                      'rounded-md p-1 hover:bg-accent',
                      message.feedback === 'negative' && 'text-destructive'
                    )}
                    title="Pode melhorar"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
