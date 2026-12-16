import * as React from 'react'
import { Copy, Code2, FileText, Image, Maximize, ExternalLink } from 'lucide-react'
import { cn } from '../../utils/cn'

interface MarkdownProps {
  content: string
  className?: string
}

const escapeHtml = (unsafe: string) => {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

const renderMarkdown = (content: string): string => {
  let html = content

  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3 class="text-lg font-semibold mt-4 mb-2 text-foreground dark:text-white">$1</h3>')
  html = html.replace(/^## (.*$)/gim, '<h2 class="text-xl font-semibold mt-4 mb-2 text-foreground dark:text-white">$1</h2>')
  html = html.replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold mt-6 mb-3 text-foreground dark:text-white">$1</h1>')

  // Bold and italic
  html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>')

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code class="bg-muted dark:bg-gray-800 px-1 py-0.5 rounded text-sm font-mono">$1</code>')

  // Code blocks
  html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
    const language = lang || 'text'
    const escapedCode = escapeHtml(code.trim())
    return `
      <div class="relative mt-4 mb-4 rounded-lg border border-border bg-muted dark:bg-gray-900 overflow-hidden">
        <div class="flex items-center justify-between px-3 py-2 bg-muted/50 dark:bg-gray-800/50 border-b border-border/50">
          <span class="text-xs text-muted-foreground dark:text-gray-400 font-mono">${escapeHtml(language)}</span>
          <div class="flex gap-1">
            <button class="copy-btn p-1.5 hover:bg-accent rounded-md text-xs text-muted-foreground hover:text-foreground transition-colors" data-code="${escapeHtml(escapedCode)}" title="Copiar">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m0 0h3a2 2 0 012 2v4a2 2 0 01-2 2M8 16v-2m0 0h-3a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m0 0h3a2 2 0 012 2v4a2 2 0 01-2 2z"></path></svg>
            </button>
          </div>
        </div>
        <pre class="overflow-x-auto p-4 font-mono text-sm"><code>${escapedCode}</code></pre>
      </div>
    `
  })

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-avynt-600 dark:text-avynt-400 hover:underline" target="_blank" rel="noopener noreferrer">$1</a>')

  // Line breaks
  html = html.replace(/\n/g, '<br>')

  return html
}

export function Markdown({ content, className }: MarkdownProps) {
  if (!content) return null

  const html = renderMarkdown(content)

  return (
    <div
      className={cn('prose prose-sm dark:prose-invert max-w-none text-foreground dark:text-white', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

// Copy to clipboard handler
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('.copy-btn')
    if (btn) {
      const code = btn.getAttribute('data-code')
      if (code) {
        navigator.clipboard.writeText(code)
        const original = btn.innerHTML
        btn.innerHTML = '<svg class="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>'
        setTimeout(() => {
          btn.innerHTML = original
        }, 2000)
      }
    }
  })
}
