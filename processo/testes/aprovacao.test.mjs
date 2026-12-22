import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frase, projeto } from './apoio.mjs';

for (const [nome, texto] of [
  ['sozinha', frase(7)],
  ['com maiúscula e ponto final', `A${frase(7).slice(1)}.`],
  ['com espaços em volta', `\n  ${frase(7)}  \n`],
]) {
  test(`aprovação: registra a frase ${nome}`, (t) => {
    const p = projeto(t);
    p.mensagem(texto);
    assert.deepEqual(p.aprovacoes().map((a) => a.pr), [7]);
  });
}

test('aprovação: registra vários PRs quando a mensagem só tem aprovações', (t) => {
  const p = projeto(t);
  p.mensagem(`${frase(7)}, ${frase(8)}\n${frase(9)}`);
  assert.deepEqual(p.aprovacoes().map((a) => a.pr), [7, 8, 9]);
});

for (const [nome, texto] of [
  ['negação', `ainda não ${frase(7)}, corrija antes`],
  ['negação curta', `não ${frase(7)}`],
  ['condição', `só ${frase(7)} depois da revisão`],
  ['pergunta', `${frase(7)}?`],
  ['citação', `o que acontece se eu escrever "${frase(7)}"`],
  ['relatório colado com a frase numa linha', `Relatório do agente:\n${frase(7)}\nfim`],
]) {
  test(`aprovação: não registra ${nome}, e avisa`, (t) => {
    const p = projeto(t);
    const r = p.mensagem(texto);
    assert.deepEqual(p.aprovacoes(), []);
    assert.match(r.saida, /Não registrei/);
  });
}

test('aprovação: mensagem comum passa em silêncio', (t) => {
  const p = projeto(t);
  assert.equal(p.mensagem('pode seguir').saida, '');
});
