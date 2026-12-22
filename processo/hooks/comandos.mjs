// Lê um comando de shell e diz o que ele faria com git push e gh, sem executar nada.
// É um leitor aproximado: evita engano comum (git -C, aspas, refspec), não quem contorne de propósito.
// A barreira de verdade da main é a proteção da branch no GitHub.
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';

const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash']);
const PALAVRAS_CHAVE = new Set(['if', 'then', 'elif', 'else', 'while', 'until', 'do', '!', '{']);
// Programas que rodam outro comando: vale o que vem depois das opções deles
const EXECUTORES = new Set(['time', 'sudo', 'command', 'env', 'nohup', 'exec', 'timeout', 'gtimeout', 'xargs', 'nice', 'caffeinate', 'stdbuf', 'find']);
const PRINCIPAL = /^(main|master)$/;
const ALIMENTA_SHELL = /(^|[\s;&|(/])(ba|z|da)?sh\b/;

// Uma lista de comandos simples, cada um como lista de palavras, na ordem em que aparecem.
export function comandosSimples(texto) {
  return ler(String(texto)).comandos;
}

// Lê a partir de i. Com dentro = true, para no ")" que fecha o $(...) e devolve a posição dele em fim (-1 se não fechou).
// O limite evita que um comando muito aninhado segure o hook até o tempo dele acabar, o que liberaria a ação.
const ANINHAMENTO_MAXIMO = 8;
let nivel = 0;
function ler(t, i = 0, dentro = false) {
  if (nivel >= ANINHAMENTO_MAXIMO) throw new Error('o comando tem substituições aninhadas demais');
  nivel++;
  try { return lerComandos(t, i, dentro); } finally { nivel--; }
}

// Fim de uma conta ((...)), ou -1 se os parênteses são subshells
function fimDaConta(t, i) {
  if (t[i] !== '(' || t[i + 1] !== '(') return -1;
  for (let j = i + 2, abertos = 2; j < t.length; j++) {
    if (t[j] === '(') abertos++;
    else if (t[j] === ')' && --abertos === 1) {
      // Aspas, $(...) ou duas palavras seguidas são de comando: $((echo x)) também é um subshell dentro de $(...)
      return t[j + 1] === ')' && !/["'`]|\$\(|\w\s+[\w$-]/.test(t.slice(i + 2, j)) ? j + 1 : -1;
    }
  }
  return -1;
}

// $(...), crases e, fora de aspas, <(...) e >(...): os comandos de dentro e a posição do fecho. null se não é um deles.
function lerSubstituicao(t, i, emTexto) {
  if (t[i] === '`') {
    const fim = t.indexOf('`', i + 1);
    return fim < 0 ? null : { comandos: comandosSimples(t.slice(i + 1, fim)), fim };
  }
  if (t[i + 1] !== '(' || !(t[i] === '$' || (!emTexto && /[<>]/.test(t[i])))) return null;
  const conta = t[i] === '$' ? fimDaConta(t, i + 1) : -1;
  if (conta > 0) return { comandos: [], fim: conta };
  const { comandos, fim } = ler(t, i + 2, true);
  return { comandos, fim: fim < 0 ? t.length - 1 : fim };
}

// Texto que o shell expande: aspas duplas (até a aspa que fecha; fim -1 se não fecha) ou o corpo de um heredoc (até o final)
function lerTexto(t, i, aspas) {
  let texto = '';
  const comandos = [];
  for (; i < t.length; i++) {
    const c = t[i];
    if (c === '\\') { if (t[++i] !== '\n') texto += /[\\"$`]/.test(t[i]) ? t[i] : c + (t[i] ?? ''); continue; }
    if (aspas && c === '"') return { texto, comandos, fim: i };
    const s = lerSubstituicao(t, i, true);
    if (s) { comandos.push(...s.comandos); texto += t.slice(i, s.fim + 1); i = s.fim; continue; }
    texto += c;
  }
  return { texto, comandos, fim: -1 };
}

function lerComandos(t, i, dentro) {
  const comandos = [];
  let atual = [];
  let palavra = null;
  let destino = null; // a próxima palavra é o alvo de um redirecionamento: 'arquivo', 'texto' (<<<) ou um heredoc
  let heredocs = [];
  let linha = i;
  let abertos = 0; // parênteses de subshell
  let casos = 0; // case sem esac: ali o ")" fecha um padrão

  const somar = (s) => { palavra = (palavra ?? '') + s; };
  const somarLiteral = (s) => { somar(s); if (destino?.tipo) destino.literal = true; };
  const fecharPalavra = () => {
    if (palavra === null) return;
    if (destino === 'texto' && ALIMENTA_SHELL.test(atual.join(' '))) comandos.push(...comandosSimples(palavra));
    else if (destino?.tipo === 'heredoc') heredocs.push({ ...destino, fim: palavra });
    else if (destino === null) atual.push(palavra);
    palavra = null;
    destino = null;
  };
  const fecharComando = () => {
    fecharPalavra();
    const primeira = atual.find((p) => !PALAVRAS_CHAVE.has(p));
    if (primeira === 'case') casos++;
    if (primeira === 'esac') casos--;
    if (atual.length) comandos.push(...interpretar(atual));
    atual = [];
  };
  // Recebe a posição da quebra de linha e devolve a da quebra depois do último terminador
  const lerHeredocs = (quebra) => {
    const alimentaShell = ALIMENTA_SHELL.test(t.slice(linha, quebra));
    for (const { fim, tira, literal } of heredocs) {
      let inicio = quebra + 1;
      let final = -1;
      while (inicio <= t.length && final < 0) {
        const q = t.indexOf('\n', inicio);
        const l = t.slice(inicio, q < 0 ? t.length : q);
        if ((tira ? l.replace(/^\t+/, '') : l) === fim) final = q < 0 ? t.length : q;
        else if (q < 0) break;
        else inicio = q + 1;
      }
      if (final < 0) break; // sem terminador: na dúvida, o resto é lido como comando
      const corpo = t.slice(quebra + 1, inicio);
      if (alimentaShell) comandos.push(...comandosSimples(corpo));
      else if (!literal) comandos.push(...lerTexto(corpo, 0, false).comandos);
      quebra = final;
    }
    heredocs = [];
    return quebra;
  };

  for (; i < t.length; i++) {
    const c = t[i];
    if (c === '\\') { if (t[++i] !== '\n') somarLiteral(t[i] ?? ''); continue; }
    if (c === '$' && t[i + 1] === "'") { // $'texto com \' dentro'
      let j = i + 2;
      while (j < t.length && t[j] !== "'") j += t[j] === '\\' ? 2 : 1;
      if (j < t.length) { somarLiteral(t.slice(i + 2, j)); i = j; continue; }
    }
    if (c === "'") {
      const fim = t.indexOf("'", i + 1);
      if (fim < 0) somar(c); // aspa sem par: na dúvida, o resto é lido como comando
      else { somarLiteral(t.slice(i + 1, fim)); i = fim; }
      continue;
    }
    if (c === '"') {
      const r = lerTexto(t, i + 1, true);
      if (r.fim < 0) somar(c);
      else { comandos.push(...r.comandos); somarLiteral(r.texto); i = r.fim; }
      continue;
    }
    const s = lerSubstituicao(t, i, false);
    if (s) { comandos.push(...s.comandos); somar(t.slice(i, s.fim + 1)); i = s.fim; continue; }
    if (palavra === null && fimDaConta(t, i) > 0) { i = fimDaConta(t, i); continue; }
    if (c === '#' && palavra === null) { while (i + 1 < t.length && t[i + 1] !== '\n') i++; continue; }
    if (c === '<' || c === '>' || (c === '&' && t[i + 1] === '>')) {
      if (/^\d+$/.test(palavra ?? '')) palavra = null; // o 2 de 2>
      fecharPalavra();
      const op = t.slice(i, i + 3).match(/^(<<<|<<-?|<>|<&|<|&>>?|>>|>&|>\||>)/)[0];
      destino = op === '<<<' ? 'texto' : op.startsWith('<<') ? { tipo: 'heredoc', tira: op === '<<-', literal: false } : 'arquivo';
      i += op.length - 1;
      continue;
    }
    if (/[;&|\n()]/.test(c)) {
      fecharComando();
      if (c === '(') abertos++;
      else if (c === ')' && abertos > 0) abertos--;
      else if (c === ')' && dentro && casos <= 0) return { comandos, fim: i };
      else if (c === '\n') { if (heredocs.length) i = lerHeredocs(i); linha = i + 1; }
      continue;
    }
    if (/\s/.test(c)) { fecharPalavra(); continue; }
    somar(c);
  }
  fecharComando();
  return { comandos, fim: -1 };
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
    // "$(git branch --show-current)" e parecidos: o mais provável é a branch em uso
    const nome = destino === 'HEAD' || destino === '@' || /[$`]/.test(destino) ? branchAtual() : destino;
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

// Rotas que integram, escrevem na main por fora do PR ou mudam a proteção dela. Só o endpoint conta, não o texto de um campo.
const ROTA_RESERVADA = /\/pulls\/[^/\s]+\/merge\b|\/merges\b|\/git\/refs\/heads\/(main|master)\b|\/contents\/|\/branches\/[^/\s]+\/protection\b|\/rulesets\b/;
const MUTACAO_RESERVADA = /mergePullRequest|enablePullRequestAutoMerge|enqueuePullRequest|mergeBranch|BranchProtectionRule|RepositoryRuleset/;
const API_COM_VALOR = new Set(['-X', '--method', '-f', '--raw-field', '-F', '--field', '-H', '--header', '-q', '--jq', '-t', '--template', '-p', '--preview', '--input', '--cache', '--hostname']);
function escritaReservada(args) {
  const endpoint = args.find((a, i) => !a.startsWith('-') && !API_COM_VALOR.has(args[i - 1])) ?? '';
  return endpoint === 'graphql' ? args.some((a) => MUTACAO_RESERVADA.test(a)) : escreveNaApi(args) && ROTA_RESERVADA.test(endpoint);
}

// Os argumentos de cada gh pr merge, e se algum gh api integra por fora ou muda a proteção da main
export function mergesDoGh(comandos) {
  const merges = [];
  let porApi = false;
  let trazPr = false; // gh pr checkout e git fetch pull/N/head trazem o código de um PR, que pode ser de fork
  for (const [nome, ...args] of comandos) {
    if (nome === 'git') {
      const [sub, ...opcoes] = semOpcoesGlobais(args, GIT_COM_VALOR).resto;
      if (/^(fetch|pull)$/.test(sub) && opcoes.some((o) => /(^|[/+])pull\/[^/\s]+\/(head|merge)\b/.test(o))) trazPr = true;
    }
    if (nome !== 'gh') continue;
    const comRepo = new Set(['-R', '--repo']);
    const { resto } = semOpcoesGlobais(args, comRepo);
    if (resto[0] === 'pr') {
      const depois = semOpcoesGlobais(resto.slice(1), comRepo).resto;
      // As opções antes do merge (-R) vão junto, para o guarda conferir
      if (depois[0] === 'merge') merges.push([...args.slice(0, args.length - resto.length), ...resto.slice(1, resto.length - depois.length), ...depois.slice(1)]);
      if (/^(checkout|co)$/.test(depois[0])) trazPr = true;
    }
    if (resto[0] === 'api' && escritaReservada(resto.slice(1))) porApi = true;
  }
  return { merges, porApi, trazPr };
}
