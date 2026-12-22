import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { git, projeto } from './apoio.mjs';

test('nova-tarefa: funciona num projeto sem dependências Node', (t) => {
  const p = projeto(t);
  const origem = join(p.base, 'origem.git');
  git(p.base, 'clone', '-q', '--bare', p.raiz, origem);
  git(p.raiz, 'remote', 'add', 'origin', origem);
  mkdirSync(join(p.base, 'tarefas'));
  const r = spawnSync('bash', [join(p.raiz, 'processo/scripts/nova-tarefa.sh'), 'feat', 'x', '3999'], {
    cwd: p.raiz, encoding: 'utf8', env: { ...process.env, WORKTREES_DIR: join(p.base, 'tarefas') },
  });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(p.base, 'tarefas', 'feat-x', 'processo', 'hooks')));
});
