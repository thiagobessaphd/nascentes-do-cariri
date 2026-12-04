import 'dotenv/config';
import { spawn } from 'node:child_process';
import { createConnection } from 'mariadb';
import { resolveDatabaseUrl } from '../src/lib/db/database-url';

async function run(command: string, args: string[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', env: process.env });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`Etapa ${command} falhou (${signal ?? code}).`));
    });
  });
}

async function main() {
  const url = resolveDatabaseUrl();
  process.env.DATABASE_URL = url;
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_GIT_COMMIT_REF !== 'main') {
    throw new Error('Produção só pode ser publicada a partir da branch main.');
  }
  for (const key of ['AUTH_SECRET', 'APP_URL', 'AUTH_URL', 'BLOB_READ_WRITE_TOKEN', 'ADMIN_EMAIL', 'ADMIN_PASSWORD']) {
    if (!process.env[key]) throw new Error(`Configure ${key} neste ambiente antes do deploy.`);
  }

  // Compilation must succeed before changing the database.
  await run('npm', ['run', 'lint']);
  await run('npm', ['run', 'typecheck']);
  await run('npm', ['run', 'build']);

  const connection = await createConnection(url.replace(/^mysql:/, 'mariadb:'));
  const lockName = `nascentes-deploy:${new URL(url).pathname}`.slice(0, 64);
  try {
    console.log('Build concluído. Aguardando trava de implantação do banco deste ambiente...');
    const rows = await connection.query('SELECT GET_LOCK(?, 120) AS acquired', [lockName]);
    if (Number(rows[0]?.acquired) !== 1) throw new Error('Outra implantação está alterando este banco. Tente novamente.');
    try {
      await run('prisma', ['migrate', 'deploy']);
      await run('npm', ['run', 'db:seed']);
      console.log('Banco preparado. Migrações e administrador inicial verificados.');
    } finally {
      await connection.query('SELECT RELEASE_LOCK(?)', [lockName]);
    }
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Falha na preparação do deploy.';
  console.error(message.replace(/(?:mysql|mariadb):\/\/\S+/g, '[conexão omitida]'));
  process.exitCode = 1;
});
