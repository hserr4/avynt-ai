import * as React from 'react'
import { X, Copy, Check, Download, Code2, Eye } from 'lucide-react'
import { Button, Badge } from '../ui'
import type { ExtractedCodeBlock } from '../ui/markdown'

interface ArtifactStudioProps {
  artifact: ExtractedCodeBlock | null
  onClose: () => void
}

function parseCsvRows(csv: string): string[][] {
  return csv
    .trim()
    .split('\n')
    .slice(0, 100)
    .map((line) => line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, '')))
}

export function ArtifactStudio({ artifact, onClose }: ArtifactStudioProps) {
  const [view, setView] = React.useState<'preview' | 'code'>('preview')
  const [copied, setCopied] = React.useState(false)

  const canPreview =
    artifact &&
    ['html', 'svg', 'csv', 'markdown', 'md'].includes(artifact.language.toLowerCase())

  React.useEffect(() => {
    if (artifact) {
      setView(canPreview ? 'preview' : 'code')
    }
  }, [artifact, canPreview])

  if (!artifact) return null

  const handleCopy = async () => {
    await navigator.clipboard.writeText(artifact.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleDownload = () => {
    const extMap: Record<string, string> = {
      python: 'py',
      javascript: 'js',
      typescript: 'ts',
      markdown: 'md',
      bash: 'sh',
    }
    const ext = extMap[artifact.language] || artifact.language || 'txt'
    const blob = new Blob([artifact.code], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `avynt-artifact.${ext}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const lang = artifact.language.toLowerCase()

  return (
    <aside className="flex h-full w-full lg:w-[460px] xl:w-[520px] shrink-0 flex-col border-l border-border bg-surface">
      <div className="flex h-12 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-2 min-w-0">
          <Badge variant="default" className="uppercase font-mono text-[10px]">
            {lang || 'text'}
          </Badge>
          <span className="truncate text-xs font-semibold">{artifact.title}</span>
        </div>

        <div className="flex items-center gap-1">
          {canPreview && (
            <div className="mr-1 flex rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                onClick={() => setView('preview')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  view === 'preview' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                }`}
              >
                <Eye className="h-3 w-3" /> Preview
              </button>
              <button
                type="button"
                onClick={() => setView('code')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  view === 'code' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                }`}
              >
                <Code2 className="h-3 w-3" /> Código
              </button>
            </div>
          )}

          <Button size="smIcon" variant="ghost" onClick={handleCopy} title="Copiar">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </Button>
          <Button size="smIcon" variant="ghost" onClick={handleDownload} title="Baixar arquivo">
            <Download className="h-3.5 w-3.5" />
          </Button>
          <Button size="smIcon" variant="ghost" onClick={onClose} title="Fechar Studio">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-4">
        {view === 'preview' && (lang === 'html' || lang === 'svg') ? (
          <iframe
            title={artifact.title}
            sandbox="allow-scripts"
            srcDoc={
              lang === 'svg'
                ? `<!DOCTYPE html><html><body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff">${artifact.code}</body></html>`
                : artifact.code
            }
            className="h-full min-h-[420px] w-full rounded-xl border border-border bg-white"
          />
        ) : view === 'preview' && lang === 'csv' ? (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-xs">
              <thead className="bg-muted/70">
                <tr>
                  {(parseCsvRows(artifact.code)[0] || []).map((header, i) => (
                    <th key={i} className="border-b border-border px-3 py-2 text-left font-semibold">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {parseCsvRows(artifact.code)
                  .slice(1)
                  .map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-accent/40">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 text-muted-foreground">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <pre className="overflow-auto rounded-xl border border-border bg-[#0b1120] p-4 font-mono text-xs leading-relaxed text-slate-100">
            <code>{artifact.code}</code>
          </pre>
        )}
      </div>
    </aside>
  )
}
