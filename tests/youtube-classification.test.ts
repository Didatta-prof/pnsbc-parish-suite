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
import { FALLBACK_YOUTUBE_VIDEOS } from '../shared/defaultData';
import type { StreamItem } from '../shared/types';

test('parseDateFromTitle parses DD/MM/YYYY and applies explicit DD/MM year inference rule', () => {
  const dec11 = new Date('2026-12-11T12:00:00Z');

  const full = parseDateFromTitle('Santa Missa - 12/12/2026', dec11);
  assert.equal(full.scheduledDate, '2026-12-12');

  const withTime = parseDateFromTitle('Santa Missa - 12/12/2026 - 19:30', dec11);
  assert.equal(withTime.scheduledDate, '2026-12-12');
  assert.equal(withTime.scheduledTime, '19:30');

  const shortSameYear = parseDateFromTitle('Missa Solene 12/12 às 19h', dec11);
  assert.equal(shortSameYear.scheduledDate, '2026-12-12');
  assert.equal(shortSameYear.scheduledTime, '19:00');

  // > 180 days in the past from 2026-12-11 rolls to 2027
  const januaryRollover = parseDateFromTitle('Santa Missa de Ano Novo - 05/01', dec11);
  assert.equal(januaryRollover.scheduledDate, '2027-01-05');

  // Within 180 days in the past stays in current year
  const recentPast = parseDateFromTitle('Santa Missa - 10/12', dec11);
  assert.equal(recentPast.scheduledDate, '2026-12-10');
});

test('classifyPlayerResponse classifies scheduled/upcoming, live, past, and fallback safety net', () => {
  const now = new Date('2026-12-11T12:00:00Z');

  // 1. Scheduled / upcoming stream (exact YouTube LIVE_STREAM_OFFLINE markers)
  const upcomingRes = classifyPlayerResponse(
    {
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
    },
    'Santa Missa - 12/12/2026',
    undefined,
    '1lwsJyZXNpU',
    now
  );
  assert.equal(upcomingRes.status, 'upcoming');
  assert.equal(upcomingRes.scheduledDate, '2026-12-12');
  assert.equal(upcomingRes.status === 'live', false);
  assert.equal(upcomingRes.status === 'upcoming', true);

  // 2. Live stream via videoDetails.isLive === true
  const liveViaDetails = classifyPlayerResponse(
    {
      playabilityStatus: { status: 'OK' },
      videoDetails: {
        videoId: 'live1234567',
        title: 'Santa Missa Ao Vivo',
        isLive: true,
        lengthSeconds: '0',
      },
    },
    'Santa Missa Ao Vivo',
    undefined,
    'live1234567',
    now
  );
  assert.equal(liveViaDetails.status, 'live');

  // 3. Live stream via liveBroadcastDetails.isLiveNow === true
  const liveViaBroadcast = classifyPlayerResponse(
    {
      playabilityStatus: { status: 'OK' },
      videoDetails: {
        videoId: 'live7654321',
        title: 'Adoração ao Santíssimo',
        lengthSeconds: '0',
      },
      microformat: {
        playerMicroformatRenderer: {
          liveBroadcastDetails: {
            isLiveNow: true,
            startTimestamp: '2026-12-11T21:00:00Z',
          },
        },
      },
    },
    'Adoração ao Santíssimo',
    undefined,
    'live7654321',
    now
  );
  assert.equal(liveViaBroadcast.status, 'live');

  // 4. Past stream (playabilityStatus.status === 'OK', lengthSeconds: '5120', endTimestamp present)
  const pastRes = classifyPlayerResponse(
    {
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
    },
    '2º Domingo do Advento — Santa Missa',
    undefined,
    'n0eo8jQEEAI',
    now
  );
  assert.equal(pastRes.status, 'past');
  assert.equal(pastRes.confirmedPast, true);

  // 5. Safety net: unconfirmed past with future title date stays upcoming
  const safetyRes = classifyPlayerResponse(
    {
      playabilityStatus: { status: 'UNPLAYABLE' },
      videoDetails: { title: 'Santa Missa - 12/12/2026', lengthSeconds: '0' },
    },
    'Santa Missa - 12/12/2026',
    undefined,
    '1lwsJyZXNpU',
    now
  );
  assert.equal(safetyRes.status, 'upcoming');
  assert.equal(safetyRes.scheduledDate, '2026-12-12');
});

test('FALLBACK_YOUTUBE_VIDEOS conforms to StreamItem and classifies 1lwsJyZXNpU as upcoming', () => {
  const scheduled = FALLBACK_YOUTUBE_VIDEOS.find((v) => v.videoId === '1lwsJyZXNpU');
  assert.ok(scheduled, 'FALLBACK_YOUTUBE_VIDEOS must contain 1lwsJyZXNpU');
  assert.equal(scheduled.status, 'upcoming');
  assert.equal(scheduled.isUpcoming, true);
  assert.equal(scheduled.isLive, false);
  assert.equal(scheduled.scheduledDate, '2026-12-12');
});

describeYoutubeApiTests();

function describeYoutubeApiTests() {
  let tmpRoot = '';
  let server: Server;
  let baseUrl = '';
  const ADMIN_PIN = 'test-pin-1234';
  const originalFetch = globalThis.fetch;

  before(async () => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pnsbc-yt-test-'));
    const dataDir = path.join(tmpRoot, 'data');
    const uploadsDir = path.join(tmpRoot, 'uploads');

    // Intercept outbound YouTube network calls so tests are deterministic and fast
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith(baseUrl)) {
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
        return new Response(xml, { status: 200, headers: { 'Content-Type': 'application/xml' } });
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

  test('/api/youtube separates upcoming from past and enforces statusOverride, hidden, manual create, and delete', async () => {
    const adminHeaders = {
      'Content-Type': 'application/json',
      'x-admin-pin': ADMIN_PIN,
    };

    // 1. Initial /api/youtube check
    const ytRes1 = await fetch(`${baseUrl}/api/youtube`);
    assert.equal(ytRes1.status, 200);
    const yt1 = (await ytRes1.json()) as {
      channelId: string;
      live: StreamItem[];
      upcoming: StreamItem[];
      past: StreamItem[];
      items: StreamItem[];
    };

    assert.ok(Array.isArray(yt1.live));
    assert.ok(Array.isArray(yt1.upcoming));
    assert.ok(Array.isArray(yt1.past));
    assert.ok(Array.isArray(yt1.items));

    // No upcoming item ever appears in past
    assert.equal(
      yt1.past.some((item) => item.status === 'upcoming' || item.isUpcoming === true),
      false,
      'No upcoming item may ever appear in past'
    );
    const upcoming1212 = yt1.upcoming.find((i) => i.videoId === '1lwsJyZXNpU');
    assert.ok(upcoming1212, '1lwsJyZXNpU must appear in upcoming');
    assert.equal(upcoming1212.scheduledDate, '2026-12-12');
    assert.equal(upcoming1212.isLive, false);
    assert.equal(upcoming1212.isUpcoming, true);
    assert.equal(
      yt1.past.some((i) => i.videoId === '1lwsJyZXNpU'),
      false,
      '1lwsJyZXNpU must NOT appear in past'
    );

    // 2. Create a manual scheduled stream
    const createRes = await fetch(`${baseUrl}/api/admin/streams`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        id: 'manualTest01',
        videoId: 'manualTest01',
        title: 'Missa Solene Natalina - 24/12/2026',
        statusOverride: 'upcoming',
        scheduledDate: '2026-12-24',
        scheduledTime: '20:00',
      }),
    });
    assert.equal(createRes.status, 201);

    const yt2 = (await (await fetch(`${baseUrl}/api/youtube`)).json()) as typeof yt1;
    const manualInUpcoming = yt2.upcoming.find((i) => i.videoId === 'manualTest01');
    assert.ok(manualInUpcoming, 'Manual scheduled stream must appear in /api/youtube upcoming');
    assert.equal(manualInUpcoming.isUpcoming, true);
    assert.equal(manualInUpcoming.isLive, false);
    assert.equal(yt2.past.some((i) => i.videoId === 'manualTest01'), false);

    // 3. Override statusOverride -> 'live', then 'past', then 'upcoming'
    const toLiveRes = await fetch(`${baseUrl}/api/admin/streams/manualTest01`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ statusOverride: 'live' }),
    });
    assert.equal(toLiveRes.status, 200);
    const ytLive = (await (await fetch(`${baseUrl}/api/youtube`)).json()) as typeof yt1;
    const liveItem = ytLive.live.find((i) => i.videoId === 'manualTest01');
    assert.ok(liveItem, 'Override to live must move item into live');
    assert.equal(liveItem.isLive, true);
    assert.equal(liveItem.isUpcoming, false);

    const toPastRes = await fetch(`${baseUrl}/api/admin/streams/manualTest01`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ statusOverride: 'past' }),
    });
    assert.equal(toPastRes.status, 200);
    const ytPast = (await (await fetch(`${baseUrl}/api/youtube`)).json()) as typeof yt1;
    const pastItem = ytPast.past.find((i) => i.videoId === 'manualTest01');
    assert.ok(pastItem, 'Override to past must move item into past');
    assert.equal(pastItem.isLive, false);
    assert.equal(pastItem.isUpcoming, false);

    const backToUpcomingRes = await fetch(`${baseUrl}/api/admin/streams/manualTest01`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ statusOverride: 'upcoming' }),
    });
    assert.equal(backToUpcomingRes.status, 200);
    const ytUpcomingAgain = (await (await fetch(`${baseUrl}/api/youtube`)).json()) as typeof yt1;
    assert.ok(ytUpcomingAgain.upcoming.some((i) => i.videoId === 'manualTest01'));
    assert.equal(ytUpcomingAgain.past.some((i) => i.videoId === 'manualTest01'), false);

    // 4. Hide stream -> hidden from GET /api/youtube, still visible in GET /api/admin/youtube
    const hideRes = await fetch(`${baseUrl}/api/admin/streams/manualTest01`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ hidden: true }),
    });
    assert.equal(hideRes.status, 200);

    const ytHidden = (await (await fetch(`${baseUrl}/api/youtube`)).json()) as typeof yt1;
    assert.equal(
      ytHidden.items.some((i) => i.videoId === 'manualTest01'),
      false,
      'Hidden stream must not appear in public GET /api/youtube'
    );

    const adminYtHidden = (await (
      await fetch(`${baseUrl}/api/admin/youtube`, { headers: { 'x-admin-pin': ADMIN_PIN } })
    ).json()) as typeof yt1;
    const adminFound = adminYtHidden.items.find((i) => i.videoId === 'manualTest01');
    assert.ok(adminFound, 'Hidden stream must still appear in GET /api/admin/youtube');
    assert.equal(adminFound.hidden, true);

    // 5. Delete stream -> removed from both GET /api/youtube and GET /api/admin/youtube
    const delRes = await fetch(`${baseUrl}/api/admin/streams/manualTest01`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': ADMIN_PIN },
    });
    assert.equal(delRes.status, 200);

    const ytAfterDel = (await (await fetch(`${baseUrl}/api/youtube`)).json()) as typeof yt1;
    assert.equal(ytAfterDel.items.some((i) => i.videoId === 'manualTest01'), false);

    const adminYtAfterDel = (await (
      await fetch(`${baseUrl}/api/admin/youtube`, { headers: { 'x-admin-pin': ADMIN_PIN } })
    ).json()) as typeof yt1;
    assert.equal(adminYtAfterDel.items.some((i) => i.videoId === 'manualTest01'), false);
  });
}
