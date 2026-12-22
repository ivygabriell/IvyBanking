// Lê um comando de shell e diz o que ele faria com git push e gh, sem executar nada.
// É um leitor aproximado: evita engano comum (git -C, aspas, refspec), não quem contorne de propósito.
// A barreira de verdade da main é a proteção da branch no GitHub.
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';

const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash']);
const PALAVRAS_CHAVE = new Set(['if', 'then', 'elif', 'else', 'while', 'until', 'do', '!', '{', 'time']);
// Programas que rodam outro comando: vale o que vem depois das opções deles
const EXECUTORES = new Set(['sudo', 'command', 'env', 'nohup', 'exec', 'timeout', 'gtimeout', 'xargs', 'nice', 'caffeinate', 'stdbuf', 'find']);
const PRINCIPAL = /^(main|master)$/;
const ALIMENTA_SHELL = /(^|[\s;&|(/])(ba|z|da)?sh\b/;

// Fim de um trecho entre aspas duplas ou de um $(...): devolve a posição do fecho, ou -1
function fimDasAspas(t, i) {
  for (; i < t.length; i++) {
    if (t[i] === '\\') i++;
    else if (t[i] === '"') return i;
    else if (t[i] === '$' && t[i + 1] === '(') { i = fimDoParentese(t, i + 2); if (i < 0) return -1; }
  }
  return -1;
}
function fimDoParentese(t, i) {
  for (let abertos = 1; i < t.length; i++) {
    if (t[i] === '\\') i++;
    else if (t[i] === "'") { i = t.indexOf("'", i + 1); if (i < 0) return -1; }
    else if (t[i] === '"') { i = fimDasAspas(t, i + 1); if (i < 0) return -1; }
    else if (t[i] === '(') abertos++;
    else if (t[i] === ')' && --abertos === 0) return i;
  }
  return -1;
}

// Os comandos de $(...) e de crases dentro de um texto que o shell expande (aspas duplas, heredoc sem aspas)
function substituicoes(t) {
  const saida = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '\\') { i++; continue; }
    const crase = t[i] === '`';
    if (!crase && !(t[i] === '$' && t[i + 1] === '(')) continue;
    const inicio = crase ? i + 1 : i + 2;
    const fim = crase ? t.indexOf('`', inicio) : fimDoParentese(t, inicio);
    if (fim < 0) continue;
    if (t[inicio] !== '(') saida.push(...comandosSimples(t.slice(inicio, fim))); // $((...)) é conta
    i = fim;
  }
  return saida;
}

// Uma lista de comandos simples, cada um como lista de palavras, na ordem em que aparecem.
// O limite evita que um comando muito aninhado segure o hook até o tempo dele acabar, o que liberaria a ação.
const ANINHAMENTO_MAXIMO = 8;
let nivel = 0;
export function comandosSimples(texto) {
  if (nivel >= ANINHAMENTO_MAXIMO) throw new Error('o comando tem substituições aninhadas demais');
  nivel++;
  try { return lerComandos(texto); } finally { nivel--; }
}

function lerComandos(texto) {
  const t = String(texto);
  const saida = [];
  let atual = [];
  let palavra = null;
  let destino = null; // a próxima palavra é o alvo de um redirecionamento: 'arquivo', 'texto' (<<<) ou um heredoc
  let heredocs = [];
  let linha = 0;

  const somar = (s) => { palavra = (palavra ?? '') + s; };
  const fecharPalavra = () => {
    if (palavra === null) return;
    if (destino === 'texto' && ALIMENTA_SHELL.test(atual.join(' '))) saida.push(...comandosSimples(palavra));
    else if (destino?.tipo === 'heredoc') heredocs.push({ ...destino, fim: palavra });
    else if (destino === null) atual.push(palavra);
    palavra = null;
    destino = null;
  };
  const fecharComando = () => { fecharPalavra(); if (atual.length) saida.push(...interpretar(atual)); atual = []; };
  const lerHeredocs = (i) => {
    const alimentaShell = ALIMENTA_SHELL.test(t.slice(linha, i));
    for (const { fim, tira, literal } of heredocs) {
      const linhas = t.slice(i + 1).split('\n');
      const n = linhas.findIndex((l) => (tira ? l.replace(/^\t+/, '') : l) === fim);
      if (n < 0) break; // sem terminador: na dúvida, o resto é lido como comando
      const corpo = linhas.slice(0, n).join('\n');
      if (alimentaShell) saida.push(...comandosSimples(corpo));
      else if (!literal) saida.push(...substituicoes(corpo));
      i += linhas.slice(0, n + 1).join('\n').length + 1;
    }
    heredocs = [];
    return i;
  };

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '\\') { if (t[i + 1] !== '\n') { somar(t[i + 1] ?? ''); if (destino?.tipo) destino.literal = true; } i++; continue; }
    if (c === "'" || c === '"') {
      const fim = c === "'" ? t.indexOf("'", i + 1) : fimDasAspas(t, i + 1);
      if (fim < 0) { somar(c); continue; } // aspa sem par: na dúvida, o resto é lido como comando
      const dentro = t.slice(i + 1, fim);
      if (c === '"') saida.push(...substituicoes(dentro));
      somar(c === '"' ? dentro.replace(/\\([\\"$`])/g, '$1') : dentro);
      if (destino?.tipo) destino.literal = true;
      i = fim;
      continue;
    }
    if (c === '`' || ((c === '$' || c === '<' || c === '>') && t[i + 1] === '(')) {
      const fim = c === '`' ? t.indexOf('`', i + 1) : fimDoParentese(t, i + 2);
      if (fim > 0) {
        const trecho = t.slice(i, fim + 1);
        saida.push(...substituicoes(/^[<>]/.test(trecho) ? `$${trecho.slice(1)}` : trecho));
        somar(trecho);
        i = fim;
        continue;
      }
    }
    if (c === '(' && t[i + 1] === '(' && palavra === null) { // ((conta))
      const fim = fimDoParentese(t, i + 1);
      if (fim > 0 && t[fim - 1] === ')') { i = fim; continue; }
    }
    if (c === '#' && palavra === null) { while (i + 1 < t.length && t[i + 1] !== '\n') i++; continue; }
    if (c === '<' || c === '>' || (c === '&' && t[i + 1] === '>')) {
      if (/^\d+$/.test(palavra ?? '')) palavra = null; // o 2 de 2>
      fecharPalavra();
      const op = t.slice(i).match(/^(<<<|<<-?|<>|<&|<|&>>?|>>|>&|>\||>)/)[0];
      destino = op === '<<<' ? 'texto' : op.startsWith('<<') ? { tipo: 'heredoc', tira: op === '<<-', literal: false } : 'arquivo';
      i += op.length - 1;
      continue;
    }
    if (/[;&|\n()]/.test(c)) {
      fecharComando();
      if (c === '\n') { if (heredocs.length) i = lerHeredocs(i); linha = i + 1; }
      continue;
    }
    if (/\s/.test(c)) { fecharPalavra(); continue; }
    somar(c);
  }
  fecharComando();
  return saida;
}

// Tira o que vem antes do programa de verdade (VAR=x, if, sudo, timeout 60) e abre bash -c e eval
function interpretar(palavras) {
  let c = palavras;
  while (c.length && (/^\w+=/.test(c[0]) || PALAVRAS_CHAVE.has(c[0]))) c = c.slice(1);
  if (!c.length) return [];
  const nome = basename(c[0]);
  if (EXECUTORES.has(nome)) {
    const i = c.findIndex((p, n) => n > 0 && (/^(git|gh|eval)$/.test(basename(p)) || SHELLS.has(basename(p))));
    return i > 0 ? interpretar(c.slice(i)) : [[nome, ...c.slice(1)]];
  }
  if (nome === 'eval') return comandosSimples(c.slice(1).join(' '));
  if (SHELLS.has(nome)) {
    const i = c.findIndex((p) => /^-[a-z]*c$/.test(p));
    if (i > 0 && c[i + 1]) return comandosSimples(c[i + 1]);
  }
  return [[nome, ...c.slice(1)]];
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

// git checkout também restaura arquivos: só conta como troca quando o nome é de uma branch
function existeBranch(pasta, nome) {
  return ['refs/heads/', 'refs/remotes/origin/'].some((r) => spawnSync('git', ['show-ref', '--verify', '--quiet', r + nome], { cwd: pasta }).status === 0);
}

function problemaDoPush(args, branchAtual) {
  const posicionais = [];
  let forcado = false;
  let todas = false;
  let soTags = false;
  let repoNaOpcao = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--repo')) repoNaOpcao = true;
    if (PUSH_COM_VALOR.has(a)) { i++; continue; }
    if (/^--(force|force-with-lease|mirror)(=|$)/.test(a) || /^-(?!o)[a-zA-Z]*f/.test(a)) forcado = true;
    if (/^--(all|branches)$/.test(a)) todas = true;
    if (a === '--tags') soTags = true;
    if (!a.startsWith('-')) posicionais.push(a);
  }
  const refs = repoNaOpcao ? posicionais : posicionais.slice(1);
  if (forcado || refs.some((r) => r.startsWith('+'))) return 'forcado';
  if (todas) return 'main';
  if (soTags && !refs.length) return null; // --tags sem refspec envia só as tags
  for (const ref of refs.length ? refs : ['HEAD']) {
    const destino = ref.slice(ref.indexOf(':') + 1).replace(/^(refs\/)?heads\//, '');
    if (destino.startsWith('refs/tags/')) continue;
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
      const alvos = opcoes.filter((o) => !o.startsWith('-'));
      if (nova >= 0) trocas.set(alvo, opcoes[nova + 1] ?? null);
      else if (alvos.length === 1 && (sub === 'switch' || existeBranch(alvo, alvos[0]))) trocas.set(alvo, alvos[0]);
    }
    if (sub !== 'push') continue;
    const problema = problemaDoPush(opcoes, () => (trocas.has(alvo) ? trocas.get(alvo) : branchDaPasta(alvo)));
    if (problema) return problema;
  }
  return null;
}

// gh api lê (GET) quando não recebe método nem campos
function escreveNaApi(args) {
  const i = args.findIndex((a) => /^(-X|--method)/.test(a));
  if (i >= 0) return !/^GET$/i.test(args[i].replace(/^(-X|--method)=?/, '') || (args[i + 1] ?? ''));
  return args.some((a) => /^(-f|-F|--field|--raw-field|--input)/.test(a));
}

// Rotas da API que integram, escrevem na main por fora do PR ou tiram a proteção dela
const ROTA_QUE_INTEGRA = /\/pulls\/[^/\s]+\/merge\b|\/merges\b|\/git\/refs\/heads\/(main|master)\b|\/contents\/|mergePullRequest|enablePullRequestAutoMerge|enqueuePullRequest/;
const ROTA_DA_PROTECAO = /\/branches\/[^/\s]+\/protection\b|\/rulesets\//;
const apaga = (args) => /(^|\s)(-X|--method)[=\s]?DELETE(\s|$)/i.test(args.join(' '));

// Os argumentos de cada gh pr merge, e se algum gh api integra por fora ou tira a proteção da main
export function mergesDoGh(comandos) {
  const merges = [];
  let porApi = false;
  for (const [nome, ...args] of comandos) {
    if (nome !== 'gh') continue;
    const comRepo = new Set(['-R', '--repo']);
    const { resto } = semOpcoesGlobais(args, comRepo);
    if (resto[0] === 'pr') {
      const depois = semOpcoesGlobais(resto.slice(1), comRepo).resto;
      // As opções antes do merge (-R) vão junto, para o guarda conferir
      if (depois[0] === 'merge') merges.push([...args.slice(0, args.length - resto.length), ...resto.slice(1, resto.length - depois.length), ...depois.slice(1)]);
    }
    if (resto[0] === 'api' && escreveNaApi(resto) && resto.some((a) => ROTA_QUE_INTEGRA.test(a) || (apaga(resto) && ROTA_DA_PROTECAO.test(a)))) porApi = true;
  }
  return { merges, porApi };
}
