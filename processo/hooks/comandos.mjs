// Lê um comando de shell e diz o que ele faria com git push e gh, sem executar nada.
// É um leitor aproximado: evita engano comum (git -C, aspas, refspec), não quem contorne de propósito.
// A barreira de verdade da main é a proteção da branch no GitHub.
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';

const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash']);
const PREFIXOS = new Set(['sudo', 'command', 'env', 'time', 'nohup', 'exec', 'then', 'do', 'else', '!']);
const PRINCIPAL = /^(main|master)$/;

// O corpo de um heredoc é dado, não comando, a não ser quando alimenta um shell.
function separarHeredocs(texto) {
  const linhas = texto.split('\n');
  const fora = [];
  const deShell = [];
  for (let i = 0; i < linhas.length; i++) {
    fora.push(linhas[i]);
    for (const [, tira, fim] of linhas[i].matchAll(/<<(-?)\s*['"\\]?([A-Za-z_]\w*)['"]?/g)) {
      const alimentaShell = /(^|[\s;&|(/])(ba|z|da)?sh\b/.test(linhas[i]);
      const corpo = [];
      const eFim = (l) => (tira ? l.replace(/^\t+/, '') : l) === fim;
      while (i + 1 < linhas.length && !eFim(linhas[i + 1])) corpo.push(linhas[++i]);
      i++;
      if (alimentaShell) deShell.push(corpo.join('\n'));
    }
  }
  return { comando: fora.join('\n'), deShell };
}

// Devolve uma lista de comandos simples, cada um como lista de palavras, ou null se uma aspa não fecha.
function palavras(texto, comAspas = true) {
  const comandos = [];
  let atual = [];
  let palavra = null;
  const fecharPalavra = () => { if (palavra !== null) { atual.push(palavra); palavra = null; } };
  const fecharComando = () => { fecharPalavra(); if (atual.length) comandos.push(atual); atual = []; };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === '\\' && i + 1 < texto.length) { palavra = (palavra ?? '') + texto[++i]; continue; }
    if (comAspas && (c === "'" || c === '"')) {
      let j = i + 1;
      let dentro = '';
      while (j < texto.length && texto[j] !== c) {
        if (c === '"' && texto[j] === '\\' && j + 1 < texto.length) j++;
        dentro += texto[j++];
      }
      if (j >= texto.length) return null;
      palavra = (palavra ?? '') + dentro;
      i = j;
      continue;
    }
    if (c === '#' && palavra === null) { while (i + 1 < texto.length && texto[i + 1] !== '\n') i++; continue; }
    if (/[;&|\n()`{}]/.test(c)) { if (/[{}]/.test(c) && palavra !== null) palavra += c; else fecharComando(); continue; }
    if (/\s/.test(c)) { fecharPalavra(); continue; }
    palavra = (palavra ?? '') + c;
  }
  fecharComando();
  return comandos;
}

export function comandosSimples(texto) {
  const { comando, deShell } = separarHeredocs(String(texto).replace(/\\\r?\n/g, ' '));
  const lista = palavras(comando) ?? palavras(comando, false);
  const saida = [];
  for (let c of lista) {
    while (c.length && (/^\w+=/.test(c[0]) || PREFIXOS.has(c[0]))) c = c.slice(1);
    if (!c.length) continue;
    const nome = basename(c[0]);
    saida.push([nome, ...c.slice(1)]);
    if (SHELLS.has(nome)) {
      const i = c.findIndex((p) => /^-[a-z]*c$/.test(p));
      if (i > 0 && c[i + 1]) saida.push(...comandosSimples(c[i + 1]));
    } else if (nome === 'eval') saida.push(...comandosSimples(c.slice(1).join(' ')));
  }
  return [...saida, ...deShell.flatMap(comandosSimples)];
}

// Pula as opções globais e devolve o que vem depois delas
function semOpcoesGlobais(args, comValor) {
  const pastas = [];
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] === '-C') pastas.push(args[i + 1] ?? '.');
    i += comValor.has(args[i]) ? 2 : 1;
  }
  return { resto: args.slice(i), pastas };
}

const GIT_COM_VALOR = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path', '--config-env']);
const PUSH_COM_VALOR = new Set(['-o', '--push-option', '--receive-pack', '--exec', '--repo']);

function branchDaPasta(pasta) {
  const r = spawnSync('git', ['symbolic-ref', '--short', '-q', 'HEAD'], { cwd: pasta, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

function problemaDoPush(args, branchAtual) {
  const posicionais = [];
  let forcado = false;
  let todas = false;
  let repoNaOpcao = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--repo')) repoNaOpcao = true;
    if (PUSH_COM_VALOR.has(a)) { i++; continue; }
    if (/^--(force|force-with-lease|mirror)(=|$)/.test(a) || /^-(?!o)[a-zA-Z]*f/.test(a)) forcado = true;
    if (/^--(all|branches)$/.test(a)) todas = true;
    if (!a.startsWith('-')) posicionais.push(a);
  }
  const refs = repoNaOpcao ? posicionais : posicionais.slice(1);
  if (forcado || refs.some((r) => r.startsWith('+'))) return 'forcado';
  if (todas) return 'main';
  for (const ref of refs.length ? refs : ['HEAD']) {
    const destino = ref.slice(ref.indexOf(':') + 1).replace(/^refs\/heads\//, '');
    const nome = destino === 'HEAD' || destino === '@' ? branchAtual() : destino;
    if (nome !== null && (nome === '' || nome.includes('*') || PRINCIPAL.test(nome))) return 'main';
  }
  return null;
}

// 'main' (iria para a main), 'forcado' ou null
export function problemaDePush(comandos, cwd) {
  let pasta = cwd;
  const trocas = new Map(); // a branch que o próprio comando põe em uso, por pasta
  for (const [nome, ...args] of comandos) {
    if (nome === 'cd' && args[0]) { pasta = resolve(pasta, args[0]); continue; }
    if (nome !== 'git') continue;
    const { resto, pastas } = semOpcoesGlobais(args, GIT_COM_VALOR);
    const alvo = pastas.reduce((p, c) => resolve(p, c), pasta);
    const [sub, ...opcoes] = resto;
    if (sub === 'switch' || sub === 'checkout') {
      const nova = opcoes.findIndex((o) => /^(-[cCbB]|--create|--force-create)$/.test(o));
      const primeira = opcoes.find((o) => !o.startsWith('-'));
      if (nova >= 0) trocas.set(alvo, opcoes[nova + 1] ?? null);
      else if (primeira && (sub === 'switch' || PRINCIPAL.test(primeira))) trocas.set(alvo, primeira);
    }
    if (sub !== 'push') continue;
    const problema = problemaDoPush(opcoes, () => (trocas.has(alvo) ? trocas.get(alvo) : branchDaPasta(alvo)));
    if (problema) return problema;
  }
  return null;
}

// Os argumentos de cada gh pr merge, e se algum gh api integra por fora
export function mergesDoGh(comandos) {
  const merges = [];
  let porApi = false;
  for (const [nome, ...args] of comandos) {
    if (nome !== 'gh') continue;
    const comRepo = new Set(['-R', '--repo']);
    const { resto } = semOpcoesGlobais(args, comRepo);
    if (resto[0] === 'pr') {
      const depois = semOpcoesGlobais(resto.slice(1), comRepo).resto;
      if (depois[0] === 'merge') merges.push(depois.slice(1));
    }
    if (resto[0] === 'api' && resto.some((a) => /\/pulls\/\d+\/merge\b|mergePullRequest|enablePullRequestAutoMerge|enqueuePullRequest/.test(a))) porApi = true;
  }
  return { merges, porApi };
}
