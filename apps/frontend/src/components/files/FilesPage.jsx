import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Download,
  Upload,
  Search,
  FileSpreadsheet,
  FileImage,
  MessageSquarePlus,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/services/api'
import { useChat } from '@/context/ChatContext'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Skeleton,
} from '@/components/ui'

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return 'N/A'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getFileIcon(mime) {
  if (!mime) return FileText
  if (mime.includes('spreadsheet') || mime.includes('excel')) return FileSpreadsheet
  if (mime.startsWith('image/')) return FileImage
  return FileText
}

function getFileCategoryLabel(mime) {
  if (!mime) return 'Arquivo'
  if (mime.includes('pdf')) return 'PDF'
  if (mime.includes('spreadsheet') || mime.includes('excel')) return 'Planilha'
  if (mime.includes('wordprocessingml')) return 'Word'
  if (mime.includes('presentationml')) return 'Apresentação'
  if (mime.startsWith('image/')) return 'Imagem'
  if (mime.startsWith('text/')) return 'Texto'
  return mime.split('/')[1]?.toUpperCase() || 'Arquivo'
}

export default function FilesPage() {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')

  const fileInputRef = useRef(null)
  const navigate = useNavigate()
  const { createConversation, sendMessage } = useChat()

  const loadFiles = useCallback(async () => {
    try {
      const data = await api.getFiles()
      setFiles(Array.isArray(data) ? data : [])
    } catch (err) {
      toast.error(err?.message || 'Erro ao carregar arquivos')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadFiles()
  }, [loadFiles])

  const handleUploadFiles = async (fileList) => {
    const selected = Array.from(fileList || [])
    if (selected.length === 0) return
    setUploading(true)
    let okCount = 0
    for (const file of selected) {
      try {
        await api.uploadFile(file)
        okCount++
      } catch (err) {
        toast.error(`Erro em ${file.name}: ${err?.message || 'falha no upload'}`)
      }
    }
    if (okCount > 0) {
      toast.success(`${okCount} arquivo(s) enviado(s) ao cofre`)
      loadFiles()
    }
    setUploading(false)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return files.filter((f) => {
      const matchSearch = !q || f.original_name?.toLowerCase().includes(q)
      const label = getFileCategoryLabel(f.mime_type).toLowerCase()
      const matchCat = category === 'all' || label === category
      return matchSearch && matchCat
    })
  }, [files, search, category])

  const handleAnalyzeInChat = (file) => {
    const conv = createConversation({
      title: `Análise: ${file.original_name}`,
      agentMode: 'hermes',
    })
    navigate('/chat')
    void sendMessage(
      `Quero analisar o arquivo "${file.original_name}" (${getFileCategoryLabel(file.mime_type)}, ${formatBytes(file.size)}). Crie um roteiro completo de análise, indicadores-chave e riscos a verificar.`,
      [],
      { conversationOverride: conv, agentMode: 'hermes' }
    )
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Cofre de Arquivos</h1>
          <p className="text-sm text-muted-foreground">
            Armazene planilhas, relatórios e imagens com controle por usuário e download seguro.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadFiles}>
            <RefreshCw className="h-3.5 w-3.5" /> Atualizar
          </Button>
          <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            <Upload className="h-4 w-4" />
            {uploading ? 'Enviando...' : 'Enviar Arquivo'}
          </Button>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          handleUploadFiles(e.dataTransfer.files)
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
          dragOver
            ? 'border-primary bg-primary/10'
            : 'border-border bg-surface/50 hover:border-primary/50 hover:bg-surface'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.xlsx,.docx,.pptx,.txt,.png,.jpg,.jpeg,.webp"
          onChange={(e) => {
            handleUploadFiles(e.target.files)
            e.target.value = ''
          }}
          className="hidden"
        />
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Upload className="h-5 w-5" />
        </div>
        <p className="font-display text-sm font-semibold">
          {uploading ? 'Enviando arquivos...' : 'Arraste arquivos aqui ou clique para selecionar'}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Suporte a PDF, XLSX, DOCX, PPTX, TXT, PNG, JPG e WebP (máx. 10 MB por arquivo)
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome do arquivo..."
            className="pl-9"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-lg border border-input bg-surface px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Todos os tipos ({files.length})</option>
          <option value="pdf">PDF</option>
          <option value="planilha">Planilhas (XLSX)</option>
          <option value="word">Documentos (DOCX)</option>
          <option value="apresentação">Apresentações (PPTX)</option>
          <option value="imagem">Imagens</option>
          <option value="texto">Texto (TXT)</option>
        </select>
      </div>

      {/* File Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhum arquivo encontrado"
          description="Envie documentos, planilhas ou imagens para usar com seus agentes."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((file) => {
            const Icon = getFileIcon(file.mime_type)
            return (
              <Card key={file.id} className="hover:border-primary/40 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="text-sm truncate">{file.original_name}</CardTitle>
                        <CardDescription>
                          {formatBytes(file.size)} •{' '}
                          {new Date(file.created_at).toLocaleDateString('pt-BR')}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="outline">{getFileCategoryLabel(file.mime_type)}</Badge>
                  </div>
                </CardHeader>

                <CardContent className="flex gap-2 pt-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() =>
                      api
                        .downloadFile(file.id, file.original_name)
                        .catch((err) => toast.error(err.message))
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> Baixar
                  </Button>
                  <Button
                    size="sm"
                    variant="subtle"
                    className="flex-1"
                    onClick={() => handleAnalyzeInChat(file)}
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" /> Analisar
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
