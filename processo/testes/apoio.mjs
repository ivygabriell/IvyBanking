// Rode os testes com: node --test processo/testes/*.test.mjs (os arquivos rodam em paralelo)
// Apoio dos testes do processo: um projeto descartável com o seu próprio Git e um gh falso.
// Nada aqui toca o repositório real nem os registros de aprovações e de skills dele.
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after } from 'node:test';
import { fileURLToPath } from 'node:url';

const PROCESSO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SHA = 'a'.repeat(40);

// Dentro de um hook do Git, GIT_DIR e companhia apontam para o repositório real. Sem tirar essas variáveis,
// o git init e o commit dos testes cairiam nele.
export const AMBIENTE = Object.fromEntries(Object.entries(process.env).filter(([nome]) => !nome.startsWith('GIT_')));

// A frase é montada aqui para que nenhum comando de sessão precise contê-la.
export const frase = (pr) => `aprovo #${pr}`;

// A forma que o Claude Code usa para textos longos: "$(cat <<'EOF' ... EOF)"
export const comHeredoc = (texto) => `"$(cat <<'EOF'\n${texto}\nEOF\n)"`;

export function git(dir, ...args) {
  const r = spawnSync('git', ['-c', 'user.name=Teste', '-c', 'user.email=teste@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8', env: AMBIENTE });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

export function criarProjeto({ branch = 'main', pr = {}, arquivos = ['README.md'], total } = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'processo-teste-')));
  const raiz = join(base, 'projeto');
  mkdirSync(raiz);
  for (const pasta of ['agentes', 'hooks', 'scripts']) cpSync(join(PROCESSO, pasta), join(raiz, 'processo', pasta), { recursive: true });
  cpSync(join(PROCESSO, 'aprovacoes.json'), join(raiz, 'processo', 'aprovacoes.json'));
  git(raiz, 'init', '-q', '-b', 'main');
  git(raiz, 'add', '.');
  git(raiz, 'commit', '-q', '-m', 'base');
  if (branch !== 'main') git(raiz, 'switch', '-q', '-c', branch);

  const lista = arquivos.map((a) => (typeof a === 'string' ? { filename: a } : a));
  const dados = {
    view: {
      number: 7, headRefOid: SHA, headRefName: 'feat/x', additions: 10, deletions: 0,
      body: '**Sua aprovação:** não precisa. Teste.\n\nImpacto e motivo: Básico\n\nPapel: designer\n',
      labels: [{ name: 'lead-integra' }],
      // Como o gh de verdade: a lista de files para em 100, e changedFiles traz o total.
      files: lista.slice(0, 100).map((a) => ({ path: a.filename })),
      changedFiles: total ?? lista.length,
      ...pr,
    },
    arquivos: lista,
  };
  writeFileSync(join(base, 'dados.json'), JSON.stringify(dados));
  const gh = join(base, 'gh');
  writeFileSync(gh, `#!/usr/bin/env node
const d = JSON.parse(require('node:fs').readFileSync(${JSON.stringify(join(base, 'dados.json'))}, 'utf8'));
const pedido = process.argv.slice(2).join(' ');
if (process.argv[2] === 'pr') console.log(JSON.stringify(d.view));
else if (!/--paginate/.test(pedido) || !/previous_filename/.test(pedido)) { console.error('consulta incompleta'); process.exit(1); }
else for (const a of d.arquivos) console.log(JSON.stringify({ nome: a.filename, anterior: a.previous_filename ?? null }));
`);
  chmodSync(gh, 0o755);

  const env = { ...AMBIENTE, CLAUDE_PROJECT_DIR: raiz, POLITICA_GH: gh };
  const node = (caminho, { args = [], entrada = '' } = {}) => {
    const r = spawnSync(process.execPath, [join(raiz, 'processo', caminho), ...args], { cwd: raiz, encoding: 'utf8', env, input: entrada, timeout: 20000 });
    return { codigo: r.status, saida: r.stdout, erro: r.stderr };
  };
  const registrar = (tool_name, tool_input, extra = {}) =>
    node('hooks/registrar-skill.mjs', { entrada: JSON.stringify({ tool_name, tool_input, cwd: raiz, session_id: 's', ...extra }) });
  const politica = (...args) => node('scripts/politica-de-integracao.mjs', { args });
  return {
    base, raiz, politica,
    carregarSkill: (skill, extra) => registrar('Skill', { skill }, extra),
    chamarPersona: (nome, prompt) => registrar('Agent', { subagent_type: nome, prompt }),
    // Carrega, pelo hook de verdade, as skills que a política exige do PR 7
    carregarSkillsExigidas() {
      const r = JSON.parse(politica('--pr', '7').saida);
      for (const skill of new Set([...r.skills_exigidas, ...r.skills_da_lead].map((s) => s.skill))) registrar('Skill', { skill });
    },
    mudarPr: (mudanca) => writeFileSync(join(base, 'dados.json'), JSON.stringify({ ...dados, view: { ...dados.view, ...mudanca } })),
    comando: (command) => node('hooks/guardar-integracao.mjs', { entrada: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: raiz, session_id: 's' }) }),
    entradaCrua: (entrada) => node('hooks/guardar-integracao.mjs', { entrada }),
    mensagem: (prompt) => node('hooks/registrar-aprovacao.mjs', { entrada: JSON.stringify({ prompt, cwd: raiz }) }),
    aprovacoes: () => {
      const f = join(raiz, '.git', 'aprovacoes-registradas.json');
      return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [];
    },
    apagar: () => rmSync(base, { recursive: true, force: true }),
  };
}

// O projeto descartável de um teste, apagado quando ele termina
export function projeto(t, opcoes) {
  const p = criarProjeto(opcoes);
  t.after(p.apagar);
  return p;
}

// Um projeto só para o arquivo inteiro, para os casos que apenas leem: criar um por caso deixava a suíte lenta
export function projetoComum(opcoes) {
  let p;
  after(() => p?.apagar());
  return () => (p ??= criarProjeto(opcoes));
}
