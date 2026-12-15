import { useState, useEffect } from 'react'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api } from '@/services/api'
import { Marked } from '@/components/ui/marked'
import { Send, Mic, Stop, MoreVertical, Copy, Paperclip } from 'lucide-react'
import { cn } from '@/utils/cn'

export default function ChatPage() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [model, setModel] = useState('auto')
  const [models, setModels] = useState([])

  useEffect(() => {
    api.getModels().then(data => {
      if (Array.isArray(data)) {
        setModels(data.map(m => m.model || m.name || 'auto'))
      }
    }).catch(() => {})
  }, [])

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage = { id: Date.now().toString(), role: 'user', content: input, createdAt: new Date() }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await api.chatCompletions({
        model,
        messages: [...messages, userMessage].map(m => ({ role: m.role, content: m.content })),
        stream: false
      })

      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.choices?.[0]?.message?.content || 'Sem resposta',
        createdAt: new Date()
      }
      setMessages(prev => [...prev, assistantMessage])
    } catch (err) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Erro: ${err.message}`,
        createdAt: new Date()
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full flex-col bg-background dark:bg-gray-900">
      {/* Header */}
      <div className="h-12 border-b border-border bg-background/50 dark:bg-gray-900/50 flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-bold">
            AI
          </div>
          <div>
            <h2 className="text-sm font-semibold">Conversa com IA</h2>
            <p className="text-xs text-muted-foreground">AVYNT AI Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="h-8 px-3 rounded-md border border-input bg-background text-sm outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="auto">Modelo Automático</option>
            {models.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <Button size="sm" onClick={() => {
            setMessages([])
            setInput('')
          }}>
            Nova Conversa
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <MessageCircle size={32} />
            </div>
            <p className="text-sm">Comece uma conversa</p>
            <p className="text-xs text-muted-foreground/50">Pergunte anything para a IA</p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={cn('flex gap-3 max-w-[85%]', msg.role === 'user' ? 'flex-row-reverse ml-auto' : 'ml-0')}>
            <div className={cn('p-3 rounded-lg text-sm', msg.role === 'user' ? 'bg-avynt-600 text-white' : 'bg-muted dark:bg-gray-800 text-foreground')}>
              <Marked content={msg.content} />
              <div className="flex gap-1 mt-2">
                <button className={cn('h-5 w-5 rounded hover:bg-accent/50', 'flex items-center justify-center text-xs text-muted-foreground hover:text-foreground')} onClick={() => navigator.clipboard.writeText(msg.content)}>
                  <Copy size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-muted dark:bg-gray-800 flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-avynt-500 animate-ping"></div>
            </div>
            <div className="p-3 rounded-lg bg-muted dark:bg-gray-800 text-sm pulse animate-pulse">
              <span className="block w-24 h-4 rounded bg-current opacity-30"></span>
              <span className="block w-full h-4 rounded bg-current opacity-30 mt-1"></span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border bg-background dark:bg-gray-900/50">
        <form onSubmit={sendMessage} className="flex gap-2">
          <Input
            placeholder="Escreva sua mensagem..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            className="flex-1"
          />
          <Button type="submit" disabled={loading || !input.trim()} className="flex-1 md:flex-none">
            {loading ? <Stop size={18} /> : <Send size={18} />}
          </Button>
          <Button variant="outline" size="icon" onClick={() => {}} title="Anexar arquivo">
            <Paperclip size={18} />
          </Button>
        </form>
      </div>
    </div>
  )
}
