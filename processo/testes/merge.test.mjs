import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOME_REGISTRO, NOME_SKILLS } from '../hooks/registro.mjs';
import { SHA, comHeredoc, frase, projeto, projetoComum } from './apoio.mjs';

const CERTO = `gh pr merge 7 --merge --match-head-commit ${SHA}`;

// Um PR Básico com todas as skills carregadas: o merge certo passa, então cada recusa abaixo vem do motivo testado
const comum = projetoComum({ branch: 'feat/x' });
let carregado = false;
function pronto() {
  if (!carregado) comum().carregarSkillsExigidas();
  carregado = true;
  return comum();
}

test('merge: libera o PR que cumpre a política', () => {
  const r = pronto().comando(CERTO);
  assert.equal(r.codigo, 0, r.erro);
});

for (const [cmd, motivo] of [
  [`gh pr merge 7 --match-head-commit ${SHA}`, /commit de merge/],
  [`gh pr merge 7 --squash --match-head-commit ${SHA}`, /commit de merge/],
  [`gh pr merge --merge --match-head-commit ${SHA}`, /informe o número/],
  ['gh pr merge 7 --merge', /informe o SHA/],
  [`gh pr merge 7 --merge --match-head-commit ${'b'.repeat(40)}`, /não é o commit atual/],
  [`${CERTO} --delete-branch`, /branch integrada fica/],
  [`${CERTO} --delete-branch=true`, /branch integrada fica/],
  [`${CERTO} -d`, /branch integrada fica/],
  [`${CERTO} --admin`, /--admin/],
  [`${CERTO} -R outro/repo`, /sem --repo nem URL/],
  [`${CERTO} --repo=outro/repo`, /sem --repo nem URL/],
  [`gh -R outro/repo pr merge 7 --merge --match-head-commit ${SHA}`, /sem --repo nem URL/],
  [`gh pr -R outro/repo merge 7 --merge --match-head-commit ${SHA}`, /sem --repo nem URL/],
  [`gh pr merge https://github.com/outro/repo/pull/7 --merge --match-head-commit ${SHA}`, /sem --repo nem URL/],
  [`${CERTO} && gh pr merge 7 --squash`, /commit de merge/],
  ['if gh pr merge 7 --squash; then echo ok; fi', /commit de merge/],
  ['timeout 60 gh pr merge 7 --squash', /commit de merge/],
  ['saida="$(gh pr merge 7 --squash 2>&1)"; echo "$saida"', /commit de merge/],
  ['echo 7 | xargs gh pr merge --squash', /informe o número/],
  ['grep a <<< "abc"\ngh pr merge 7 --squash', /commit de merge/],
  [`gh pr comment 7 --body ${comHeredoc("copo d'agua")} && gh pr merge 7 --squash && gh pr comment 7 --body ${comHeredoc("caixa d'agua")}`, /commit de merge/],
  [`gh pr comment 7 --body ${comHeredoc("copo d'agua")}\ngh pr merge 7 --squash\ngh pr comment 7 --body ${comHeredoc("caixa d'agua")}`, /commit de merge/],
  [`gh pr comment 7 --body ${comHeredoc('triste :(')} && gh pr merge 7 --squash --subject "x"`, /commit de merge/],
  [`gh pr comment 7 --body ${comHeredoc('1) tela de 6" ok')} && gh pr merge 7 --squash --subject "x"`, /commit de merge/],
  ['x="$(\n# d\'agua\ngh pr merge 7 --squash)"', /commit de merge/],
  ["echo $'d\\'agua' && gh pr merge 7 --squash && echo 'ok'", /commit de merge/],
  ['echo "$((gh pr merge 7 --squash))"', /commit de merge/],
  ['((true) && (gh pr merge 7 --squash))', /commit de merge/],
  ['x="$(case a in a) echo "y";; esac)" && gh pr merge 7 --squash && echo "ok"', /commit de merge/],
  ['x="$({ case a in a) gh pr merge 7 --squash;; esac; })"', /commit de merge/],
  ['time -p gh pr merge 7 --squash', /commit de merge/],
  ['gh pr checkout 9', /código de fork/],
  ['git fetch origin pull/9/head:pr-9', /código de fork/],
  ['gh api -X PUT repos/o/r/branches/main/protection --input f.json', /a API não integra/],
  ['gh api -X PUT repos/o/r/rulesets/1 -f enforcement=disabled', /a API não integra/],
  ['gh api -X POST repos/o/r/rulesets --input f.json', /a API não integra/],
  ["gh api graphql -f query='mutation { deleteBranchProtectionRule(input: {}) { clientMutationId } }'", /a API não integra/],
  ['gh api -X PUT repos/o/r/pulls/7/merge', /a API não integra/],
  ['gh api -X PUT "repos/o/r/pulls/$N/merge"', /a API não integra/],
  ['gh api -X POST repos/o/r/merges -f base=main -f head=feat/x', /a API não integra/],
  ['gh api -X PATCH repos/o/r/git/refs/heads/main -f sha=abc', /a API não integra/],
  ['gh api -X PUT repos/o/r/contents/a.txt -f message=x', /a API não integra/],
  ['gh api -X DELETE repos/o/r/branches/main/protection', /a API não integra/],
  ['gh api --method=DELETE repos/o/r/rulesets/1', /a API não integra/],
  ["gh api graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'", /a API não integra/],
  ["gh api graphql -f query='mutation { enablePullRequestAutoMerge(input: {}) { clientMutationId } }'", /a API não integra/],
]) {
  test(`merge: bloqueia ${cmd}`, () => {
    const r = pronto().comando(cmd);
    assert.equal(r.codigo, 2);
    assert.match(r.erro, motivo);
  });
}

for (const cmd of [
  'gh api repos/o/r/pulls/7/merge', 'gh api repos/o/r/branches/main/protection', 'gh pr view 7',
  'gh pr comment 7 --body "depois: gh pr merge 7 --squash"',
  `${CERTO} --body "veja https://github.com/o/r/issues/1"`,
  'gh api repos/o/r/issues/5/comments -f body="veja app/contents/x.md e /pulls/7/merge"',
  `gh pr comment 7 --body ${comHeredoc("1) Nunca use `git push --force` no copo d'agua")}`,
  'n=$((1 << (2 + 1))) && echo "$n"',
]) {
  test(`merge: libera ${cmd}`, () => {
    const r = pronto().comando(cmd);
    assert.equal(r.codigo, 0, r.erro);
  });
}

test('merge: exige as skills, na branch do PR e na sessão que integra', (t) => {
  const p = projeto(t, { branch: 'feat/x' });
  assert.match(p.comando(CERTO).erro, /registro não mostra/);
  const { skills_exigidas: doPapel, skills_da_lead: daLead } = JSON.parse(p.politica('--pr', '7').saida);
  for (const { skill } of doPapel) p.carregarSkill(skill);
  for (const { skill } of daLead) p.carregarSkill(skill, { session_id: 'outra' });
  assert.match(p.comando(CERTO).erro, /a Lead, na sessão que integra/);
  for (const { skill } of daLead) p.carregarSkill(skill);
  assert.equal(p.comando(CERTO).codigo, 0);
  p.mudarPr({ headRefName: 'feat/outra' });
  assert.match(p.comando(CERTO).erro, /papel designer/);
});

test('merge: não passa quando a política recusa ou não consegue ler o PR', (t) => {
  const p = projeto(t, { branch: 'feat/x' });
  p.carregarSkillsExigidas();
  p.mudarPr({ labels: [] });
  assert.match(p.comando(CERTO).erro, /não segue a política/);
  p.mudarPr({ changedFiles: 5000 });
  assert.match(p.comando(CERTO).erro, /não consegui avaliar/);
});

test('merge: área da pessoa exige as personas e a aprovação dela, para este PR e este commit', (t) => {
  const p = projeto(t, {
    branch: 'feat/x', arquivos: ['CLAUDE.md'],
    pr: {
      body: '**Sua aprovação:** precisa. Teste.\n\nImpacto e motivo: Profundo\n\nPapel: designer\n',
      labels: [{ name: 'precisa-da-sua-aprovacao' }],
    },
  });
  const personas = ['code-reviewer', 'test-engineer', 'security-auditor'];
  p.carregarSkillsExigidas();
  for (const nome of personas) p.chamarPersona(`agent-skills:${nome}`, 'Revise o PR #8');
  assert.match(p.comando(CERTO).erro, /code-reviewer/, 'persona chamada para outro PR não conta');
  for (const nome of personas) p.chamarPersona(`agent-skills:${nome}`, 'Revise o PR #7');
  assert.match(p.comando(CERTO).erro, /precisa da aprovação da pessoa/);

  p.mudarPr({ number: 8 });
  p.mensagem(frase(8));
  p.mudarPr({});
  assert.deepEqual(p.aprovacoes().map((a) => a.pr), [8]);
  assert.match(p.comando(CERTO).erro, /precisa da aprovação da pessoa/, 'aprovação de outro PR não conta');

  p.mensagem(frase(7));
  assert.equal(p.comando(CERTO).codigo, 0);

  const novo = 'c'.repeat(40);
  p.mudarPr({ headRefOid: novo });
  assert.match(p.comando(CERTO.replace(SHA, novo)).erro, /precisa da aprovação da pessoa/, 'commit novo pede aprovação nova');
});

test('guarda: nenhuma sessão escreve a frase de aprovação nem nos registros', () => {
  const p = pronto();
  const codigo = (tool_name, tool_input) => p.entradaCrua(JSON.stringify({ tool_name, tool_input, cwd: p.raiz })).codigo;
  assert.equal(codigo('Bash', { command: `echo "${frase(7)}"` }), 2);
  for (const nome of [NOME_REGISTRO, NOME_SKILLS]) {
    assert.equal(codigo('Bash', { command: `echo x >> .git/${nome}` }), 2);
    assert.equal(codigo('Write', { file_path: `${p.raiz}/.git/${nome}` }), 2);
    assert.equal(codigo('Edit', { file_path: `${p.raiz}/.git/${nome}` }), 2);
  }
  assert.equal(codigo('Write', { file_path: `${p.raiz}/README.md` }), 0);
});

for (const entrada of ['', '{x', 'null', '{}']) {
  test(`guarda: recusa a entrada ilegível ${JSON.stringify(entrada)}`, () => {
    assert.equal(pronto().entradaCrua(entrada).codigo, 2);
  });
}

test('guarda: recusa um comando aninhado demais, sem demorar', () => {
  const p = pronto();
  let cmd = 'true';
  for (let i = 0; i < 40; i++) cmd = `eval "$(${cmd})"`;
  const inicio = Date.now();
  const r = p.comando(cmd);
  assert.equal(r.codigo, 2);
  assert.match(r.erro, /aninhadas demais/);
  assert.ok(Date.now() - inicio < 5000);
});
