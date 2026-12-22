#!/usr/bin/env node
// Hook UserPromptSubmit do Claude Code (decisão 027 do método).
// Quando a pessoa escreve "aprovo #N" na sessão, registra a aprovação do PR N no commit atual dele.
// A mensagem inteira precisa ser a aprovação (uma ou mais). A frase no meio de outro texto não vale:
// pode ser uma negação, uma pergunta, uma condição ou o relatório de um agente colado na conversa.
import { avaliarPr, lerEntrada, lerRegistro, gravarRegistro } from './registro.mjs';

const entrada = lerEntrada();
const texto = String(entrada.prompt || '');
const FRASE = /\baprovo\s+#(\d+)\b/gi;
const pedidos = [...new Set([...texto.matchAll(FRASE)].map((m) => Number(m[1])))];
if (!pedidos.length) process.exit(0);
if (!/^[\s,.!;]*$/.test(texto.replace(FRASE, ''))) {
  process.stdout.write('Não registrei aprovação: a frase veio no meio de outro texto. Se a pessoa quer aprovar, peça que envie só a frase, sozinha na mensagem.\n');
  process.exit(0);
}

const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd || process.cwd();
const registro = lerRegistro(raiz);
const avisos = [];
for (const pr of pedidos) {
  const r = avaliarPr(raiz, pr);
  if (r.falha || !r.sha) {
    avisos.push(`Não registrei a aprovação do PR #${pr}: ${r.falha || 'o PR não tem commit'}.`);
    continue;
  }
  registro.push({ pr, sha: r.sha, em: new Date().toISOString(), texto: texto.slice(0, 200) });
  avisos.push(`Aprovação da pessoa registrada pelo hook: PR #${pr} no commit ${r.sha.slice(0, 7)}. Copie a aprovação para o PR, com a data.`);
}
const gravou = gravarRegistro(raiz, registro);
process.stdout.write(gravou ? `${avisos.join('\n')}\n` : 'Não registrei a aprovação: não achei o diretório do Git deste projeto.\n');
process.exit(0);
