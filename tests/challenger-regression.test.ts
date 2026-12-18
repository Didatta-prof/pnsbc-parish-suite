import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';

process.env.NODE_ENV = 'test';
process.env.PNSBC_NO_LISTEN = '1';

import {
  classifyPlayerResponse,
  createApp,
  parseDateFromTitle,
} from '../server';
import type { ParishDatabase, StreamItem } from '../shared/types';

let tmpRoot = '';
let server: Server;
let baseUrl = '';
const ADMIN_PIN = 'challenger-pin';
const originalFetch = globalThis.fetch;

function adminHeaders(json = true): Record<string, string> {
  return json
    ? { 'Content-Type': 'application/json', 'x-admin-pin': ADMIN_PIN }
    : { 'x-admin-pin': ADMIN_PIN };
}

before(async () => {
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pnsbc-challenger-'));
  const dataDir = path.join(tmpRoot, 'data');
  const uploadsDir = path.join(tmpRoot, 'uploads');

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    if (baseUrl && url.startsWith(baseUrl)) {
      return originalFetch(input, init);
    }
    if (url.includes('youtube.com/feeds/videos.xml')) {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <yt:videoId>1lwsJyZXNpU</yt:videoId>
    <title>Santa Missa - 12/12/2026</title>
    <published>2026-12-11T01:17:40+00:00</published>
  </entry>
  <entry>
    <yt:videoId>n0eo8jQEEAI</yt:videoId>
    <title>2º Domingo do Advento — Santa Missa</title>
    <published>2026-12-07T11:47:58+00:00</published>
  </entry>
</feed>`;
      return new Response(xml, {
        status: 200,
        headers: { 'Content-Type': 'application/xml' },
      });
    }
    if (url.includes('youtube.com/channel/') && url.endsWith('/live')) {
      return new Response('<html><title>Canal</title></html>', { status: 200 });
    }
    if (url.includes('youtube.com/watch?v=1lwsJyZXNpU')) {
      const player = {
        playabilityStatus: { status: 'LIVE_STREAM_OFFLINE' },
        videoDetails: {
          videoId: '1lwsJyZXNpU',
          title: 'Santa Missa - 12/12/2026',
          isUpcoming: true,
          isLiveContent: true,
          lengthSeconds: '0',
        },
        microformat: {
          playerMicroformatRenderer: {
            liveBroadcastDetails: { isLiveNow: false },
          },
        },
      };
      return new Response(
        `<script>var ytInitialPlayerResponse = ${JSON.stringify(player)};</script>`,
        { status: 200 }
      );
    }
    if (url.includes('youtube.com/watch?v=n0eo8jQEEAI')) {
      const player = {
        playabilityStatus: { status: 'OK' },
        videoDetails: {
          videoId: 'n0eo8jQEEAI',
          title: '2º Domingo do Advento — Santa Missa',
          isLiveContent: true,
          lengthSeconds: '5120',
        },
        microformat: {
          playerMicroformatRenderer: {
            liveBroadcastDetails: {
              isLiveNow: false,
              endTimestamp: '2026-12-07T11:47:58Z',
            },
          },
        },
      };
      return new Response(
        `<script>var ytInitialPlayerResponse = ${JSON.stringify(player)};</script>`,
        { status: 200 }
      );
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  const app = createApp({ dataDir, uploadsDir, adminPin: ADMIN_PIN });
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  globalThis.fetch = originalFetch;
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
  if (tmpRoot && fs.existsSync(tmpRoot)) {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('REGRESSION: partial PUT /api/admin/streams/:id without title must preserve YouTube RSS stream title', async () => {
  const initialRes = await fetch(`${baseUrl}/api/youtube`);
  assert.equal(initialRes.status, 200);
  const initialYt = (await initialRes.json()) as { items: StreamItem[] };
  const target = initialYt.items.find((i) => i.videoId === '1lwsJyZXNpU');
  assert.ok(target);
  assert.equal(target.title, 'Santa Missa - 12/12/2026');

  // Hide without resending title
  const hideRes = await fetch(`${baseUrl}/api/admin/streams/1lwsJyZXNpU`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ hidden: true }),
  });
  assert.equal(hideRes.status, 200);

  // Unhide without resending title
  const unhideRes = await fetch(`${baseUrl}/api/admin/streams/1lwsJyZXNpU`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ hidden: false }),
  });
  assert.equal(unhideRes.status, 200);

  const afterUnhide = (await (await fetch(`${baseUrl}/api/youtube`)).json()) as {
    items: StreamItem[];
  };
  const restored = afterUnhide.items.find((i) => i.videoId === '1lwsJyZXNpU');
  assert.ok(restored);
  assert.equal(
    restored.title,
    'Santa Missa - 12/12/2026',
    'Partial PUT /api/admin/streams/:id must not clobber RSS title with default fallback'
  );

  // Override statusOverride -> 'live' without resending title
  const ovRes = await fetch(`${baseUrl}/api/admin/streams/n0eo8jQEEAI`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ statusOverride: 'live' }),
  });
  assert.equal(ovRes.status, 200);

  const afterOv = (await (await fetch(`${baseUrl}/api/youtube`)).json()) as {
    live: StreamItem[];
  };
  const liveItem = afterOv.live.find((i) => i.videoId === 'n0eo8jQEEAI');
  assert.ok(liveItem);
  assert.equal(
    liveItem.title,
    '2º Domingo do Advento — Santa Missa',
    'Status override without title must preserve original YouTube title'
  );
});

test('REGRESSION: POST /api/admin/upload rejects non-image HTML/SVG files and returns JSON error on invalid upload', async () => {
  const htmlForm = new FormData();
  htmlForm.append(
    'image',
    new Blob(['<html><script>alert(1)</script></html>'], { type: 'text/html' }),
    'evil.html'
  );
  const htmlRes = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: adminHeaders(false),
    body: htmlForm,
  });
  assert.ok(
    htmlRes.status >= 400 && htmlRes.status < 500,
    `Expected 4xx rejection for .html upload, got ${htmlRes.status}`
  );

  const svgForm = new FormData();
  svgForm.append(
    'image',
    new Blob(['<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'], {
      type: 'image/svg+xml',
    }),
    'xss.svg'
  );
  const svgRes = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: adminHeaders(false),
    body: svgForm,
  });
  assert.ok(
    svgRes.status >= 400 && svgRes.status < 500,
    `Expected 4xx rejection for .svg upload, got ${svgRes.status}`
  );

  const wrongFieldForm = new FormData();
  wrongFieldForm.append(
    'file',
    new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' }),
    'photo.jpg'
  );
  const wrongFieldRes = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: adminHeaders(false),
    body: wrongFieldForm,
  });
  assert.equal(
    wrongFieldRes.status,
    400,
    `Expected 400 JSON error for unexpected upload field, got ${wrongFieldRes.status}`
  );
  assert.match(wrongFieldRes.headers.get('content-type') || '', /application\/json/i);
});

test('boundary: hiding all missas and all galeria albums returns empty arrays cleanly and concurrent intentions do not lose writes', async () => {
  const before = (await (await fetch(`${baseUrl}/api/parish`)).json()) as ParishDatabase;
  const startIntentCount = before.intencoes.length;

  const conc = await Promise.all(
    Array.from({ length: 20 }, (_, idx) =>
      fetch(`${baseUrl}/api/intentions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texto: `Intenção concorrente ${idx}`,
          tipo: 'Geral',
          solicitante: `Fiel ${idx}`,
        }),
      })
    )
  );
  assert.ok(conc.every((r) => r.status === 201));

  const adminDb = (await (
    await fetch(`${baseUrl}/api/admin/parish`, { headers: adminHeaders(false) })
  ).json()) as ParishDatabase;
  assert.equal(adminDb.intencoes.length, startIntentCount + 20);

  for (const m of adminDb.missas) {
    const r = await fetch(`${baseUrl}/api/admin/missas/${m.id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ hidden: true, ativo: false }),
    });
    assert.equal(r.status, 200);
  }
  for (const g of adminDb.galeria) {
    const r = await fetch(`${baseUrl}/api/admin/galeria/${g.id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ hidden: true, ativo: false }),
    });
    assert.equal(r.status, 200);
  }

  const pubAfterHideAll = (await (await fetch(`${baseUrl}/api/parish`)).json()) as ParishDatabase;
  assert.equal(pubAfterHideAll.missas.length, 0);
  assert.equal(pubAfterHideAll.galeria.length, 0);
});

test('boundary: YouTube parseDateFromTitle & classifyPlayerResponse edge cases', () => {
  const dec11 = new Date('2026-12-11T12:00:00Z');
  const dec31 = new Date('2026-12-31T12:00:00Z');

  assert.deepEqual(parseDateFromTitle('Missa 12/12 às 19h', dec11), {
    scheduledDate: '2026-12-12',
    scheduledTime: '19:00',
  });
  assert.deepEqual(parseDateFromTitle('Missa de Natal 25/12', dec11), {
    scheduledDate: '2026-12-25',
    scheduledTime: undefined,
  });
  assert.deepEqual(parseDateFromTitle('01/01', dec31), {
    scheduledDate: '2027-01-01',
    scheduledTime: undefined,
  });
  assert.equal(parseDateFromTitle('Missa 31/02/2026', dec11).scheduledDate, undefined);

  assert.equal(
    classifyPlayerResponse(
      { videoDetails: { title: 'Missa', isUpcoming: true, lengthSeconds: '120' } },
      'Fallback',
      undefined,
      'abc12345678',
      dec11
    ).status,
    'upcoming'
  );
  assert.equal(
    classifyPlayerResponse(
      {
        playabilityStatus: { status: 'OK' },
        videoDetails: { title: 'Missa' },
        microformat: {
          playerMicroformatRenderer: { liveBroadcastDetails: { isLiveNow: true } },
        },
      },
      'Fallback',
      undefined,
      'abc12345678',
      dec11
    ).status,
    'live'
  );
  assert.equal(
    classifyPlayerResponse(
      {
        playabilityStatus: { status: 'LIVE_STREAM_OFFLINE' },
        videoDetails: { title: 'Missa', isUpcoming: false, lengthSeconds: '100' },
      },
      'Fallback',
      undefined,
      'abc12345678',
      dec11
    ).status,
    'upcoming'
  );
});
