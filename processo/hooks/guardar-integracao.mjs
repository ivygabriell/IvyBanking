#!/usr/bin/env node
// Hook PreToolUse do Claude Code (decisão 027 do método).
// Bloqueia merge e push fora da política de integração. Código 2 bloqueia a ação e devolve o motivo à sessão.
// Decisão 033: o merge também exige o registro das skills e das personas que a política pede.
import { NOME_REGISTRO, NOME_SKILLS, avaliarPr, conferirSkills, lerEntrada, lerRegistro } from './registro.mjs';
import { comandosSimples, mergesDoGh, problemaDePush } from './comandos.mjs';

// Só o código 2 bloqueia: um erro do próprio guarda também precisa recusar a ação.
process.on('uncaughtException', (e) => bloquear(`o guarda não conseguiu avaliar a ação (${e.message}).`));

const entrada = lerEntrada();
const ferramenta = String(entrada.tool_name || '');
const dados = entrada.tool_input || {};
const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd || process.cwd();

function bloquear(motivo) {
  process.stderr.write(`Política de integração: ${motivo}\n`);
  process.exit(2);
}

if (!ferramenta) bloquear('o guarda recebeu uma entrada que não consegue ler.');
if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(ferramenta)) {
  const alvo = String(dados.file_path || dados.notebook_path || '');
  if (alvo.includes(NOME_REGISTRO)) bloquear('o registro de aprovações só é escrito pelo hook, a partir da mensagem da pessoa.');
  if (alvo.includes(NOME_SKILLS)) bloquear('o registro de skills só é escrito pelo hook, quando a skill é carregada pela ferramenta Skill.');
  process.exit(0);
}
if (ferramenta !== 'Bash') process.exit(0);

const cmd = String(dados.command || '');
if (cmd.includes(NOME_REGISTRO)) bloquear('o registro de aprovações só é escrito pelo hook, a partir da mensagem da pessoa.');
if (cmd.includes(NOME_SKILLS)) bloquear('o registro de skills só é escrito pelo hook. Para ler, use node processo/scripts/skills-carregadas.mjs.');
if (/\baprovo\s+#\d+/i.test(cmd)) bloquear('só a pessoa escreve "aprovo #N". Nenhuma sessão passa essa frase adiante.');

const COM_VALOR = new Set(['--match-head-commit', '--subject', '-t', '--body', '-b', '--body-file', '-F', '--author-email', '-A', '--repo', '-R']);
const comandos = comandosSimples(cmd);
const push = problemaDePush(comandos, entrada.cwd || raiz);
if (push === 'forcado') bloquear('push forçado só com a confirmação explícita da pessoa, e quem roda é ela.');
if (push === 'main') bloquear('nada vai direto para a main. Abra um PR.');

const { merges, porApi, trazPr } = mergesDoGh(comandos);
if (porApi) bloquear('a API não integra, não escreve na main e não muda a proteção dela. Integre com gh pr merge N --merge --match-head-commit <SHA>; a proteção quem muda é a pessoa.');
if (trazPr) bloquear('este comando pode trazer código de fork para uma pasta com sessão, e os hooks rodam os arquivos da pasta. Leia com gh pr diff N; para uma branch do projeto, use git fetch e git switch.');
for (const tokens of merges) conferirMerge(tokens);
process.exit(0);

function conferirMerge(tokens) {
  const outroRepo = () => bloquear('integre pelo número do PR, na pasta do projeto, sem --repo nem URL: a política avalia o PR deste repositório.');
  if (tokens.some((t) => /^--admin\b/.test(t))) bloquear('--admin pula os checks obrigatórios. Tire a opção.');
  let pr = null;
  let sha = null;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.startsWith('--match-head-commit=')) { sha = t.split('=')[1]; continue; }
    if (/^(-R|--repo)/.test(t)) outroRepo();
    if (COM_VALOR.has(t)) { if (t === '--match-head-commit') sha = tokens[i + 1]; i++; continue; }
    if (t.startsWith('-')) continue;
    if (t.includes('://')) outroRepo();
    if (!pr) pr = (t.match(/(?:pull\/)?#?(\d+)\/?$/) || [])[1] || null;
  }
  if (!pr) bloquear('informe o número do PR: gh pr merge N --merge --match-head-commit <SHA>.');
  if (!tokens.includes('--merge')) bloquear('integre com commit de merge (--merge).');
  if (tokens.some((t) => /^(--delete-branch\b|-d$)/.test(t))) bloquear('a branch integrada fica no GitHub. Tire --delete-branch.');
  if (!sha || sha.length < 7) bloquear('informe o SHA verificado: --match-head-commit <SHA>.');

  const r = avaliarPr(raiz, pr);
  if (r.falha) bloquear(`não consegui avaliar o PR #${pr}: ${r.falha}`);
  if (r.erros.length) bloquear(`o PR #${pr} não segue a política:\n- ${r.erros.join('\n- ')}`);
  if (!r.sha || !r.sha.startsWith(sha)) bloquear(`o --match-head-commit (${sha}) não é o commit atual do PR #${pr} (${r.sha}). Verifique de novo antes de integrar.`);
  const { faltando } = conferirSkills(raiz, r, entrada.session_id || null);
  if (faltando.length) {
    const lista = faltando.map((f) => `- ${f.skill} (${f.origem})`).join('\n');
    bloquear(`o registro não mostra o que o PR #${pr} exige:\n${lista}\n`
      + `Cada skill é carregada pela ferramenta Skill, com o nome completo, na sessão que fez o trabalho (branch ${r.branch || '?'}); as da Lead, na sua sessão. `
      + `Cada persona é chamada com #${pr} no pedido. Confira com: node processo/scripts/skills-carregadas.mjs --pr ${pr}`);
  }
  if (r.requer_aprovacao) {
    const aprovado = lerRegistro(raiz).some((a) => a.pr === Number(pr) && a.sha === r.sha);
    if (!aprovado)
      bloquear(`o PR #${pr} precisa da aprovação da pessoa (${r.motivos.join(', ')}) para o commit ${r.sha.slice(0, 7)}. Mostre a ela o impacto e a evidência e peça que escreva, nesta sessão: aprovo #${pr}`);
  }
}
