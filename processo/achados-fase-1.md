# Achados da Fase 1 · Referências e contexto

Data: 2026-12-16. Confiança: **lido** = página lida; **busca** = só resumo de busca ou fonte de terceiro; **inferência** = conclusão da Lead. Nada aqui é parecer jurídico; antes de ligar dinheiro real, conferir os textos oficiais com advogado.

## Regulação

| O quê | Achado | Confiança | Fonte |
|---|---|---|---|
| Escopo do BaaS | Lista fechada (art. 4º): contas de depósito, poupança, pré e pós-pagas; pagamentos por essas contas; credenciamento; crédito | lido (reprodução do texto, não o DOU) | [Res. Conjunta 16/2025](https://www.legisweb.com.br/legislacao/?id=487037) |
| Investimentos / CDB | **Fora da lista.** Fora de I a V não é BaaS nem pode ser ofertado como tal (art. 4º, §6º) | lido | idem |
| Caminho para investimentos reais | Parceria separada com corretora ou distribuidora autorizada | inferência | |
| Cartão | Emissão não é citada expressamente; entra via conta pré/pós-paga e depende do parceiro e de bandeira | lido + inferência | idem |
| Quem contrata | Só pessoa jurídica estabelecida no Brasil (art. 3º, III); para contas, um único prestador (art. 6º) | lido | idem |
| Transparência | O app identifica a instituição prestadora e avisa que a tomadora não é autorizada pelo BCB (arts. 8º e 14) | lido | idem |
| KYC / PLD | Responsabilidade da prestadora; a tomadora faz tarefas acessórias (art. 10) | lido | idem |
| Nome do produto | Sem autorização, não pode usar "banco", "bank" ou similares em nome, marca ou domínio | busca | [Res. Conjunta 17/2025, análise](https://log.law/2026/07/21/resolucao-conjunta-17-2025-fintech-termo-banco/) |
| Pix noturno | R$ 1.000 entre 20h (ou 22h) e 6h, pessoa física | busca em gov.br/bcb.gov.br | [gov.br](https://www.gov.br/pt-br/noticias/financas-impostos-e-gestao-publica/2021/08/pix-tera-novas-regras-para-aumentar-a-seguranca-dos-usuarios) |
| Pix em aparelho não cadastrado | R$ 200 por transação, R$ 1.000 por dia | busca em gov.br | [Procon-SC](https://www.procon.sc.gov.br/pix-ganha-novas-regras-em-novembro-veja-o-que-muda-e-saiba-seus-direitos/) |
| MED | Contestação de fraude em até 80 dias; bloqueio cautelar de até 72 h; rastreio além da 1ª conta | busca | idem |

Não pesquisado ainda: LGPD em detalhe, sigilo bancário (LC 105), Circular 3.978 (PLD), regras de crédito ao consumidor. Entram no mapa de riscos (Fase 2).

## Sandboxes

| Parceiro | Acesso | Cobre | Fonte |
|---|---|---|---|
| Asaas | Cadastro próprio; CNPJ não mencionado (CPF não confirmado) | Pix, boleto, subconta com restrições. Emissão de cartão, crédito e CDB: não informado | [docs](https://docs.asaas.com/docs/faq-sandbox) |
| Stark Bank | Cadastro próprio, "no need to contact us"; CNPJ não mencionado para o sandbox | Pix, boleto. Conta de cliente final, crédito e CDB: não informado | [docs](https://docs.starkbank.com/api) |
| Celcoin | Suporte pede CNPJ; cel_agents se diz autosserviço e gratuito | Docs: banking e payments. Blog afirma também cartão e crédito (não confirmado) | [docs](https://developers.celcoin.com.br/docs/sobre-o-cel_agents) |
| QI Tech | Exige CNPJ e e-mail ao time deles | Não verificado | [docs](https://docs.qitech.com.br/documentation/primeiros_passos/inicio) |

Nenhum cadastro foi feito nem testado. Preços de produção não levantados (dependem de contrato).

Recomendação de arquitetura (a confirmar na spec): ledger próprio e o parceiro atrás de uma interface, com um provedor simulado local desde o dia 1 e o sandbox real plugado por área.

## Referência: C6 Bank

O site c6bank.com.br recusou a leitura (403). O que segue vem da [App Store](https://apps.apple.com/br/app/c6-bank-cart%C3%A3o-conta-e-mais/id1463463143) (texto do próprio C6). Telas não foram vistas: pedir capturas à pessoa na etapa do Designer.

| Área | Observado |
|---|---|
| Entrada | Atalhos de Pix, boleto e cartão virtual já na tela de login |
| Pix | Limites visíveis no app, Pix Automático, Pix em lote |
| Extrato | Filtros de movimentações, parcelas antecipadas identificadas |
| Boletos | Central de Boletos com os próximos do vencimento e histórico dos pagos |
| Cartão | Virtual com copiar dados rápido; níveis Platinum, Black, Carbon; pontos e cashback |
| Investimentos | Renda fixa, renda variável, previdência, fundos, Tesouro |
| Segurança | Locais Seguros (endereços com raio) e Modo Pausa com reativação automática |
| Assistente | IA que faz Pix, paga boleto e analisa fatura por texto ou voz |

Não encontrado: passos de abertura de conta, caixinhas, Limite Garantido, empréstimo PF, telas de fatura.
