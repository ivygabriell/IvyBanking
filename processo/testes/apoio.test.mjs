import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { git, projeto } from './apoio.mjs';

test('apoio: não grava no repositório que chama a suíte de dentro de um hook do Git', (t) => {
  const real = projeto(t); // faz o papel do repositório real
  const antes = git(real.raiz, 'log', '--all', '--format=%H');
  const apoio = JSON.stringify(fileURLToPath(new URL('./apoio.mjs', import.meta.url)));
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `const { criarProjeto, frase } = await import(${apoio}); const p = criarProjeto(); p.mensagem(frase(7)); const n = p.aprovacoes().length; p.apagar(); if (n !== 1) throw new Error('a aprovação foi para outro repositório');`], {
    cwd: real.raiz, encoding: 'utf8', env: { ...process.env, GIT_DIR: join(real.raiz, '.git'), GIT_INDEX_FILE: join(real.raiz, '.git', 'index') },
  });
  assert.equal(git(real.raiz, 'log', '--all', '--format=%H'), antes);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(real.aprovacoes(), []);
});
