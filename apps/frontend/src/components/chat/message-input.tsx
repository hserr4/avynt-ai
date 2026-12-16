import * as React from 'react'
import { Send, Paperclip, Square, X, FileText } from 'lucide-react'
import { Button } from '../ui'
import { cn } from '../../utils/cn'

interface MessageInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: (content: string, files: File[]) => void
  onStop?: () => void
  onFilesChange: (files: File[]) => void
  isStreaming: boolean
  disabled?: boolean
  files: File[]
  placeholder?: string
}

export function MessageInput({
  value,
  onChange,
  onSubmit,
  onStop,
  onFilesChange,
  isStreaming,
  disabled = false,
  files = [],
  placeholder = 'Descreva a tarefa, cole dados ou peça um relatório, código ou análise...',
}: MessageInputProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleSubmit = () => {
    const content = value.trim()
    if ((!content && files.length === 0) || isStreaming || disabled) return
    const filesCopy = [...files]
    onChange('')
    onFilesChange([])
    onSubmit(content, filesCopy)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    if (selected.length > 0) {
      onFilesChange([...files, ...selected])
    }
    e.target.value = ''
  }

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index))
  }

  React.useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`
    }
  }, [value])

  return (
    <div className="border-t border-border bg-surface/80 px-4 py-3 backdrop-blur-md">
      <div className="mx-auto max-w-4xl">
        {files.length > 0 && (
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1 text-xs"
              >
                <FileText className="h-3.5 w-3.5 text-primary" />
                <span className="max-w-[180px] truncate font-medium">{file.name}</span>
                <span className="text-[10px] text-muted-foreground">
                  ({Math.max(1, Math.round(file.size / 1024))} KB)
                </span>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="ml-1 rounded p-0.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                  aria-label={`Remover ${file.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div
          className={cn(
            'flex items-end gap-2 rounded-2xl border border-input bg-background px-3 py-2 shadow-sm transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-ring/20',
            isStreaming && 'border-primary/50'
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.xlsx,.pptx,.txt,.png,.jpg,.jpeg,.webp"
            onChange={handleFileSelect}
            className="hidden"
          />

          <Button
            type="button"
            size="smIcon"
            variant="ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || isStreaming}
            title="Anexar arquivo (PDF, XLSX, DOCX, PPTX, TXT, Imagem)"
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <Paperclip className="h-4 w-4" />
          </Button>

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className="max-h-[180px] min-h-[36px] flex-1 resize-none bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-50"
          />

          {isStreaming ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={onStop}
              className="shrink-0 h-8 px-3"
              title="Parar geração"
            >
              <Square className="h-3 w-3 fill-current" />
              <span className="text-xs">Parar</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="smIcon"
              onClick={handleSubmit}
              disabled={disabled || (!value.trim() && files.length === 0)}
              title="Enviar mensagem (Enter)"
              className="shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-muted-foreground">
          <span>Enter para enviar • Shift + Enter para nova linha</span>
          <span>PDF, XLSX, DOCX, PPTX, TXT e Imagens até 10 MB</span>
        </div>
      </div>
    </div>
  )
}
