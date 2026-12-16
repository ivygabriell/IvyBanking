# Memória do projeto

A memória do projeto é o que a próxima sessão precisa saber para não recomeçar do zero. Guarde em `processo/memoria-do-projeto.md`. **Regra:** guarde o que não dá para descobrir lendo o código ou o histórico (decisões, preferências, pendências e aprendizados), e nunca dados sensíveis.

## O que guardar

| Tipo | Exemplos |
|---|---|
| **Quem é a pessoa e como trabalha** | Idioma das respostas, preferências de comunicação e como confirmar a interpretação do pedido |
| **Fluxo combinado** | Uma branch por mudança; enviar a branch antes de integrar; só a Lead integra; proteção da `main` ativa |
| **Decisões do projeto** | Público-alvo, estrutura aprovada, paleta, o que não pode mudar, o que ficou de fora e por quê |
| **Estado** | O que está integrado, o que está em andamento, o endereço do repositório, os comandos de teste |
| **Pendências** | Lista curta e viva, com a decisão que cada uma espera |
| **Aprendizados** | O que mudou no aceite ou na verificação do projeto após uma regressão |
| **Tarefas e retrabalho** | Por tarefa: a issue, a sessão (Builder #N, Designer), as passagens por cota, se houve retrabalho e por quê, e o consumo. É a medida do trabalho na Fase 9 |
| **Referências** | Onde estão a spec, o plano, o painel de tarefas e a referência estudada |

## O que NÃO guardar

- E-mail, telefone, tokens, chaves e senhas.
- O que já está no código ou no histórico do Git (estrutura de arquivos, quem mudou o quê).
- Detalhes que só valem para a conversa de hoje.

## Gabarito

```markdown
---
name: nome-curto-do-projeto
description: uma linha que diga para que serve esta memória
type: project
---

Estado (AAAA-MM-DD): o que está integrado e onde (repositório, branch principal, comandos de teste).

Decisões da pessoa: ...

Pendências (em aberto):
- ...

Tarefas (issue · trilha · sessão · passagens · retrabalho · consumo):
- #N · Padrão · Builder (API e dados) · nenhuma · sem retrabalho · consumo da sessão

**Why:** por que esta memória existe.
**How to apply:** como usar nas próximas sessões.
```

Mantenha **uma linha por memória** no índice (`MEMORY.md`), com um gancho que diga quando ela é relevante, e atualize ou apague memórias que ficaram erradas.

---

## Memória deste projeto

Estado (2026-12-16): Fase 0 concluída; Fase 1 pesquisada (`processo/achados-fase-1.md`). App de referência da pessoa: C6 Bank. Em Fase 2: `processo/requisitos.md` (R-01 a R-25) aprovado pela pessoa em 2026-12-16. Próximo: identidade e telas (Designer, Penpot; começa pelas referências da pessoa), e só então a spec.

Decisão da pessoa (Fase 1): investimentos saem da v1 e vão para a v2 (estão fora do escopo legal do BaaS). Vale sobre a lista da v1 abaixo.

Decisões da pessoa (Fase 0):
- Banco digital o mais real possível, público e, no destino, com dinheiro real; projeto de aprendizado feito para uso real.
- v1: conta, Pix, cartão, boletos, caixinhas, crédito e investimentos.
- App de celular para o cliente e painel web interno de operação.
- Stack: Java 21 + Spring Boot + PostgreSQL; app em React Native (Expo); painel em React.

Suposições da Lead, confirmadas pela pessoa:
- Dinheiro real via Banking as a Service. Tudo se constrói em sandbox; ligar o dinheiro real é etapa separada, com aprovação da pessoa, após CNPJ, contrato, KYC, LGPD e auditoria.
- Marcos: conta e Pix → boletos e caixinhas → cartão → crédito → investimentos (a ordem final se aprova nos requisitos).
- Nada pago por enquanto; qualquer custo vai antes à pessoa.
- Do zero: o Java de console antigo fica no histórico e não é reaproveitado.
- Sucesso: outra pessoa abre a conta e usa todas as funções sem ajuda, o saldo bate com o ledger e a pessoa dona sabe explicar por dentro.
- Fora da v1: licença própria no BCB, conta PJ, câmbio/conta internacional, cripto, seguros, web para o cliente.

Pendências (revisão do processo em 2026-12-16), na ordem:

Antes do design:
- [x] Versionar o processo no repositório público: autorizado pela pessoa em 2026-12-16. `.claude/settings.local.json` fica de fora (configuração da máquina).
- [x] Sessões em `claude-opus-5-5`: a pessoa trocou o modelo da Lead em 2026-12-16 (as Fases 0 e 1 e os requisitos foram feitos em Sonnet 5.5).
- [ ] Correções nos requisitos aprovados (passam pela pessoa): ninguém cria a senha de login (R-02/R-04); a análise de selfie do R-05 não tem fila nem tela no painel; o limite de aparelho não cadastrado do R-10 nunca dispara com a regra do R-04; o R-11 promete "como falar com a equipe" e não há canal.
- [ ] Commitar o reinício (Java antigo apagado e não commitado), por PR.
- [ ] Criar etiquetas `precisa-da-sua-aprovacao`, `lead-integra`, `tarefa`, `precisa-validação`, `bloqueada`.
- [ ] Penpot: pessoa abre o arquivo e conecta o plugin MCP (desconectado em 2026-12-16); preencher a linha `Telas:`.

Fase 2, em ordem:
- [ ] Referências da pessoa → identidade (portão) → nome do app (sem "banco"/"bank").
- [ ] Todas as telas, por sessão Designer no Orca (portão), registradas em `processo/telas/` por PR.
- [ ] Mapa de riscos `processo/seguranca.md` (inclui LGPD, LC 105, Circular 3.978, regras de crédito, não pesquisados na Fase 1).
- [ ] `CONSTRAINTS.md` com a pessoa (`constraint-driven-development`).
- [ ] `SPEC.md` (portão). Contrato da API aprovado antes de back e front em paralelo.

Fase 3 e antes do primeiro código:
- [ ] `tasks/plan.md` + uma issue por tarefa (portão).
- [ ] Adaptar `ci.yml` (hoje é modelo Node e passa sem testar nada) e os caminhos de `aprovacoes.json` à stack.
- [ ] Preencher "Comandos do projeto" no `DESENVOLVIMENTO.md`.
- [ ] Ambiente: só há JDK 26 instalado (stack pede 21); Docker estava parado.
- [ ] Proteção da `main` depois do primeiro CI verde, exigindo os dois checks.

Depois:
- [ ] README com `metodo:project-showcase` após a primeira entrega integrada.
- [ ] Auditoria `security-audit` antes da primeira publicação; publicação só com autorização.
- [ ] Fase 9: retrospectiva ao fim de cada marco grande.
