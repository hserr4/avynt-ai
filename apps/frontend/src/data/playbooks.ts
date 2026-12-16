import type { AgentMode } from '../types'

export interface AgentModeConfig {
  id: AgentMode
  label: string
  badge: string
  tagline: string
  systemPrompt: string
  accent: string
}

export const AGENT_MODES: AgentModeConfig[] = [
  {
    id: 'direct',
    label: 'Assistente Direto',
    badge: 'FreeLLMAPI',
    tagline: 'Respostas rápidas, análise de texto, e-mails executivos e síntese',
    systemPrompt:
      'Você é o AVYNT AI, assistente corporativo de alta precisão. Responda em português de forma clara, estruturada com Markdown, tabelas e passos acionáveis.',
    accent: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
  },
  {
    id: 'hermes',
    label: 'Hermes',
    badge: 'Memória & Contexto',
    tagline: 'Especialista em políticas internas, documentação, reuniões e continuidade',
    systemPrompt:
      'Você opera no modo Hermes (agente corporativo persistente). Estruture análises com memória de contexto, premissas claras, riscos, decisões recomendadas e próximos passos.',
    accent: 'text-violet-400 border-violet-500/30 bg-violet-500/10',
  },
  {
    id: 'ruflo',
    label: 'RuFlo',
    badge: 'Swarm Multiagente',
    tagline: 'Decompõe projetos complexos em frentes paralelas (Produto, Dados, Ops)',
    systemPrompt:
      'Você opera no modo RuFlo (orquestrador multiagente). Decomponha a solicitação em frentes especializadas (Estratégia, Execução Técnica, Riscos/Compliance e Cronograma) e consolide um plano executivo completo.',
    accent: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  },
  {
    id: 'openhands',
    label: 'OpenHands',
    badge: 'Engenharia & Dados',
    tagline: 'Gera scripts Python, SQL, planilhas estruturadas, HTML/dashboards e automações',
    systemPrompt:
      'Você opera no modo OpenHands (engenheiro de execução técnica). Entregue código completo, pronto para produção, bem documentado, com comandos de verificação e blocos de código formatados.',
    accent: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
  },
]

export interface CorporatePlaybook {
  id: string
  title: string
  category: string
  description: string
  agentMode: AgentMode
  prompt: string
  deliverable: string
}

export const CORPORATE_PLAYBOOKS: CorporatePlaybook[] = [
  {
    id: 'exec-report',
    title: 'Relatório Executivo & KPIs',
    category: 'Gestão',
    description: 'Transforme notas brutas em resumo executivo com riscos, métricas e plano de ação.',
    agentMode: 'hermes',
    deliverable: 'Documento estruturado + tabela',
    prompt:
      'Atue como analista executivo. Crie um modelo completo de Relatório Executivo Semanal com seções: Sumário Executivo, KPIs Principais (tabela Markdown com Meta vs Real), Principais Conquistas, Riscos & Bloqueios e Próximos Passos com responsáveis.',
  },
  {
    id: 'data-analysis',
    title: 'Análise de Planilha & Python',
    category: 'Dados',
    description: 'Gere script Python (pandas) e fórmulas Excel para auditar e resumir planilhas financeiras.',
    agentMode: 'openhands',
    deliverable: 'Script Python + checklist',
    prompt:
      'Crie um script Python usando pandas e openpyxl para ler uma planilha de despesas corporativas (colunas: data, departamento, categoria, valor, status), detectar anomalias/duplicidades, calcular totais por centro de custo e exportar um resumo executivo em Excel.',
  },
  {
    id: 'process-automation',
    title: 'Orquestração de Processo (Swarm)',
    category: 'Operações',
    description: 'Desenhe um fluxo multiagente com pontos de aprovação humana (HITL) e SLA.',
    agentMode: 'ruflo',
    deliverable: 'Arquitetura + matriz RACI',
    prompt:
      'Desenhe um fluxo de automação corporativa para triagem e aprovação de solicitações de compras/fornecedores usando múltiplos agentes especializados, incluindo regras de risco, pontos obrigatórios de aprovação humana (Human-in-the-Loop) e trilha de auditoria.',
  },
  {
    id: 'interactive-dashboard',
    title: 'Protótipo de Painel Web (HTML)',
    category: 'Produto',
    description: 'Crie um dashboard HTML interativo pronto para abrir no Studio de Artefatos.',
    agentMode: 'openhands',
    deliverable: 'HTML Preview no Studio',
    prompt:
      'Crie um arquivo HTML único e autossuficiente (com CSS moderno embutido) representando um mini-dashboard executivo de SLA de atendimento corporativo com 4 cards de KPI, barra de progresso e tabela de chamados críticos.',
  },
]
