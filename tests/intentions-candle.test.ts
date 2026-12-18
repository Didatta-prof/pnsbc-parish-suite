import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';

process.env.NODE_ENV = 'test';
process.env.PNSBC_NO_LISTEN = '1';

import { createApp } from '../server';
import { buildIntentionsPrintHtml } from '../admin/components/intentionsPrint';
import type { ParishDatabase } from '../shared/types';

let tmpRoot = '';
let server: Server;
let baseUrl = '';
const ADMIN_PIN = '5678';

function diffDaysYmd(start: string, end: string): number {
  const a = new Date(`${start}T12:00:00Z`).getTime();
  const b = new Date(`${end}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

before(async () => {
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pnsbc-intentions-test-'));
  const app = createApp({
    dataDir: path.join(tmpRoot, 'data'),
    uploadsDir: path.join(tmpRoot, 'uploads'),
    adminPin: ADMIN_PIN,
  });
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
  if (tmpRoot && fs.existsSync(tmpRoot)) {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('POST /api/intentions supports public name vs anonymous, clamps duration to 1..30 days, and strips author name in admin', async () => {
  // 1. Named public intention with 15 days
  const resNamed = await fetch(`${baseUrl}/api/intentions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      texto: 'Pela saúde da minha mãe',
      tipo: 'Saúde',
      solicitante: 'Maria Clara',
      mostrarNome: true,
      duracaoDias: 15,
    }),
  });
  assert.equal(resNamed.status, 201);
  const createdNamed = (await resNamed.json()) as any;
  assert.equal(createdNamed.solicitante, 'Maria Clara');
  assert.equal(createdNamed.anonimo, false);
  assert.equal(createdNamed.duracaoDias, 15);
  assert.equal(diffDaysYmd(createdNamed.inicio, createdNamed.fim), 15);

  // 2. Anonymous intention with >30 days (should clamp to 30)
  const resAnon = await fetch(`${baseUrl}/api/intentions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      texto: 'Pela paz no meu lar',
      tipo: 'Família',
      solicitante: 'Segredo Que Nao Deve Aparecer',
      anonimo: true,
      duracaoDias: 90,
    }),
  });
  assert.equal(resAnon.status, 201);
  const createdAnon = (await resAnon.json()) as any;
  assert.equal(createdAnon.solicitante, 'Anônimo');
  assert.equal(createdAnon.anonimo, true);
  assert.equal(createdAnon.duracaoDias, 30);
  assert.equal(diffDaysYmd(createdAnon.inicio, createdAnon.fim), 30);

  // 3. Minimum duration clamp (<1 -> 1)
  const resMin = await fetch(`${baseUrl}/api/intentions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      texto: 'Oração de um dia',
      tipo: 'Geral',
      mostrarNome: false,
      duracaoDias: 0,
    }),
  });
  assert.equal(resMin.status, 201);
  const createdMin = (await resMin.json()) as any;
  assert.equal(createdMin.duracaoDias, 1);
  assert.equal(diffDaysYmd(createdMin.inicio, createdMin.fim), 1);

  // 4. Public GET /api/parish shows Maria Clara and Anônimo
  const pubRes = await fetch(`${baseUrl}/api/parish`);
  assert.equal(pubRes.status, 200);
  const pubDb = (await pubRes.json()) as ParishDatabase;
  const pubNamed = pubDb.intencoes.find((i) => i.id === createdNamed.id);
  const pubAnon = pubDb.intencoes.find((i) => i.id === createdAnon.id);
  assert.equal(pubNamed?.solicitante, 'Maria Clara');
  assert.equal(pubAnon?.solicitante, 'Anônimo');

  // 5. Admin GET /api/admin/parish MUST NOT contain solicitante for app-submitted intentions
  const adminRes = await fetch(`${baseUrl}/api/admin/parish`, {
    headers: { 'x-admin-pin': ADMIN_PIN },
  });
  assert.equal(adminRes.status, 200);
  const adminDb = (await adminRes.json()) as ParishDatabase;
  const adminNamed = adminDb.intencoes.find((i) => i.id === createdNamed.id);
  const adminAnon = adminDb.intencoes.find((i) => i.id === createdAnon.id);
  assert.ok(adminNamed);
  assert.ok(adminAnon);
  assert.equal('solicitante' in adminNamed, false);
  assert.equal('solicitante' in adminAnon, false);

  // 6. Admin hide/show preserves public solicitante while keeping admin response stripped
  const hideRes = await fetch(`${baseUrl}/api/admin/intencoes/${createdNamed.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': ADMIN_PIN },
    body: JSON.stringify({ hidden: true, aprovado: false }),
  });
  assert.equal(hideRes.status, 200);
  const hideBody = (await hideRes.json()) as any;
  assert.equal('solicitante' in hideBody, false);

  const showRes = await fetch(`${baseUrl}/api/admin/intencoes/${createdNamed.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': ADMIN_PIN },
    body: JSON.stringify({ hidden: false, aprovado: true }),
  });
  assert.equal(showRes.status, 200);

  const pubAfter = (await (await fetch(`${baseUrl}/api/parish`)).json()) as ParishDatabase;
  assert.equal(
    pubAfter.intencoes.find((i) => i.id === createdNamed.id)?.solicitante,
    'Maria Clara'
  );
});

test('buildIntentionsPrintHtml generates parish-themed printable HTML without leaking author names', () => {
  const html = buildIntentionsPrintHtml({
    items: [
      {
        id: 'i-1',
        texto: 'Pela saúde e recuperação <especial>',
        tipo: 'Saúde',
        solicitante: 'Nome Secreto',
        origem: 'app',
        duracaoDias: 10,
        inicio: '2026-12-17',
        fim: '2026-12-27',
        aprovado: true,
      },
    ],
    settings: {
      parishName: 'Paróquia Nossa Senhora do Bom Conselho',
      diocese: 'Diocese de Patos',
      cityState: 'Princesa Isabel - PB',
    },
    filterLabel: 'Somente Visíveis no App',
  });

  assert.ok(html.includes('Paróquia Nossa Senhora do Bom Conselho'));
  assert.ok(html.includes('#981618'));
  assert.ok(html.includes('#C3823E'));
  assert.ok(html.includes('Pela saúde e recuperação &lt;especial&gt;'));
  assert.ok(html.includes('17/12/2026 a 27/12/2026'));
  assert.equal(html.includes('Nome Secreto'), false);
});
