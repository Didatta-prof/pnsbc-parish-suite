import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_PARISH_DB } from '../shared/defaultData';
import type { ParishDatabase } from '../shared/types';

const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const PARISH_PHOTOS_DIR = path.join(PUBLIC_DIR, 'parish-photos');

const EXPECTED_PARISH_PHOTOS = [
  'matriz-fachada-noite.jpg',
  'matriz-fachada-dia.jpg',
  'matriz-praca.jpg',
  'matriz-aerea.jpg',
  'matriz-altar-interior.jpg',
  'padroeira-banner.jpg',
  'padroeira-festa.jpg',
  'celebracao-missa-1.jpg',
  'celebracao-missa-2.jpg',
  'celebracao-missa-3.jpg',
];

function collectParishPhotoPaths(value: unknown, out: Set<string> = new Set()): Set<string> {
  if (typeof value === 'string') {
    if (value.startsWith('/parish-photos/')) {
      out.add(value);
    }
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectParishPhotoPaths(item, out);
    }
    return out;
  }
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) {
      collectParishPhotoPaths(v, out);
    }
  }
  return out;
}

test('all 10 real parish photos exist in public/parish-photos/, are > 10 KB, and have valid JPEG magic bytes', () => {
  assert.ok(fs.existsSync(PARISH_PHOTOS_DIR), 'public/parish-photos/ directory must exist');

  for (const filename of EXPECTED_PARISH_PHOTOS) {
    const filePath = path.join(PARISH_PHOTOS_DIR, filename);
    assert.ok(fs.existsSync(filePath), `Expected parish photo to exist: ${filename}`);

    const stat = fs.statSync(filePath);
    assert.ok(
      stat.size > 10 * 1024,
      `Expected ${filename} to be larger than 10 KB, got ${stat.size} bytes`
    );

    const fd = fs.openSync(filePath, 'r');
    try {
      const header = Buffer.alloc(3);
      const bytesRead = fs.readSync(fd, header, 0, 3, 0);
      assert.equal(bytesRead, 3, `Expected to read 3 header bytes from ${filename}`);
      assert.equal(header[0], 0xff, `${filename} byte 0 must be 0xFF (JPEG SOI)`);
      assert.equal(header[1], 0xd8, `${filename} byte 1 must be 0xD8 (JPEG SOI)`);
      assert.equal(header[2], 0xff, `${filename} byte 2 must be 0xFF (JPEG marker)`);
    } finally {
      fs.closeSync(fd);
    }
  }
});

test('zero images.unsplash.com references exist in shared/defaultData.ts or data/parish-db.json', () => {
  const defaultDataSource = fs.readFileSync(
    path.join(ROOT_DIR, 'shared', 'defaultData.ts'),
    'utf-8'
  );
  const parishDbSource = fs.readFileSync(
    path.join(ROOT_DIR, 'data', 'parish-db.json'),
    'utf-8'
  );

  assert.equal(
    /images\.unsplash\.com/i.test(defaultDataSource),
    false,
    'shared/defaultData.ts must not contain images.unsplash.com'
  );
  assert.equal(
    /unsplash\.com/i.test(defaultDataSource),
    false,
    'shared/defaultData.ts must not contain unsplash.com'
  );
  assert.equal(
    /images\.unsplash\.com/i.test(parishDbSource),
    false,
    'data/parish-db.json must not contain images.unsplash.com'
  );
  assert.equal(
    /unsplash\.com/i.test(parishDbSource),
    false,
    'data/parish-db.json must not contain unsplash.com'
  );
});

test('every /parish-photos/... path in DEFAULT_PARISH_DB and data/parish-db.json resolves to an existing file in public/', () => {
  const defaultPaths = collectParishPhotoPaths(DEFAULT_PARISH_DB);
  assert.ok(defaultPaths.size >= 10, 'DEFAULT_PARISH_DB should reference all local parish photos');
  assert.ok(
    DEFAULT_PARISH_DB.settings.heroImageUrl?.startsWith('/parish-photos/'),
    'DEFAULT_PARISH_DB.settings.heroImageUrl must point to a local /parish-photos/ asset'
  );

  for (const relUrl of defaultPaths) {
    const resolved = path.join(PUBLIC_DIR, relUrl.replace(/^\//, ''));
    assert.ok(
      fs.existsSync(resolved),
      `DEFAULT_PARISH_DB references missing file: ${relUrl} (${resolved})`
    );
  }

  const parishDbJson = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'data', 'parish-db.json'), 'utf-8')
  ) as ParishDatabase;
  const jsonPaths = collectParishPhotoPaths(parishDbJson);
  assert.ok(jsonPaths.size >= 10, 'data/parish-db.json should reference all local parish photos');
  assert.ok(
    parishDbJson.settings.heroImageUrl?.startsWith('/parish-photos/'),
    'data/parish-db.json settings.heroImageUrl must point to a local /parish-photos/ asset'
  );

  for (const relUrl of jsonPaths) {
    const resolved = path.join(PUBLIC_DIR, relUrl.replace(/^\//, ''));
    assert.ok(
      fs.existsSync(resolved),
      `data/parish-db.json references missing file: ${relUrl} (${resolved})`
    );
  }
});
