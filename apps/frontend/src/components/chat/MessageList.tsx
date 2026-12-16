import * as React from 'react'
import { Sparkles } from 'lucide-react'
import { Message } from './Message'
import type { ExtractedCodeBlock } from '../ui/markdown'
import type { Message as MessageType } from '../../types'

interface MessageListProps {
  messages: MessageType[]
  isLoading: boolean
  onCopy: (content: string) => void
  onRegenerate: (messageId: string) => void
  onEdit: (messageId: string, content: string) => void
  onFeedback: (messageId: string, type: 'positive' | 'negative') => void
  onDownloadFile?: (fileId: string, filename?: string) => void
  onOpenArtifact?: (block: ExtractedCodeBlock) => void
}

export function MessageList({
  messages,
  isLoading,
  onCopy,
  onRegenerate,
  onEdit,
  onFeedback,
  onDownloadFile,
  onOpenArtifact,
}: MessageListProps) {
  const scrollEndRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const lastMessage = messages[messages.length - 1]
  const showThinking = isLoading && (!lastMessage || lastMessage.role === 'user')

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6">
      <div className="mx-auto max-w-4xl space-y-6">
        {messages.map((msg, idx) => (
          <Message
            key={msg.id}
            message={msg}
            isStreaming={isLoading && idx === messages.length - 1 && msg.role === 'assistant'}
            onCopy={onCopy}
            onRegenerate={() => onRegenerate(msg.id)}
            onEdit={(content) => onEdit(msg.id, content)}
            onFeedback={(type) => onFeedback(msg.id, type)}
            onDownloadFile={onDownloadFile}
            onOpenArtifact={onOpenArtifact}
          />
        ))}

        {showThinking && (
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-avynt-500 to-indigo-600 text-white shadow-sm">
              <Sparkles className="h-4 w-4 animate-spin" />
            </div>
            <div className="rounded-2xl rounded-tl-sm border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="inline-flex gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:240ms]" />
                </span>
                <span>Processando no gateway AVYNT AI...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>
    </div>
  )
}
