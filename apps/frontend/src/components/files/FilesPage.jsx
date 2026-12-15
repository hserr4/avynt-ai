import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/services/api'
import { FileText, Download, Trash2 } from 'lucide-react'

export default function FilesPage() {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [newFileName, setNewFileName] = useState('')

  useEffect(() => {
    // Would load files from API
    setLoading(false)
  }, [])

  const uploadFile = async (e) => {
    e.preventDefault()
    // Would upload file
    alert('Upload de arquivo em desenvolvimento')
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-avynt-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Arquivos</h1>
          <p className="text-muted-foreground">Gerencie arquivos e artefatos gerados</p>
        </div>
        <form onSubmit={uploadFile} className="flex gap-2">
          <Input
            placeholder="Nome do arquivo..."
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            className="flex-1"
          />
          <Button type="submit">Upload</Button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {files.length > 0 ? (
          files.map((file) => (
            <Card key={file.id || file.name} className="dark:bg-gray-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium">{file.name}</CardTitle>
                <Badge variant="outline">{file.type || 'documento'}</Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-3">
                  Tamanho: {file.size || 'N/A'}<br />
                  Criado: {new Date(file.created_at || Date.now()).toLocaleDateString('pt-BR')}
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => {}}>
                    <Download size={14} /> Baixar
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => {}}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="dark:bg-gray-800 col-span-3">
            <CardContent className="flex flex-col items-center justify-center py-10">
              <FileText className="w-16 h-16 mb-4 text-muted-foreground" />
              <h3 className="text-sm font-medium">Nenhum arquivo</h3>
              <p className="text-xs text-muted-foreground">Os arquivos gerados pelas tarefas aparecerão aqui.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
