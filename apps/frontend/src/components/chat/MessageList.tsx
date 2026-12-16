import * as React from 'react'
import { ScrollArea } from './scroll-area'
import { Message } from './Message'
import type { Message as MessageType } from '../../types'

interface MessageListProps {
  messages: MessageType[]
  isStreaming: boolean
  streamingMessageId?: string
  onCopy: (content: string) => void
  onRegenerate: (messageId: string) => void
  onEdit: (messageId: string, content: string) => void
  onFeedback: (messageId: string, type: 'positive' | 'negative') => void
}

export function MessageList({
  messages,
  isStreaming,
  streamingMessageId,
  onCopy,
  onRegenerate,
  onEdit,
  onFeedback,
}: MessageListProps) {
  const scrollEndRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isStreaming])

  return (
    <ScrollArea className="flex-1 min-h-0 p-4 space-y-4">
      {messages.map((msg) => (
        <Message
          key={msg.id}
          message={msg}
          isStreaming={isStreaming && msg.id === streamingMessageId}
          onCopy={(content) => onCopy(content)}
          onRegenerate={() => onRegenerate(msg.id)}
          onEdit={(content) => onEdit(msg.id, content)}
          onFeedback={(type) => onFeedback(msg.id, type)}
        />
      ))}
      <div ref={scrollEndRef} />
    </ScrollArea>
  )
}
