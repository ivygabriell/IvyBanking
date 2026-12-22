# Requisitos · v1

Status: **aprovado pela pessoa em 2026-12-16** (lista R-01 a R-25, pesos, ordem e as cinco escolhas apresentadas: cartão só virtual com limite garantido; caixinhas sem rendimento; cadastro e empréstimo aprovados manualmente; um aparelho por cliente com trava de 24 h após recuperação; boleto só para pagar). Mensagem dela na sessão da Lead: "aprovados".
Ajustado em 2026-12-21, com sete mudanças listadas pela Lead e autorizadas pela pessoa ("prossiga"): senha de login no cadastro (R-02); fila de recuperação no painel (R-05); aparelho não cadastrado em modo restrito (R-04, R-10); atendimento (R-26, novo); recuperação e limite de erros da senha de transação (R-04, R-05); encerramento só sem pendências (R-25); efeito de cada tipo de bloqueio sobre o Pix recebido (R-08, R-11).
Base: `memoria-do-projeto.md` (Fase 0) e `achados-fase-1.md` (Fase 1). Referência de produto: C6 Bank.

Valem para todos os requisitos:
- Dinheiro é inteiro em centavos, nunca ponto flutuante. Todo movimento é um lançamento de partidas dobradas e imutável; correção é estorno.
- Toda operação que move dinheiro é idempotente: repetir o mesmo pedido não move de novo.
- Tudo roda contra provedor simulado ou sandbox. Ligar dinheiro real não faz parte destes requisitos.
- Objetivo: uma pessoa de fora usa a v1 sem ajuda. Sinais: conclui cada fluxo sozinha; o dinheiro nunca some nem duplica. Métricas: % de fluxos concluídos sem ajuda em teste com 5 pessoas; 0 divergências na conciliação.

| ID | Requisito | Valor | Esforço | Risco | Prioridade proposta |
|---|---|---|---|---|---|
| | **Marco 1 · Conta e Pix** | | | | |
| R-01 | Equipe entra no painel, com papéis e trilha de auditoria | alto | M | alto | 1 |
| R-02 | Pedir abertura de conta pelo app | alto | M | alto | 2 |
| R-03 | Aprovar ou recusar cadastro no painel | alto | P | alto | 3 |
| R-04 | Entrar no app em um aparelho cadastrado | alto | M | alto | 4 |
| R-05 | Recuperar o acesso | alto | M | alto | 5 |
| R-06 | Ver saldo e extrato | alto | M | médio | 6 |
| R-07 | Gerenciar chaves Pix | alto | P | médio | 7 |
| R-08 | Receber Pix | alto | M | alto | 8 |
| R-09 | Enviar Pix | alto | G | alto | 9 |
| R-10 | Ver e ajustar limites do Pix | alto | M | alto | 10 |
| R-26 | Falar com a equipe pelo app | alto | M | médio | 11 |
| R-11 | Bloquear e desbloquear uma conta no painel | alto | P | alto | 12 |
| R-12 | Resolver transações travadas no painel | alto | M | alto | 13 |
| R-13 | Contestar um Pix por fraude (MED) | médio | G | alto | 14 |
| R-14 | Locais Seguros | médio | M | alto | 15 |
| | **Marco 2 · Boletos e caixinhas** | | | | |
| R-15 | Pagar boleto | alto | M | alto | 16 |
| R-16 | Ver a central de boletos | médio | P | baixo | 17 |
| R-17 | Guardar e resgatar em caixinhas | médio | M | médio | 18 |
| | **Marco 3 · Cartão** | | | | |
| R-18 | Ativar cartão virtual com limite garantido | alto | G | alto | 19 |
| R-19 | Comprar com o cartão | alto | G | alto | 20 |
| R-20 | Controlar o cartão | alto | P | médio | 21 |
| R-21 | Ver e pagar a fatura | alto | G | alto | 22 |
| | **Marco 4 · Crédito** | | | | |
| R-22 | Simular e pedir empréstimo | médio | M | alto | 23 |
| R-23 | Analisar pedido de empréstimo no painel | médio | M | alto | 24 |
| R-24 | Pagar as parcelas do empréstimo | médio | G | alto | 25 |
| | **Fecha a v1** | | | | |
| R-25 | Encerrar a conta e exercer direitos da LGPD | alto | M | alto | 26 |

Esforço: P pequeno, M médio, G grande (no plano, G se divide em tarefas de até M).

---

# Marco 1 · Conta e Pix

## R-01 · Equipe entra no painel, com papéis e trilha de auditoria
- **Necessidade:** "preciso que só a equipe opere o banco por dentro, e saber quem fez o quê" (hipótese da Lead; confirma-se na aprovação).
- **História:** como operador, quero entrar no painel com segundo fator, para agir sobre contas de clientes com segurança.
- **Regras de negócio:** papéis admin e operador; só admin cria operadores; 2FA (TOTP) obrigatório; toda ação no painel grava autor, horário, alvo e motivo, sem edição posterior.
- **Casos de erro:** senha ou código errado → mensagem única, sem dizer qual; 5 falhas → bloqueio de 15 min; papel insuficiente → "sem permissão".
- **Critérios de sucesso:**
  - [ ] Sem TOTP válido, nenhuma rota do painel responde com dados.
  - [ ] Operador não consegue criar outro operador.
  - [ ] Cada ação de escrita no painel gera exatamente um registro de auditoria.
- **Dependências:** nenhuma.
- **Telas:** painel: login, equipe, auditoria.
- **Peso:** valor alto (tudo do painel depende); esforço M; risco alto (acesso privilegiado).
- **Premissas:** dois papéis bastam na v1; rever se surgir atendimento separado.
- **Prioridade proposta:** 1, é fundação.
- **Fora do escopo:** SSO, aprovação em dupla.

## R-02 · Pedir abertura de conta pelo app
- **Necessidade:** "quero abrir minha conta pelo celular, sem ir a lugar nenhum".
- **História:** como visitante, quero enviar meus dados, documento e selfie, para ter uma conta.
- **Regras de negócio:** pessoa física, 18 anos ou mais; uma conta por CPF; e-mail e celular confirmados por código; a pessoa cria a senha de login, com 8 caracteres ou mais e fora das senhas comuns; o KYC fica atrás da interface do provedor (simulado na v1); mostra termos, aviso de privacidade e a instituição prestadora.
- **Casos de erro:** CPF inválido → aponta o campo; CPF já cadastrado → oferece recuperar o acesso, sem revelar dados; menor de 18 → explica e encerra; senha fraca → diz o que falta; queda no meio → retoma da última etapa.
- **Critérios de sucesso:**
  - [ ] Cadastro completo termina em "em análise" e aparece na fila do painel.
  - [ ] Dois envios simultâneos com o mesmo CPF geram um único pedido.
  - [ ] Fechar o app na etapa 3 e reabrir volta à etapa 3.
- **Dependências:** nenhuma.
- **Telas:** boas-vindas, dados, criar senha, documento, selfie, termos, em análise.
- **Peso:** valor alto (porta de entrada); esforço M; risco alto (dados pessoais e biométricos).
- **Premissas:** na v1 não se usam documentos reais de ninguém; só massa fictícia.
- **Prioridade proposta:** 2.
- **Fora do escopo:** conta PJ, conta conjunta, menores.

## R-03 · Aprovar ou recusar cadastro no painel
- **Necessidade:** "preciso olhar quem está entrando antes de dar uma conta".
- **História:** como operador, quero decidir os pedidos pendentes, para barrar fraude.
- **Regras de negócio:** fila do mais antigo ao mais novo; recusa exige motivo; aprovação cria a conta com saldo zero; a pessoa é avisada do resultado.
- **Casos de erro:** dois operadores no mesmo pedido → vale a primeira decisão, o segundo vê que já foi decidido; recusa sem motivo → não salva.
- **Critérios de sucesso:**
  - [ ] Aprovar cria exatamente uma conta, com agência, número e saldo 0.
  - [ ] Duas aprovações concorrentes não criam duas contas.
- **Dependências:** R-01, R-02.
- **Telas:** painel: fila de cadastros, detalhe.
- **Peso:** valor alto; esforço P; risco alto (PLD).
- **Premissas:** análise manual serve ao volume inicial.
- **Prioridade proposta:** 3.
- **Fora do escopo:** aprovação automática por score.

## R-04 · Entrar no app em um aparelho cadastrado
- **Necessidade:** "quero entrar rápido, e que ninguém entre por mim".
- **História:** como cliente, quero entrar com senha ou biometria no meu aparelho, para acessar minha conta.
- **Regras de negócio:** primeiro acesso cadastra o aparelho com código de confirmação; biometria é opcional; sessão expira após 5 min sem uso; operações com dinheiro pedem a senha de transação. Só um aparelho fica cadastrado; outro aparelho, depois do código, entra em modo restrito: vê saldo e extrato e envia Pix no teto do R-10. Para virar o aparelho cadastrado, passa pela verificação do R-05 e substitui o anterior.
- **Casos de erro:** 5 senhas erradas → bloqueio temporário; 5 erros na senha de transação → ela é bloqueada, o app continua aberto para consulta e a recuperação segue o R-05; aparelho novo → exige confirmação e avisa o e-mail; sem rede → mensagem e tentar de novo.
- **Critérios de sucesso:**
  - [ ] Credencial correta em aparelho não cadastrado não dá acesso ao saldo antes da confirmação.
  - [ ] Após 5 min parado, a próxima chamada à API é recusada.
  - [ ] Aprovado o cadastro, a senha criada nele entra no app.
- **Dependências:** R-03.
- **Telas:** login, confirmar aparelho, criar senha de transação.
- **Peso:** valor alto; esforço M; risco alto (tomada de conta).
- **Premissas:** um aparelho cadastrado por cliente na v1; os outros só em modo restrito.
- **Prioridade proposta:** 4.
- **Fora do escopo:** login social.

## R-05 · Recuperar o acesso
- **Necessidade:** "troquei de celular ou esqueci a senha, e meu dinheiro está lá".
- **História:** como cliente, quero redefinir a senha de login, a de transação ou o aparelho, para voltar à minha conta.
- **Regras de negócio:** exige e-mail, celular e nova selfie; encerra as sessões antigas; após recuperar, envio de dinheiro fica travado por 24 h.
- **Casos de erro:** selfie não confere → entra na fila de recuperação do painel, onde um operador aprova ou recusa com motivo, e a pessoa é avisada; CPF inexistente → mesma resposta de um CPF existente.
- **Critérios de sucesso:**
  - [ ] Concluída a recuperação, o token do aparelho antigo deixa de funcionar.
  - [ ] Selfie que não confere aparece na fila do painel, e nada muda na conta antes da decisão.
- **Dependências:** R-01, R-04.
- **Telas:** esqueci o acesso, verificação, nova senha, em análise; painel: fila de recuperação.
- **Peso:** valor alto; esforço M; risco alto (é o caminho preferido do golpista).
- **Premissas:** 24 h de trava é aceitável; validar em teste com pessoas.
- **Prioridade proposta:** 5.
- **Fora do escopo:** conta de pessoa falecida, procuração.

## R-06 · Ver saldo e extrato
- **Necessidade:** "quero saber quanto tenho e para onde foi".
- **História:** como cliente, quero ver saldo e movimentações, para acompanhar meu dinheiro.
- **Regras de negócio:** saldo deriva do ledger; extrato paginado, com filtro por período, tipo e entrada/saída; cada item abre um comprovante; saldo pode ser ocultado.
- **Casos de erro:** conta sem movimento → estado vazio; falha ao carregar → erro com tentar de novo, nunca saldo 0.
- **Critérios de sucesso:**
  - [ ] O saldo exibido é igual à soma dos lançamentos da conta, ao centavo.
  - [ ] Com 10 mil lançamentos, a primeira página do extrato responde em menos de 500 ms localmente.
- **Dependências:** R-04.
- **Telas:** início, extrato, filtros, comprovante.
- **Peso:** valor alto; esforço M (inclui o ledger); risco médio.
- **Premissas:** nenhuma.
- **Prioridade proposta:** 6, o ledger nasce aqui.
- **Fora do escopo:** categorias de gasto, exportação OFX.

## R-07 · Gerenciar chaves Pix
- **Necessidade:** "quero que me paguem pelo meu celular ou uma chave".
- **História:** como cliente, quero criar e apagar chaves Pix, para receber.
- **Regras de negócio:** CPF, e-mail, celular ou aleatória; até 5 por conta; e-mail e celular só se confirmados.
- **Casos de erro:** chave já usada por outra conta → avisa que está em uso, sem dizer de quem; sexta chave → explica o limite.
- **Critérios de sucesso:**
  - [ ] Uma chave resolve para no máximo uma conta.
  - [ ] Chave apagada deixa de receber.
- **Dependências:** R-06.
- **Telas:** área Pix, minhas chaves, nova chave.
- **Peso:** valor alto; esforço P; risco médio.
- **Premissas:** diretório de chaves simulado na v1.
- **Prioridade proposta:** 7.
- **Fora do escopo:** portabilidade e reivindicação de chave.

## R-08 · Receber Pix
- **Necessidade:** "quero que o dinheiro caia e eu fique sabendo".
- **História:** como cliente, quero receber por chave ou QR code, para ser pago.
- **Regras de negócio:** crédito só após confirmação do provedor; identidade do evento é o identificador fim a fim do Pix; QR com ou sem valor; notificação no app.
- **Casos de erro:** webhook repetido → ignora; assinatura inválida → rejeita e registra; conta com bloqueio total → devolve; com bloqueio só de saída → credita (os bloqueios são entregues no R-11).
- **Critérios de sucesso:**
  - [ ] O mesmo webhook entregue 10 vezes em paralelo gera um crédito.
  - [ ] Webhook com assinatura inválida não altera nenhum saldo.
- **Dependências:** R-07.
- **Telas:** receber, QR code, comprovante.
- **Peso:** valor alto; esforço M; risco alto (crédito indevido).
- **Premissas:** o sandbox escolhido emite webhooks equivalentes.
- **Prioridade proposta:** 8, antes de enviar, porque é o que dá saldo.
- **Fora do escopo:** Pix cobrança com vencimento.

## R-09 · Enviar Pix
- **Necessidade:** "quero pagar alguém na hora, com certeza de que foi uma vez só".
- **História:** como cliente, quero enviar por chave, copia e cola ou QR, para pagar.
- **Regras de negócio:** mostra o nome do destinatário antes de confirmar; pede senha de transação; reserva o valor, envia e só então liquida; falha definitiva estorna; resposta desconhecida fica "em processamento" e nunca se reenvia às cegas.
- **Casos de erro:** saldo insuficiente → não sai; chave inexistente → avisa antes do valor; timeout do provedor → "em processamento"; recusado pelo destino → valor volta e a pessoa é avisada.
- **Critérios de sucesso:**
  - [ ] Dois toques em "confirmar" geram um Pix.
  - [ ] 100 envios concorrentes numa conta com saldo para 1 resultam em 1 aprovado e saldo nunca negativo.
  - [ ] Derrubar o serviço entre a reserva e a resposta do provedor não perde nem duplica o valor.
  - [ ] Depois do 5º erro na senha de transação, nem a senha certa envia dinheiro até a recuperação.
  - [ ] Pix tentado nas 24 h após uma recuperação de acesso (R-05) é recusado com o horário de liberação.
- **Dependências:** R-04, R-05, R-06, R-08.
- **Telas:** destinatário, valor, confirmação, senha, resultado.
- **Peso:** valor alto; esforço G; risco alto (o coração do sistema).
- **Premissas:** nenhuma.
- **Prioridade proposta:** 9.
- **Fora do escopo:** Pix agendado, Pix Automático, Pix em lote.

## R-10 · Ver e ajustar limites do Pix
- **Necessidade:** "se roubarem meu celular, não quero perder tudo".
- **História:** como cliente, quero ver e mudar meus limites, para controlar meu risco.
- **Regras de negócio:** noturno (20h ou 22h às 6h) padrão R$ 1.000; aparelho não cadastrado R$ 200 por transação e R$ 1.000 por dia; reduzir vale na hora, aumentar só após carência; fuso de Brasília. Conferir no texto oficial antes do dinheiro real.
- **Casos de erro:** acima do limite → mostra o limite, o usado e quando renova.
- **Critérios de sucesso:**
  - [ ] Com o padrão, Pix de R$ 1.000,01 às 23h é recusado.
  - [ ] Dois envios concorrentes que juntos passam do limite não passam os dois.
  - [ ] Pedido de aumento não vale antes do fim da carência.
  - [ ] Em modo restrito, Pix de R$ 200,01 é recusado, e o total do dia não passa de R$ 1.000.
- **Dependências:** R-09.
- **Telas:** meus limites, editar limite.
- **Peso:** valor alto (regulatório); esforço M; risco alto.
- **Premissas:** aparelho não cadastrado é o que está em modo restrito (R-04).
- **Prioridade proposta:** 10.
- **Fora do escopo:** limite por contato.

## R-26 · Falar com a equipe pelo app
- **Necessidade:** "minha conta travou e não tem ninguém para me explicar".
- **História:** como cliente, quero mandar uma mensagem à equipe e ler a resposta, para resolver um problema.
- **Regras de negócio:** conversas por assunto, no app e no painel; funciona com a conta bloqueada; toda resposta registra quem respondeu; o app avisa quando chega resposta e lembra que a equipe nunca pede senha.
- **Casos de erro:** sem rede → guarda o texto e oferece tentar de novo; mensagem vazia → não envia; quem não consegue entrar no app → usa a recuperação (R-05).
- **Critérios de sucesso:**
  - [ ] Mensagem enviada aparece na fila do painel, e a resposta aparece no app.
  - [ ] Um cliente nunca vê a conversa de outro.
- **Dependências:** R-01, R-04.
- **Telas:** ajuda, conversa; painel: atendimentos.
- **Peso:** valor alto (sem ele, conta bloqueada não tem saída); esforço M; risco médio (dados pessoais na conversa).
- **Premissas:** sem prazo de resposta garantido na v1.
- **Prioridade proposta:** 11, antes do bloqueio de conta, que depende dele.
- **Fora do escopo:** chat ao vivo, robô, anexos, telefone.

## R-11 · Bloquear e desbloquear uma conta no painel
- **Necessidade:** "se algo está errado com uma conta, preciso parar o dinheiro agora".
- **História:** como operador, quero bloquear uma conta, para conter fraude.
- **Regras de negócio:** bloqueio de saída (recebe, não envia) ou total (não envia, e o que chega é devolvido); exige motivo; o cliente vê que está bloqueada e fala com a equipe pelo R-26.
- **Casos de erro:** bloqueio durante um Pix em processamento → o Pix em curso se resolve, novos são recusados.
- **Critérios de sucesso:**
  - [ ] Após o bloqueio, nenhuma nova saída é aceita.
  - [ ] Pix recebido é creditado no bloqueio de saída e devolvido no total.
  - [ ] Bloqueio e desbloqueio aparecem na auditoria com autor e motivo.
  - [ ] Cliente com bloqueio total consegue enviar e ler mensagens (R-26).
- **Dependências:** R-01, R-08, R-09, R-26.
- **Telas:** painel: conta do cliente; app: conta bloqueada.
- **Peso:** valor alto; esforço P; risco alto.
- **Premissas:** nenhuma.
- **Prioridade proposta:** 12.
- **Fora do escopo:** bloqueio judicial (Sisbajud).

## R-12 · Resolver transações travadas no painel
- **Necessidade:** "quando o parceiro não responde, alguém precisa descobrir onde está o dinheiro".
- **História:** como operador, quero ver o que está pendente e o que não bate com o provedor, para resolver.
- **Regras de negócio:** conciliação compara ledger e provedor; pendente há mais de 15 min entra na fila; resolver é consultar de novo ou estornar, nunca editar saldo.
- **Casos de erro:** provedor fora do ar → item continua na fila; divergência de valor → alerta.
- **Critérios de sucesso:**
  - [ ] Uma divergência plantada no simulador aparece na fila.
  - [ ] Não existe ação no painel que altere saldo sem lançamento.
- **Dependências:** R-01, R-09.
- **Telas:** painel: pendências, conciliação.
- **Peso:** valor alto; esforço M; risco alto.
- **Premissas:** nenhuma.
- **Prioridade proposta:** 13.
- **Fora do escopo:** resolução automática.

## R-13 · Contestar um Pix por fraude (MED)
- **Necessidade:** "caí num golpe e quero tentar reaver meu dinheiro".
- **História:** como cliente, quero contestar um Pix a partir do comprovante, para pedir a devolução.
- **Regras de negócio:** até 80 dias do Pix; a conta recebedora pode ter o valor bloqueado cautelarmente por até 72 h; devolução total ou parcial conforme o saldo encontrado. Conferir no texto oficial antes do dinheiro real.
- **Casos de erro:** fora do prazo → explica; já contestado → mostra o andamento.
- **Critérios de sucesso:**
  - [ ] Contestação no dia 81 é recusada.
  - [ ] Devolução parcial nunca excede o valor do Pix original.
- **Dependências:** R-09, R-11, R-12.
- **Telas:** contestar, andamento; painel: contestações.
- **Peso:** valor médio; esforço G; risco alto.
- **Premissas:** o fluxo com o BCB é simulado na v1.
- **Prioridade proposta:** 14.
- **Fora do escopo:** rastreio entre instituições reais.

## R-14 · Locais Seguros
- **Necessidade:** "na rua quero poder mexer com pouco dinheiro; em casa, com tudo" (inspirado no C6).
- **História:** como cliente, quero cadastrar endereços seguros, para restringir o app fora deles.
- **Regras de negócio:** opcional; endereços com raio; fora deles vale um teto de envio escolhido pela pessoa; pausa temporária com reativação automática; cadastrar local novo só de dentro de um local seguro ou com selfie.
- **Casos de erro:** localização negada ou indisponível com o recurso ligado → vale o teto de fora.
- **Critérios de sucesso:**
  - [ ] Fora dos locais, envio acima do teto é recusado.
  - [ ] Ao fim da pausa, a proteção volta sem ação da pessoa.
- **Dependências:** R-10.
- **Telas:** locais seguros, novo local, pausa.
- **Peso:** valor médio; esforço M; risco alto (localização é dado pessoal e pode ser falsificada).
- **Premissas:** é barreira extra, não controle único.
- **Prioridade proposta:** 15.
- **Fora do escopo:** detecção por Wi-Fi.

# Marco 2 · Boletos e caixinhas

## R-15 · Pagar boleto
- **Necessidade:** "quero pagar minhas contas por aqui".
- **História:** como cliente, quero escanear ou colar a linha digitável, para pagar um boleto.
- **Regras de negócio:** mostra beneficiário, valor, juros e vencimento antes da senha; mesmas garantias de reserva e liquidação de R-09.
- **Casos de erro:** linha inválida → aponta; já pago → não paga de novo; saldo insuficiente → não sai; câmera negada → oferece colar.
- **Critérios de sucesso:**
  - [ ] O mesmo boleto enviado duas vezes em paralelo é pago uma vez.
  - [ ] Linha com dígito verificador errado é recusada antes de chamar o provedor.
- **Dependências:** R-09, R-12.
- **Telas:** escanear, conferir, resultado.
- **Peso:** valor alto; esforço M; risco alto.
- **Premissas:** consulta de boleto coberta pelo simulador e por Asaas ou Stark Bank.
- **Prioridade proposta:** 16.
- **Fora do escopo:** emitir boleto, débito automático.

## R-16 · Ver a central de boletos
- **Necessidade:** "não quero pagar conta atrasada por esquecer" (inspirado no C6).
- **História:** como cliente, quero ver o que vence e o que já paguei, para me organizar.
- **Regras de negócio:** boletos salvos pela pessoa, por vencimento; aviso 1 dia antes; histórico dos pagos.
- **Casos de erro:** nenhum boleto → estado vazio; notificação negada → o aviso aparece só no app.
- **Critérios de sucesso:**
  - [ ] Boleto pago sai de "a vencer" e entra em "pagos".
- **Dependências:** R-15.
- **Telas:** central de boletos.
- **Peso:** valor médio; esforço P; risco baixo.
- **Premissas:** sem DDA na v1; a pessoa salva o boleto.
- **Prioridade proposta:** 17.
- **Fora do escopo:** DDA.

## R-17 · Guardar e resgatar em caixinhas
- **Necessidade:** "quero separar dinheiro para um objetivo sem gastar sem querer".
- **História:** como cliente, quero criar caixinhas, para juntar por objetivo.
- **Regras de negócio:** nome e meta opcional; guardar e resgatar na hora, como lançamento entre saldos da mesma pessoa; sem rendimento na v1.
- **Casos de erro:** guardar mais que o saldo → não sai; apagar caixinha com dinheiro → oferece resgatar antes.
- **Critérios de sucesso:**
  - [ ] Saldo disponível + soma das caixinhas não muda ao guardar ou resgatar.
  - [ ] Valor em caixinha não pode ser usado em um Pix.
- **Dependências:** R-06.
- **Telas:** caixinhas, nova, detalhe.
- **Peso:** valor médio; esforço M; risco médio.
- **Premissas:** rendimento é investimento, fica para a v2.
- **Prioridade proposta:** 18.
- **Fora do escopo:** rendimento, caixinha compartilhada.

# Marco 3 · Cartão

## R-18 · Ativar cartão virtual com limite garantido
- **Necessidade:** "quero um cartão de crédito mesmo sem histórico".
- **História:** como cliente, quero reservar dinheiro como garantia, para ter um cartão com esse limite.
- **Regras de negócio:** limite = valor dado em garantia; garantia sai do saldo disponível; só se libera a parte sem fatura em aberto; dados do cartão só após a senha.
- **Casos de erro:** saldo insuficiente → explica; resgatar garantia em uso → mostra quanto está preso e por quê.
- **Critérios de sucesso:**
  - [ ] Dar R$ 500 em garantia cria limite de R$ 500 e reduz o disponível em R$ 500.
  - [ ] O número completo do cartão nunca é gravado no nosso banco de dados (só token do provedor).
- **Dependências:** R-17.
- **Telas:** cartão: ativar, garantia, dados.
- **Peso:** valor alto; esforço G; risco alto (PCI).
- **Premissas:** emissão simulada na v1; limite garantido permite ter cartão antes da análise de crédito.
- **Prioridade proposta:** 19.
- **Fora do escopo:** cartão físico, débito, adicional, pontos.

## R-19 · Comprar com o cartão
- **Necessidade:** "quero comprar e ver a compra na hora".
- **História:** como cliente, quero que minhas compras sejam autorizadas dentro do limite, para usar o cartão.
- **Regras de negócio:** autorização reserva limite; captura confirma; cancelamento libera; à vista na v1; notificação a cada compra.
- **Casos de erro:** sem limite → nega com motivo no app; cartão bloqueado → nega; evento repetido → ignora.
- **Critérios de sucesso:**
  - [ ] Autorizações concorrentes nunca somam mais que o limite.
  - [ ] Cancelar uma autorização devolve exatamente o limite reservado.
- **Dependências:** R-18.
- **Telas:** compras do cartão, detalhe.
- **Peso:** valor alto; esforço G; risco alto.
- **Premissas:** compras geradas por um simulador de adquirente.
- **Prioridade proposta:** 20.
- **Fora do escopo:** parcelamento, moeda estrangeira, chargeback.

## R-20 · Controlar o cartão
- **Necessidade:** "se eu desconfiar de algo, quero travar o cartão sozinho".
- **História:** como cliente, quero bloquear, desbloquear e cancelar o cartão, para me proteger.
- **Regras de negócio:** bloqueio é imediato e reversível; cancelamento é definitivo e pede senha.
- **Casos de erro:** cancelar com fatura em aberto → a fatura continua devida e a garantia presa.
- **Critérios de sucesso:**
  - [ ] Compra tentada após o bloqueio é negada.
- **Dependências:** R-19.
- **Telas:** controles do cartão.
- **Peso:** valor alto; esforço P; risco médio.
- **Premissas:** nenhuma.
- **Prioridade proposta:** 21.
- **Fora do escopo:** limite por categoria.

## R-21 · Ver e pagar a fatura
- **Necessidade:** "quero saber quanto devo e pagar sem susto".
- **História:** como cliente, quero ver e pagar minha fatura, para liberar o limite.
- **Regras de negócio:** fechamento mensal; pagamento total ou parcial com o saldo da conta; pagar libera limite; atraso gera multa e juros com taxa mostrada antes.
- **Casos de erro:** saldo insuficiente → oferece parcial; vencida → mostra valor atualizado; pagar acima do devido → não aceita.
- **Critérios de sucesso:**
  - [ ] A fatura fechada é igual à soma das compras capturadas no ciclo, ao centavo.
  - [ ] O fechamento rodado duas vezes gera uma fatura.
- **Dependências:** R-19.
- **Telas:** fatura, pagar, faturas anteriores.
- **Peso:** valor alto; esforço G; risco alto.
- **Premissas:** regras de multa, juros e teto do rotativo se conferem na spec.
- **Prioridade proposta:** 22.
- **Fora do escopo:** parcelamento da fatura.

# Marco 4 · Crédito

## R-22 · Simular e pedir empréstimo
- **Necessidade:** "quero saber quanto vai me custar antes de pegar dinheiro emprestado".
- **História:** como cliente, quero simular e pedir um empréstimo pessoal, para decidir informado.
- **Regras de negócio:** mostra CET, taxa, parcelas e total a pagar antes do pedido; um pedido em análise por vez; a proposta tem validade.
- **Casos de erro:** fora dos limites do produto → mostra a faixa; pedido já em análise → mostra o andamento.
- **Critérios de sucesso:**
  - [ ] A soma das parcelas exibidas é igual ao total a pagar, ao centavo.
  - [ ] Nenhum pedido é enviado sem o CET ter sido exibido.
- **Dependências:** R-06.
- **Telas:** simular, proposta, em análise.
- **Peso:** valor médio; esforço M; risco alto (crédito ao consumidor).
- **Premissas:** produto único, parcelas fixas (Price).
- **Prioridade proposta:** 23.
- **Fora do escopo:** consignado, cheque especial, portabilidade.

## R-23 · Analisar pedido de empréstimo no painel
- **Necessidade:** "não quero emprestar para quem não vai conseguir pagar".
- **História:** como operador, quero aprovar ou recusar pedidos, para controlar o risco.
- **Regras de negócio:** decisão manual com score simulado à vista; recusa exige motivo; aprovação mais aceite da pessoa desembolsa na conta.
- **Casos de erro:** proposta vencida → não desembolsa; conta bloqueada → não desembolsa.
- **Critérios de sucesso:**
  - [ ] Desembolso acontece uma vez, mesmo com aceite repetido.
- **Dependências:** R-01, R-22.
- **Telas:** painel: fila de crédito; app: aceitar contrato.
- **Peso:** valor médio; esforço M; risco alto.
- **Premissas:** quem concede é a instituição parceira; nós operamos o fluxo.
- **Prioridade proposta:** 24.
- **Fora do escopo:** motor de score próprio, consulta ao SCR.

## R-24 · Pagar as parcelas do empréstimo
- **Necessidade:** "quero acompanhar e quitar o que devo".
- **História:** como cliente, quero pagar parcelas ou antecipar, para quitar o empréstimo.
- **Regras de negócio:** pagamento com o saldo da conta; antecipação abate juros proporcionalmente; atraso gera multa e juros.
- **Casos de erro:** saldo insuficiente → não paga e avisa; parcela já paga → não cobra de novo.
- **Critérios de sucesso:**
  - [ ] Quitar todas as parcelas zera o saldo devedor, ao centavo.
  - [ ] O valor de antecipação exibido é o valor cobrado.
- **Dependências:** R-23.
- **Telas:** meu empréstimo, parcela, antecipar.
- **Peso:** valor médio; esforço G; risco alto.
- **Premissas:** nenhuma.
- **Prioridade proposta:** 25.
- **Fora do escopo:** renegociação.

# Fecha a v1

## R-25 · Encerrar a conta e exercer direitos da LGPD
- **Necessidade:** "se eu quiser ir embora, quero levar meu dinheiro e saber o que fazem com meus dados".
- **História:** como cliente, quero encerrar a conta e baixar ou corrigir meus dados, para ter controle.
- **Regras de negócio:** só encerra com saldo zero, sem dívida, sem operação em processamento e sem contestação ou bloqueio cautelar em aberto; registros com guarda legal são retidos e o restante é apagado ou anonimizado; exportação dos próprios dados pelo app.
- **Casos de erro:** há saldo, fatura, empréstimo, operação em processamento ou contestação → lista o que falta resolver.
- **Critérios de sucesso:**
  - [ ] Conta com R$ 0,01 não encerra.
  - [ ] Conta com saldo zero e um Pix em processamento não encerra.
  - [ ] Após encerrar, o login falha e o ledger continua íntegro.
- **Dependências:** R-13, R-17, R-21, R-24.
- **Telas:** meus dados, encerrar conta.
- **Peso:** valor alto (obrigação legal); esforço M; risco alto (exclusão de dados).
- **Premissas:** prazos de guarda se definem no mapa de riscos.
- **Prioridade proposta:** 26, depende de conhecer todas as dívidas possíveis.
- **Fora do escopo:** portabilidade de salário.
