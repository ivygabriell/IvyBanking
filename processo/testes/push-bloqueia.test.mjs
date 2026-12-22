import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projeto } from './apoio.mjs';

for (const cmd of [
  'git push origin main',
  'git -C . push origin main',
  'git -c a.b=c push origin main',
  'git push origin HEAD:main',
  'git push origin HEAD:refs/heads/main',
  'git push origin "main"',
  "git push origin 'HEAD:main'",
  'git push origin \\\n  main',
  'git push origin --delete main',
  'git push --all origin',
  'git push --mirror origin',
  'git push origin "refs/heads/*"',
  'git push origin +feat/x',
  'git push --force origin feat/x',
  'git push -f origin feat/x',
  'git push -fu origin feat/x',
  'git push --force-with-lease origin feat/x',
  'git -C . push --force origin feat/x',
  'git status && git push origin main',
  'GIT_TRACE=1 git push origin main',
  '(git push origin main)',
  'echo $(git push origin main)',
  'bash -c "git push origin main"',
  'git switch main && git push',
  "# d'água\ngit push origin main",
  "git commit -F - <<'EOF'\ncopo d'água\nEOF\ngit push origin main",
  "bash <<'EOF'\ngit push origin main\nEOF",
]) {
  test(`push: bloqueia ${JSON.stringify(cmd)}`, (t) => {
    const p = projeto(t, { branch: 'feat/x' });
    assert.equal(p.comando(cmd).codigo, 2);
  });
}
