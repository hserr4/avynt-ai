import * as React from 'react'
import { Send, Paperclip, Stop, Maximize, Attach } from 'lucide-react'
import { Button } from './index'
import { Textarea } from './index'
import { cn } from '../utils/cn'

interface MessageInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: (content: string, files: File[]) => void
  onFilesChange: (files: File[]) => void
  isStreaming: boolean
  disabled?: boolean
  files: File[]
}

export function MessageInput({
  value,
  onChange,
  onSubmit,
  onFilesChange,
  isStreaming,
  disabled = false,
  files = [],
}: MessageInputProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const [showPreview, setShowPreview] = React.useState(false)

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleSubmit = () => {
    const content = value.trim()
    if (!content && files.length === 0) return
    onSubmit(content, [...files])
    onChange('')
    onFilesChange([])
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])
    onFilesChange(selectedFiles)
  }

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index))
  }

  const autoResize = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }

  React.useEffect(() => {
    autoResize()
  }, [value])

  return (
    <div className={cn(
      'border-t border-border bg-background dark:bg-gray-900 p-4',
      isStreaming ? 'border-avynt-600/50' : ''
    )}>
      {/* File preview */}
      {files.length > 0 && (
        <div className="flex items-center gap-2 mb-3 px-3 py-1 rounded-lg border border-border/50 bg-muted/30">
          {files.map((file, index) => (
            <div key={index} className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground dark:text-gray-400">{file.name}</span>
              <button
                onClick={() => removeFile(index)}
                className="p-1 text-red-500 hover:bg-red-500/10 rounded"
              >
                <span className="w-3 h-3 rounded-full bg-red-500" />
              </button>
            </div>
          ))}
          <button
            onClick={() => onFilesChange([])}
            className="ml-2 p-1 text-muted-foreground hover:text-foreground hover:bg-accent rounded"
          >
            <span className="w-3 h-3 rounded-full bg-gray-400" />
          </button>
        </div>
      )}

      <div className="relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onInput={autoResize}
          placeholder="Escreva sua mensagem..."
          disabled={disabled || isStreaming}
          className={cn(
            'w-full border-none bg-transparent focus-visible:ring-0 text-sm text-foreground dark:text-white resize-none',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
          rows={1}
          spellCheck={true}
        />
        <div className="absolute bottom-2 right-2 flex gap-1">
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp,.heic,.heif"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            size="smIcon"
            variant="outline"
            onClick={() => document.querySelector('input[type="file"]')?.click()}
            disabled={disabled || isStreaming}
            title="Anexar arquivo"
          >
            <Paperclip size={16} />
          </Button>
          {isStreaming ? (
            <Button
              size="smIcon"
              variant="destructive"
              onClick={() => {
                // Stop generation will be handled by parent
              }}
              title="Parar geração"
            >
              <Stop size={16} />
            </Button>
          ) : (
            <Button
              size="smIcon"
              variant="default"
              onClick={handleSubmit}
              disabled={disabled || isStreaming || (!value.trim() && files.length === 0)}
              title="Enviar mensagem (Enter)"
            >
              <Send size={16} />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
