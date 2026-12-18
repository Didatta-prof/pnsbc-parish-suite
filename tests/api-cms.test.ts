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
import type { ParishDatabase } from '../shared/types';

let tmpRoot = '';
let uploadsDir = '';
let server: Server;
let baseUrl = '';
const ADMIN_PIN = '1234';

function adminHeaders(json = true): Record<string, string> {
  return json
    ? { 'Content-Type': 'application/json', 'x-admin-pin': ADMIN_PIN }
    : { 'x-admin-pin': ADMIN_PIN };
}

async function getPublicParish(): Promise<ParishDatabase> {
  const res = await fetch(`${baseUrl}/api/parish`);
  assert.equal(res.status, 200);
  return (await res.json()) as ParishDatabase;
}

async function getAdminParish(): Promise<ParishDatabase> {
  const res = await fetch(`${baseUrl}/api/admin/parish`, {
    headers: adminHeaders(false),
  });
  assert.equal(res.status, 200);
  return (await res.json()) as ParishDatabase;
}

before(async () => {
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pnsbc-cms-test-'));
  const dataDir = path.join(tmpRoot, 'data');
  uploadsDir = path.join(tmpRoot, 'uploads');

  const app = createApp({ dataDir, uploadsDir, adminPin: ADMIN_PIN });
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

test('health, auth guard, login, and PUT /api/admin/parish payload validation', async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = (await healthRes.json()) as { ok: boolean; updatedAt: string };
  assert.equal(health.ok, true);
  assert.ok(typeof health.updatedAt === 'string' && health.updatedAt.length > 0);

  // Missing PIN -> 401
  const noPinRes = await fetch(`${baseUrl}/api/admin/parish`);
  assert.equal(noPinRes.status, 401);

  // Wrong PIN -> 401
  const wrongPinRes = await fetch(`${baseUrl}/api/admin/parish`, {
    headers: { 'x-admin-pin': 'wrong' },
  });
  assert.equal(wrongPinRes.status, 401);

  // Wrong login -> 401
  const badLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin: '0000' }),
  });
  assert.equal(badLoginRes.status, 401);

  // Valid login -> 200
  const okLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin: ADMIN_PIN }),
  });
  assert.equal(okLoginRes.status, 200);
  const loginBody = (await okLoginRes.json()) as { ok: boolean };
  assert.equal(loginBody.ok, true);

  // Malformed PUT /api/admin/parish payloads -> 400
  const arrayBodyRes = await fetch(`${baseUrl}/api/admin/parish`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify(['not', 'an', 'object']),
  });
  assert.equal(arrayBodyRes.status, 400);

  const badCollectionRes = await fetch(`${baseUrl}/api/admin/parish`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ missas: 'not-an-array' }),
  });
  assert.equal(badCollectionRes.status, 400);

  const badSettingsRes = await fetch(`${baseUrl}/api/admin/parish`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ settings: 'invalid' }),
  });
  assert.equal(badSettingsRes.status, 400);
});

test('CRUD + hide/show lifecycle for missas, avisos, eventos, intencoes, catequese, pastorais, and streams', async () => {
  const collectionSpecs: Array<{
    collection: 'missas' | 'avisos' | 'eventos' | 'intencoes' | 'catequese' | 'pastorais';
    createPayload: Record<string, any>;
    editPayload: Record<string, any>;
    hidePayload: Record<string, any>;
    showPayload: Record<string, any>;
    verifyEdited: (item: any) => void;
  }> = [
    {
      collection: 'missas',
      createPayload: {
        titulo: 'Missa Votiva de Teste',
        diaSemana: 'Terça-feira',
        horario: '19:30',
        local: 'Matriz',
        celebrante: 'Pe. Teste',
        tipo: 'Missa',
        ativo: true,
      },
      editPayload: { titulo: 'Missa Votiva Editada', horario: '20:00' },
      hidePayload: { hidden: true, ativo: false },
      showPayload: { hidden: false, ativo: true },
      verifyEdited: (item) => {
        assert.equal(item.titulo, 'Missa Votiva Editada');
        assert.equal(item.horario, '20:00');
      },
    },
    {
      collection: 'avisos',
      createPayload: {
        titulo: 'Aviso Importante Teste',
        categoria: 'Geral',
        descricao: 'Descrição inicial do aviso',
        inicio: '2026-12-01',
        fim: '2026-12-31',
        destaque: true,
        ativo: true,
      },
      editPayload: { titulo: 'Aviso Editado', destaque: false },
      hidePayload: { hidden: true, ativo: false },
      showPayload: { hidden: false, ativo: true },
      verifyEdited: (item) => {
        assert.equal(item.titulo, 'Aviso Editado');
        assert.equal(item.destaque, false);
      },
    },
    {
      collection: 'eventos',
      createPayload: {
        titulo: 'Quermesse de Teste',
        categoria: 'Festa',
        data: '2026-12-22',
        horario: '20:00',
        local: 'Praça da Matriz',
        descricao: 'Descrição evento',
        imagem: '/parish-photos/matriz-praca.jpg',
        destaque: true,
        ativo: true,
      },
      editPayload: { titulo: 'Quermesse Editada', local: 'Salão Paroquial' },
      hidePayload: { hidden: true, ativo: false },
      showPayload: { hidden: false, ativo: true },
      verifyEdited: (item) => {
        assert.equal(item.titulo, 'Quermesse Editada');
        assert.equal(item.local, 'Salão Paroquial');
      },
    },
    {
      collection: 'intencoes',
      createPayload: {
        texto: 'Pela paz das famílias',
        tipo: 'Família',
        solicitante: 'Maria Teste',
        inicio: '2026-12-11',
        fim: '2026-12-18',
        aprovado: true,
      },
      editPayload: { texto: 'Pela paz das famílias editada', solicitante: 'José Teste' },
      hidePayload: { hidden: true, aprovado: false },
      showPayload: { hidden: false, aprovado: true },
      verifyEdited: (item) => {
        assert.equal(item.texto, 'Pela paz das famílias editada');
        assert.equal(item.solicitante, 'José Teste');
      },
    },
    {
      collection: 'catequese',
      createPayload: {
        turma: 'Turma Perseverança Teste',
        diaHorario: 'Sábados • 10:00',
        local: 'Sala 02',
        catequista: 'Ana Catequista',
        idadePublico: '11 a 13 anos',
        inscricoesAbertas: true,
        descricao: 'Encontro semanal',
        ativo: true,
      },
      editPayload: {
        turma: 'Turma Perseverança Editada',
        catequista: 'Ana & Pedro',
        inscricoesAbertas: false,
      },
      hidePayload: { hidden: true, ativo: false },
      showPayload: { hidden: false, ativo: true },
      verifyEdited: (item) => {
        assert.equal(item.turma, 'Turma Perseverança Editada');
        assert.equal(item.catequista, 'Ana & Pedro');
        assert.equal(item.inscricoesAbertas, false);
      },
    },
    {
      collection: 'pastorais',
      createPayload: {
        nome: 'Pastoral da Acolhida Teste',
        sigla: 'PAC',
        coordenador: 'Carlos Coordenador',
        diaHorario: 'Domingos • 18:30',
        local: 'Porta da Matriz',
        descricao: 'Acolhida dos fiéis',
        contato: '(83) 99999-1111',
        ativo: true,
      },
      editPayload: {
        nome: 'Pastoral da Acolhida Editada',
        coordenador: 'Carlos & Lucia',
        contato: '(83) 99999-2222',
      },
      hidePayload: { hidden: true, ativo: false },
      showPayload: { hidden: false, ativo: true },
      verifyEdited: (item) => {
        assert.equal(item.nome, 'Pastoral da Acolhida Editada');
        assert.equal(item.coordenador, 'Carlos & Lucia');
        assert.equal(item.contato, '(83) 99999-2222');
      },
    },
  ];

  for (const spec of collectionSpecs) {
    // Create
    const createRes = await fetch(`${baseUrl}/api/admin/${spec.collection}`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(spec.createPayload),
    });
    assert.equal(createRes.status, 201, `POST ${spec.collection} must return 201`);
    const created = (await createRes.json()) as { id: string };
    assert.ok(created.id, `Created item in ${spec.collection} must have an id`);

    // Verify in GET /api/parish
    let pub = await getPublicParish();
    assert.ok(
      (pub[spec.collection] as any[]).some((x) => x.id === created.id),
      `${spec.collection} item must appear in GET /api/parish after creation`
    );

    // Edit
    const editRes = await fetch(`${baseUrl}/api/admin/${spec.collection}/${created.id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(spec.editPayload),
    });
    assert.equal(editRes.status, 200);
    pub = await getPublicParish();
    const editedItem = (pub[spec.collection] as any[]).find((x) => x.id === created.id);
    assert.ok(editedItem, `Edited ${spec.collection} item must appear in GET /api/parish`);
    spec.verifyEdited(editedItem);

    // Hide -> absent from GET /api/parish, present in GET /api/admin/parish
    const hideRes = await fetch(`${baseUrl}/api/admin/${spec.collection}/${created.id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(spec.hidePayload),
    });
    assert.equal(hideRes.status, 200);
    pub = await getPublicParish();
    assert.equal(
      (pub[spec.collection] as any[]).some((x) => x.id === created.id),
      false,
      `Hidden ${spec.collection} item must not appear in GET /api/parish`
    );
    const adminDbWhileHidden = await getAdminParish();
    assert.ok(
      (adminDbWhileHidden[spec.collection] as any[]).some((x) => x.id === created.id),
      `Hidden ${spec.collection} item must still exist in GET /api/admin/parish`
    );

    // Show -> present again in GET /api/parish
    const showRes = await fetch(`${baseUrl}/api/admin/${spec.collection}/${created.id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(spec.showPayload),
    });
    assert.equal(showRes.status, 200);
    pub = await getPublicParish();
    assert.ok(
      (pub[spec.collection] as any[]).some((x) => x.id === created.id),
      `Shown ${spec.collection} item must reappear in GET /api/parish`
    );

    // Delete -> absent from both GET /api/parish and GET /api/admin/parish
    const delRes = await fetch(`${baseUrl}/api/admin/${spec.collection}/${created.id}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    assert.equal(delRes.status, 200);
    pub = await getPublicParish();
    assert.equal(
      (pub[spec.collection] as any[]).some((x) => x.id === created.id),
      false,
      `Deleted ${spec.collection} item must not appear in GET /api/parish`
    );
    const adminDbAfterDel = await getAdminParish();
    assert.equal(
      (adminDbAfterDel[spec.collection] as any[]).some((x) => x.id === created.id),
      false,
      `Deleted ${spec.collection} item must not exist in GET /api/admin/parish`
    );
  }

  // Streams lifecycle in ParishDatabase (/api/parish.streams)
  const streamCreateRes = await fetch(`${baseUrl}/api/admin/streams`, {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify({
      id: 'streamCms01',
      videoId: 'streamCms01',
      title: 'Missa CMS Teste',
      statusOverride: 'upcoming',
      scheduledDate: '2026-12-25',
    }),
  });
  assert.equal(streamCreateRes.status, 201);

  let pubStreams = (await getPublicParish()).streams || [];
  assert.ok(pubStreams.some((s) => s.id === 'streamCms01'));

  await fetch(`${baseUrl}/api/admin/streams/streamCms01`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ title: 'Missa CMS Editada', hidden: true }),
  });
  pubStreams = (await getPublicParish()).streams || [];
  assert.equal(pubStreams.some((s) => s.id === 'streamCms01'), false);

  await fetch(`${baseUrl}/api/admin/streams/streamCms01`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ hidden: false }),
  });
  pubStreams = (await getPublicParish()).streams || [];
  const visibleStream = pubStreams.find((s) => s.id === 'streamCms01');
  assert.ok(visibleStream);
  assert.equal(visibleStream.title, 'Missa CMS Editada');

  const delStreamRes = await fetch(`${baseUrl}/api/admin/streams/streamCms01`, {
    method: 'DELETE',
    headers: adminHeaders(false),
  });
  assert.equal(delStreamRes.status, 200);
  pubStreams = (await getPublicParish()).streams || [];
  assert.equal(pubStreams.some((s) => s.id === 'streamCms01'), false);
});

test('galeria albums + nested fotos create/edit/hide/show/delete lifecycle', async () => {
  // Create album
  const albumRes = await fetch(`${baseUrl}/api/admin/galeria`, {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify({
      titulo: 'Álbum Teste Festa',
      ano: '2026',
      capa: '/parish-photos/padroeira-festa.jpg',
      descricao: 'Fotos de teste',
      fotos: [],
      ativo: true,
    }),
  });
  assert.equal(albumRes.status, 201);
  const album = (await albumRes.json()) as { id: string };

  // Edit album
  const editAlbumRes = await fetch(`${baseUrl}/api/admin/galeria/${album.id}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ titulo: 'Álbum Teste Editado' }),
  });
  assert.equal(editAlbumRes.status, 200);

  // Add nested photo
  const addFotoRes = await fetch(`${baseUrl}/api/admin/galeria/${album.id}/fotos`, {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify({
      url: '/parish-photos/matriz-fachada-dia.jpg',
      legenda: 'Fachada dia',
    }),
  });
  assert.equal(addFotoRes.status, 201);
  const foto = (await addFotoRes.json()) as { id: string };

  // Edit nested photo legend
  const editFotoRes = await fetch(`${baseUrl}/api/admin/galeria/${album.id}/fotos/${foto.id}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ legenda: 'Fachada dia atualizada' }),
  });
  assert.equal(editFotoRes.status, 200);

  let pub = await getPublicParish();
  let pubAlbum = pub.galeria.find((a) => a.id === album.id);
  assert.ok(pubAlbum);
  assert.equal(pubAlbum.titulo, 'Álbum Teste Editado');
  assert.equal(pubAlbum.fotos.length, 1);
  assert.equal(pubAlbum.fotos[0].legenda, 'Fachada dia atualizada');

  // Hide nested photo -> excluded from GET /api/parish album.fotos, retained in /api/admin/parish
  const hideFotoRes = await fetch(`${baseUrl}/api/admin/galeria/${album.id}/fotos/${foto.id}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ hidden: true }),
  });
  assert.equal(hideFotoRes.status, 200);
  pub = await getPublicParish();
  pubAlbum = pub.galeria.find((a) => a.id === album.id);
  assert.ok(pubAlbum);
  assert.equal(pubAlbum.fotos.length, 0, 'Hidden nested photo must be filtered from GET /api/parish');

  const adminDb = await getAdminParish();
  const adminAlbum = adminDb.galeria.find((a) => a.id === album.id);
  assert.ok(adminAlbum);
  assert.equal(adminAlbum.fotos.length, 1, 'Hidden nested photo must remain in GET /api/admin/parish');

  // Show nested photo
  await fetch(`${baseUrl}/api/admin/galeria/${album.id}/fotos/${foto.id}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ hidden: false }),
  });
  pub = await getPublicParish();
  assert.equal(pub.galeria.find((a) => a.id === album.id)?.fotos.length, 1);

  // Hide entire album
  await fetch(`${baseUrl}/api/admin/galeria/${album.id}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ hidden: true }),
  });
  pub = await getPublicParish();
  assert.equal(pub.galeria.some((a) => a.id === album.id), false);

  // Show album again
  await fetch(`${baseUrl}/api/admin/galeria/${album.id}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ hidden: false }),
  });
  pub = await getPublicParish();
  assert.ok(pub.galeria.some((a) => a.id === album.id));

  // Delete nested photo
  const delFotoRes = await fetch(`${baseUrl}/api/admin/galeria/${album.id}/fotos/${foto.id}`, {
    method: 'DELETE',
    headers: adminHeaders(false),
  });
  assert.equal(delFotoRes.status, 200);
  pub = await getPublicParish();
  assert.equal(pub.galeria.find((a) => a.id === album.id)?.fotos.length, 0);

  // Delete album
  const delAlbumRes = await fetch(`${baseUrl}/api/admin/galeria/${album.id}`, {
    method: 'DELETE',
    headers: adminHeaders(false),
  });
  assert.equal(delAlbumRes.status, 200);
  pub = await getPublicParish();
  assert.equal(pub.galeria.some((a) => a.id === album.id), false);
});

test('upload image, local-photos listing, public intentions, and settings.heroImageUrl / dailyWord updates', async () => {
  // 1. Upload a minimal valid JPEG
  const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);
  const form = new FormData();
  form.append('image', new Blob([jpegBytes], { type: 'image/jpeg' }), 'igreja-teste.jpg');

  const uploadRes = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: adminHeaders(false),
    body: form,
  });
  assert.equal(uploadRes.status, 200);
  const uploadData = (await uploadRes.json()) as { url: string };
  assert.ok(uploadData.url.startsWith('/uploads/'));

  const filename = uploadData.url.replace('/uploads/', '');
  assert.ok(fs.existsSync(path.join(uploadsDir, filename)), 'Uploaded file must exist in uploadsDir');

  // Verify static serving of uploaded image
  const servedRes = await fetch(`${baseUrl}${uploadData.url}`);
  assert.equal(servedRes.status, 200);

  // 2. GET /api/admin/local-photos
  const localPhotosRes = await fetch(`${baseUrl}/api/admin/local-photos`, {
    headers: adminHeaders(false),
  });
  assert.equal(localPhotosRes.status, 200);
  const localPhotos = (await localPhotosRes.json()) as {
    parishPhotos: string[];
    uploads: string[];
    photos: string[];
  };
  assert.ok(localPhotos.parishPhotos.length >= 10);
  assert.ok(localPhotos.uploads.includes(uploadData.url));
  assert.ok(localPhotos.photos.includes(uploadData.url));

  // 3. Update settings.heroImageUrl and dailyWord via PUT /api/admin/parish
  const updateRes = await fetch(`${baseUrl}/api/admin/parish`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({
      settings: {
        heroImageUrl: '/parish-photos/matriz-fachada-dia.jpg',
      },
      dailyWord: {
        referencia: 'Salmo 23, 1',
        texto: 'O Senhor é o meu pastor, nada me faltará.',
        reflexao: 'Confiança plena na providência divina.',
      },
    }),
  });
  assert.equal(updateRes.status, 200);

  const pub = await getPublicParish();
  assert.equal(pub.settings.heroImageUrl, '/parish-photos/matriz-fachada-dia.jpg');
  assert.equal(pub.dailyWord.referencia, 'Salmo 23, 1');
  assert.equal(pub.dailyWord.texto, 'O Senhor é o meu pastor, nada me faltará.');

  // 4. Public intention submission POST /api/intentions
  const badIntent = await fetch(`${baseUrl}/api/intentions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto: '   ' }),
  });
  assert.equal(badIntent.status, 400);

  const intentRes = await fetch(`${baseUrl}/api/intentions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      texto: 'Ação de graças pela comunidade',
      tipo: 'Ação de Graças',
      solicitante: 'João',
    }),
  });
  assert.equal(intentRes.status, 201);
  const createdIntent = (await intentRes.json()) as { id: string };
  const pubAfterIntent = await getPublicParish();
  assert.ok(pubAfterIntent.intencoes.some((i) => i.id === createdIntent.id));
});
