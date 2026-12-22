import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { git, projeto } from './apoio.mjs';

for (const cmd of ['git push', 'git push origin', 'git push origin HEAD', 'git push -u origin @']) {
  test(`push: com a main em uso, bloqueia ${cmd}`, (t) => {
    const p = projeto(t);
    assert.equal(p.comando(cmd).codigo, 2);
  });
}

test('push: usa a branch da pasta indicada em -C e em cd', (t) => {
  const p = projeto(t, { branch: 'feat/x' });
  git(p.raiz, 'worktree', 'add', '-q', join(p.base, 'outra'), 'main');
  assert.equal(p.comando('git -C ../outra push').codigo, 2);
  assert.equal(p.comando('cd ../outra && git push').codigo, 2);
});

for (const cmd of [
  'git status',
  'git push',
  'git push -u origin feat/x',
  'git push origin HEAD',
  'git push origin feat/main-menu',
  'git push origin main:feat/copia',
  'git push -o ci.skip origin feat/x',
  'grep "git push origin main" README.md',
  'git log --grep "push main"',
  "git commit -F - <<'EOF'\ngit push origin main\nEOF",
]) {
  test(`push: libera ${JSON.stringify(cmd)}`, (t) => {
    const p = projeto(t, { branch: 'feat/x' });
    const r = p.comando(cmd);
    assert.equal(r.codigo, 0, r.erro);
  });
}

test('push: libera a branch criada no mesmo comando', (t) => {
  const p = projeto(t);
  const r = p.comando('git switch -c feat/nova && git push -u origin HEAD');
  assert.equal(r.codigo, 0, r.erro);
});
