import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/services/api'
import { Shield, Users, Settings, Activity, FileText } from 'lucide-react'

export default function AdminPage() {
  const [users, setUsers] = useState([])
  const [audit, setAudit] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.getUsers().catch(() => []),
      api.getAudit().catch(() => []),
    ]).then(([usersData, auditData]) => {
      setUsers(Array.isArray(usersData) ? usersData : [])
      setAudit(Array.isArray(auditData) ? auditData : [])
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-avynt-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Administração</h1>
        <p className="text-muted-foreground">Gerencie usuários, configurações e auditoria</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="dark:bg-gray-800">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-medium">Usuários</CardTitle>
              <p className="text-xs text-muted-foreground">Gerenciamento de acesso</p>
            </div>
            <Shield className="w-6 h-6 text-avynt-600" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {users.length > 0 ? (
                users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-2 border-b border-border/50">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs">
                        {u.name?.[0] || u.email?.[0] || 'U'}
                      </div>
                      <div>
                        <p className="text-xs font-medium">{u.email}</p>
                        <p className="text-[10px] text-muted-foreground">{u.role}</p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                      {u.role}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground text-center py-4">Nenhum usuário cadastrado</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800 col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-medium">Log de Auditoria</CardTitle>
              <p className="text-xs text-muted-foreground">Atividades recentes do sistema</p>
            </div>
            <Activity className="w-6 h-6 text-avynt-600" />
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left pb-2 text-muted-foreground">Ação</th>
                    <th className="text-left pb-2 text-muted-foreground">Recurso</th>
                    <th className="text-left pb-2 text-muted-foreground">Usuário</th>
                    <th className="text-left pb-2 text-muted-foreground">Data</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.length > 0 ? (
                    audit.map((log) => (
                      <tr key={log.id} className="border-b border-border/50 hover:bg-gray-50/50">
                        <td className="py-2 font-medium">{log.action}</td>
                        <td className="py-2">{log.resource || '-'}</td>
                        <td className="py-2">{log.email || 'Sistema'}</td>
                        <td className="py-2 text-xs text-muted-foreground">
                          {new Date(log.created_at).toLocaleString('pt-BR')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="py-4 text-center text-xs text-muted-foreground">
                        Nenhum registro de auditoria
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Configurações de Segurança</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Autenticação JWT</span>
                <span className="text-xs text-emerald-500">Ativo</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Controle de Acesso por Função</span>
                <span className="text-xs text-emerald-500">Ativo</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Log de Auditoria</span>
                <span className="text-xs text-emerald-500">Ativo</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Rate Limiting</span>
                <span className="text-xs text-yellow-500">Em desenvolvimento</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Status dos Serviços</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Orchestrator API</span>
                <span className="text-xs text-emerald-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Online
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">FreeLLMAPI</span>
                <span className="text-xs text-emerald-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Online
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Hermes</span>
                <span className="text-xs text-emerald-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Online
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">RuFlo</span>
                <span className="text-xs text-emerald-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Online
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">OpenHands</span>
                <span className="text-xs text-yellow-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-yellow-500"></span> Configurando
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
