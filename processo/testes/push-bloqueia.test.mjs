import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comHeredoc, projetoComum } from './apoio.mjs';

const naFeat = projetoComum({ branch: 'feat/x' });

for (const cmd of [
  'git push origin main',
  'git push origin master',
  'git push origin :main',
  'git push origin :',
  'git push --repo origin main',
  'git -C . push origin main',
  'git -c a.b=c push origin main',
  'git push origin HEAD:main',
  'git push origin HEAD:refs/heads/main',
  'git push origin "main"',
  "git push origin 'HEAD:main'",
  'git push origin \\\n  main',
  'git \\\n  push origin main',
  '# d\'água\ngit push origin "main"',
  'eval git push origin main',
  'sudo git push origin main',
  'git checkout main && git push',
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
  'if git push origin main; then echo ok; fi',
  'if ! git push origin main; then echo ok; fi',
  'while git push origin main; do sleep 1; done',
  '{ git push origin main; }',
  'timeout 60 git push origin main',
  'echo main | xargs -n 1 git push origin main',
  'saida="$(git push origin main 2>&1)"; echo "$saida"',
  'echo "`git push origin main`"',
  'grep a <<< "abc"\ngit push origin main',
  'echo "a << b"\ngit push origin main',
  'n=$((1 << 3))\ngit push origin main',
  'cat <<EOF\nsem fim\ngit push origin main',
  'cat <<EOF\n$(git push origin main)\nEOF',
  'bash <<< "git push origin main"',
  'git push origin main > /dev/null 2>&1',
  'cat <(git push origin main)',
  `git commit -m ${comHeredoc("copo d'agua")} && git push origin main && gh pr comment 7 --body ${comHeredoc("caixa d'agua")}`,
  'git push origin main>/tmp/log',
  '>/tmp/log git push origin main',
  'git push origin HEAD:heads/main',
  'env -i git push origin main',
]) {
  test(`push: bloqueia ${JSON.stringify(cmd)}`, () => {
    const r = naFeat().comando(cmd);
    assert.equal(r.codigo, 2);
    assert.match(r.erro, /nada vai direto para a main|push forçado/);
  });
}
