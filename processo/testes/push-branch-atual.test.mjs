import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { comHeredoc, git, projeto, projetoComum } from './apoio.mjs';

const naMain = projetoComum();
const naFeat = projetoComum({ branch: 'feat/x' });

for (const cmd of ['git push -o ci.skip origin', 'git push -u origin "$(git branch --show-current)"', 'git push origin $(git branch --show-current)', 'git push', 'git push origin', 'git push origin HEAD', 'git push -u origin @',
  'git push origin 2>&1 | tail -3', 'git push > /tmp/log', 'git push -u origin 2>/dev/null', 'git push &> /dev/null',
  'git checkout -- README.md && git push', 'git checkout README.md && git push']) {
  test(`push: com a main em uso, bloqueia ${cmd}`, () => {
    assert.equal(naMain().comando(cmd).codigo, 2);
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
  `git commit -m ${comHeredoc("1) copo d'agua: `git push origin main` :(")} && git push -u origin feat/x`,
  'git fetch origin main',
  'git push -u origin "$(git branch --show-current)"',
  "git commit -F - <<'EOF'\nNunca use `git push origin main`\nEOF",
  'cat <<-EOF\n\tgit push origin main\n\tEOF\ngit status',
  '# antes: git status; git push origin main\ngit status',
  "git commit -F - <<'EOF'\ngit push origin main\nEOF",
]) {
  test(`push: libera ${JSON.stringify(cmd)}`, () => {
    const r = naFeat().comando(cmd);
    assert.equal(r.codigo, 0, r.erro);
  });
}

test('push: libera a branch criada no mesmo comando', (t) => {
  const p = projeto(t);
  const r = p.comando('git switch -c feat/nova && git push -u origin HEAD');
  assert.equal(r.codigo, 0, r.erro);
});

for (const cmd of [
  'git checkout main && git pull && git checkout feat/x && git push',
  'git checkout main -- README.md && git commit -am x && git push',
]) {
  test(`push: na feat/x, libera ${cmd}`, () => {
    const r = naFeat().comando(cmd);
    assert.equal(r.codigo, 0, r.erro);
  });
}

for (const cmd of ['git checkout feat/y && git push', 'git checkout feat/y && git push -u origin HEAD', 'git push origin --tags', 'git push origin "refs/tags/*"']) {
  test(`push: na main, libera ${cmd}`, (t) => {
    const p = projeto(t);
    git(p.raiz, 'branch', 'feat/y');
    const r = p.comando(cmd);
    assert.equal(r.codigo, 0, r.erro);
  });
}
