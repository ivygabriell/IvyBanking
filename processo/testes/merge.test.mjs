import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { projeto } from './apoio.mjs';

const SHA = 'a'.repeat(40);

for (const cmd of [
  'gh pr merge 7 --squash',
  'gh pr merge 7 --merge',
  'gh pr merge --merge',
  `gh pr merge 7 --merge --delete-branch --match-head-commit ${SHA}`,
  `gh pr merge 7 --merge --match-head-commit ${'b'.repeat(40)}`,
  'gh -R o/r pr merge 7 --squash',
  'gh pr -R o/r merge 7 --squash',
  'gh api -X PUT repos/o/r/pulls/7/merge',
  "gh api graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'",
]) {
  test(`merge: bloqueia ${cmd}`, (t) => {
    const p = projeto(t, { branch: 'feat/x' });
    assert.equal(p.comando(cmd).codigo, 2);
  });
}

test('merge: aponta as skills que faltam quando o formato está certo', (t) => {
  const p = projeto(t, { branch: 'feat/x' });
  const r = p.comando(`gh pr merge 7 --merge --match-head-commit ${SHA}`);
  assert.equal(r.codigo, 2);
  assert.match(r.erro, /registro não mostra/);
});

test('merge: confere também o segundo merge do comando', (t) => {
  const p = projeto(t, { branch: 'feat/x' });
  // Registro do projeto descartável: libera o primeiro merge para o teste chegar ao segundo.
  const skills = ['frontend-ui-engineering', 'accessibility-engineering', 'code-review-and-quality', 'git-workflow-and-versioning'];
  writeFileSync(join(p.raiz, '.git', 'registro-de-skills.jsonl'),
    skills.map((s) => JSON.stringify({ tipo: 'skill', skill: `agent-skills:${s}`, branch: 'feat/x', sessao: 's' })).join('\n'));
  const certo = `gh pr merge 7 --merge --match-head-commit ${SHA}`;
  const r = p.comando(certo);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(p.comando(`${certo} && gh pr merge 7 --squash`).codigo, 2);
});
