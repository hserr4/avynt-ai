# Testes de Integração

Testes que validam a comunicação entre componentes:

1. **FreeLLMAPI** — saúde, listagem de modelos, chamada real
2. **Hermes** — tarefa com contexto e recuperação de memória
3. **RuFlo** — planejamento, delegação, consolidação
4. **OpenHands** — criar arquivo, criar script, executar, corrigir erro
5. **Integração completa** — tarefa representativa (planilha financeira)

## Teste de integração completa

Solicitação: "Crie uma planilha financeira com receitas, despesas, saldo mensal, fórmulas automáticas, indicadores e um gráfico de evolução. Salve o arquivo final."

Fluxo esperado:
1. Registro da tarefa no backend
2. Planejamento/delegação pelo RuFlo
3. Contexto pelo Hermes
4. Modelo via FreeLLMAPI
5. Execução pelo OpenHands (arquivo XLSX real)
6. Recuperação e registro do resultado
