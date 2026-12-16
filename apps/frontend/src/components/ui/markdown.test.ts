import { describe, it, expect } from 'vitest'
import { extractCodeBlocks } from './markdown'
import { AGENT_MODES, CORPORATE_PLAYBOOKS } from '../../data/playbooks'

describe('extractCodeBlocks', () => {
  it('extracts typed code blocks for Artifact Studio', () => {
    const md = [
      'Aqui está a análise:',
      '```python\nimport pandas as pd\nprint(pd.__version__)\n```',
      'E o painel:',
      '```html\n<div><h1>KPI</h1></div>\n```',
    ].join('\n\n')

    const blocks = extractCodeBlocks(md)
    expect(blocks).toHaveLength(2)
    expect(blocks[0].language).toBe('python')
    expect(blocks[0].code).toContain('import pandas as pd')
    expect(blocks[1].language).toBe('html')
    expect(blocks[1].title).toContain('HTML')
  })
})

describe('corporate playbooks and agent modes', () => {
  it('maps every playbook to a valid agent mode', () => {
    const validIds = new Set(AGENT_MODES.map((m) => m.id))
    for (const pb of CORPORATE_PLAYBOOKS) {
      expect(validIds.has(pb.agentMode)).toBe(true)
      expect(pb.prompt.length).toBeGreaterThan(20)
    }
  })
})
