import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { AMBIENTE, git, projeto } from './apoio.mjs';

function comOrigem(t) {
  const p = projeto(t);
  const origem = join(p.base, 'origem.git');
  git(p.base, 'clone', '-q', '--bare', p.raiz, origem);
  git(p.raiz, 'remote', 'add', 'origin', origem);
  mkdirSync(join(p.base, 'tarefas'));
  p.novaTarefa = (...args) => spawnSync('bash', [join(p.raiz, 'processo/scripts/nova-tarefa.sh'), ...args], {
    cwd: p.raiz, encoding: 'utf8', env: { ...AMBIENTE, WORKTREES_DIR: join(p.base, 'tarefas') },
  });
  return p;
}

test('nova-tarefa: funciona sem dependências Node e parte da main do GitHub', (t) => {
  const p = comOrigem(t);
  const daOrigem = git(p.raiz, 'rev-parse', 'HEAD');
  git(p.raiz, 'commit', '-q', '--allow-empty', '-m', 'só local');
  const r = p.novaTarefa('feat', 'x', '3999');
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(p.base, 'tarefas', 'feat-x', 'processo', 'hooks')));
  assert.equal(git(join(p.base, 'tarefas', 'feat-x'), 'rev-parse', 'HEAD'), daOrigem);
  assert.doesNotMatch(r.stdout, /npm run dev/);
});

test('nova-tarefa: recusa tipo inválido, slug inválido e branch que já existe', (t) => {
  const p = comOrigem(t);
  git(p.raiz, 'branch', 'feat/ja-existe');
  for (const [args, motivo] of [[['obra', 'x'], /Tipo inválido/], [['feat', '../fora'], /Slug inválido/], [['feat', 'ja-existe'], /já existe/]]) {
    const r = p.novaTarefa(...args);
    assert.equal(r.status, 1);
    assert.match(r.stderr, motivo);
  }
});
