import * as React from 'react'
import { marked } from 'marked'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import bash from 'highlight.js/lib/languages/bash'
import json from 'highlight.js/lib/languages/json'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import yaml from 'highlight.js/lib/languages/yaml'
import markdownLang from 'highlight.js/lib/languages/markdown'
import { Check, Copy, PanelRightOpen } from 'lucide-react'
import { cn } from '../../utils/cn'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('js', javascript)
hljs.registerLanguage('jsx', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('ts', typescript)
hljs.registerLanguage('tsx', typescript)
hljs.registerLanguage('python', python)
hljs.registerLanguage('py', python)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sh', bash)
hljs.registerLanguage('json', json)
hljs.registerLanguage('html', xml)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('svg', xml)
hljs.registerLanguage('css', css)
hljs.registerLanguage('yaml', yaml)
hljs.registerLanguage('yml', yaml)
hljs.registerLanguage('markdown', markdownLang)
hljs.registerLanguage('md', markdownLang)

export interface ExtractedCodeBlock {
  id: string
  language: string
  code: string
  title: string
}

interface MarkdownProps {
  content: string
  className?: string
  onOpenArtifact?: (block: ExtractedCodeBlock) => void
}

function sanitizeHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^<]*>/gi, '')
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*')[^>]*/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function sanitizeUrl(href: string | null | undefined): string {
  if (!href) return '#'
  const trimmed = href.trim()
  if (/^(https?:|mailto:|\/|#)/i.test(trimmed)) {
    return trimmed
  }
  return '#'
}

function inferTitle(language: string, index: number): string {
  const lang = (language || 'text').toLowerCase()
  const names: Record<string, string> = {
    html: 'Pré-visualização HTML',
    svg: 'Gráfico SVG',
    csv: 'Tabela CSV',
    json: 'Dados JSON',
    sql: 'Consulta SQL',
    python: 'Script Python',
    py: 'Script Python',
    javascript: 'Script JS',
    js: 'Script JS',
    typescript: 'Código TS',
    ts: 'Código TS',
    tsx: 'Componente React',
    jsx: 'Componente React',
    bash: 'Comandos Shell',
    sh: 'Comandos Shell',
    yaml: 'Configuração YAML',
    yml: 'Configuração YAML',
    markdown: 'Documento Markdown',
    md: 'Documento Markdown',
  }
  return names[lang] ? `${names[lang]} #${index + 1}` : `Bloco ${lang.toUpperCase()} #${index + 1}`
}

export function extractCodeBlocks(content: string): ExtractedCodeBlock[] {
  const blocks: ExtractedCodeBlock[] = []
  const regex = /```([a-zA-Z0-9_-]+)?\n([\s\S]*?)```/g
  let match: RegExpExecArray | null
  let idx = 0
  while ((match = regex.exec(content)) !== null) {
    const language = (match[1] || 'text').toLowerCase()
    const code = match[2].trimEnd()
    if (code.trim().length > 0) {
      blocks.push({
        id: `block-${idx}-${language}`,
        language,
        code,
        title: inferTitle(language, idx),
      })
      idx++
    }
  }
  return blocks
}

type Segment =
  | { type: 'markdown'; text: string }
  | { type: 'code'; block: ExtractedCodeBlock }

function splitContentIntoSegments(content: string): Segment[] {
  const segments: Segment[] = []
  const regex = /```([a-zA-Z0-9_-]+)?\n([\s\S]*?)```/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let idx = 0

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'markdown', text: content.slice(lastIndex, match.index) })
    }
    const language = (match[1] || 'text').toLowerCase()
    const code = match[2].trimEnd()
    segments.push({
      type: 'code',
      block: {
        id: `block-${idx}-${language}`,
        language,
        code,
        title: inferTitle(language, idx),
      },
    })
    idx++
    lastIndex = regex.lastIndex
  }

  if (lastIndex < content.length) {
    segments.push({ type: 'markdown', text: content.slice(lastIndex) })
  }

  return segments
}

const renderer = new marked.Renderer()
renderer.html = (tokenOrHtml: any) => {
  const raw = typeof tokenOrHtml === 'string' ? tokenOrHtml : tokenOrHtml?.text || ''
  return escapeHtml(raw)
}
renderer.link = (tokenOrHref: any, _title?: string, text?: string) => {
  const href = typeof tokenOrHref === 'string' ? tokenOrHref : tokenOrHref?.href
  const label = typeof tokenOrHref === 'string' ? (text || href) : (tokenOrHref?.text || href)
  const safeHref = escapeHtml(sanitizeUrl(href))
  return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary">${escapeHtml(String(label || safeHref))}</a>`
}

function renderSafeMarkdown(text: string): string {
  const parsed = marked.parse(text, {
    renderer,
    gfm: true,
    breaks: true,
  })
  const html = typeof parsed === 'string' ? parsed : ''
  return sanitizeHtml(html)
}

function CodeBlockCard({
  block,
  onOpenArtifact,
}: {
  block: ExtractedCodeBlock
  onOpenArtifact?: (block: ExtractedCodeBlock) => void
}) {
  const [copied, setCopied] = React.useState(false)

  const highlightedHtml = React.useMemo(() => {
    try {
      if (block.language && hljs.getLanguage(block.language)) {
        return hljs.highlight(block.code, { language: block.language }).value
      }
      return hljs.highlightAuto(block.code).value
    } catch {
      return escapeHtml(block.code)
    }
  }, [block.code, block.language])

  const handleCopy = async () => {
    await navigator.clipboard.writeText(block.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-[#0b1120] text-slate-100 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-1.5">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {block.language || 'text'}
        </span>
        <div className="flex items-center gap-1">
          {onOpenArtifact && (
            <button
              type="button"
              onClick={() => onOpenArtifact(block)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-sky-400 hover:bg-slate-800 transition-colors"
              title="Abrir no Studio de Artefatos"
            >
              <PanelRightOpen className="h-3.5 w-3.5" />
              <span>Studio</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            title="Copiar código"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed">
        <code
          className={`hljs language-${block.language}`}
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        />
      </pre>
    </div>
  )
}

export function Markdown({ content, className, onOpenArtifact }: MarkdownProps) {
  const segments = React.useMemo(() => splitContentIntoSegments(content || ''), [content])

  if (!content) return null

  return (
    <div className={cn('avynt-prose text-sm leading-relaxed break-words', className)}>
      {segments.map((seg, i) => {
        if (seg.type === 'code') {
          return (
            <CodeBlockCard
              key={`${seg.block.id}-${i}`}
              block={seg.block}
              onOpenArtifact={onOpenArtifact}
            />
          )
        }
        if (!seg.text.trim()) return null
        return (
          <div
            key={`md-${i}`}
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(renderSafeMarkdown(seg.text)),
            }}
          />
        )
      })}
    </div>
  )
}
