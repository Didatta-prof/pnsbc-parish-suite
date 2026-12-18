import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPixBrCode, crc16Ccitt } from '../src/lib/pix';
import {
  getNextMissa,
  getNextUpcomingEvent,
  isPlaceholderBank,
  isPlaceholderPhone,
} from '../src/lib/schedule';
import type { EventoItem, MissaItem } from '../shared/types';

test('buildPixBrCode generates valid EMV BR Code with CRC16', () => {
  const payload = buildPixBrCode({
    pixKey: 'paroquiapnsbc@gmail.com',
    merchantName: 'Paróquia N. S. do Bom Conselho',
    merchantCity: 'Princesa Isabel - PB',
  });

  assert.ok(payload.startsWith('000201'));
  assert.ok(payload.includes('br.gov.bcb.pix'));
  assert.ok(payload.includes('paroquiapnsbc@gmail.com'));
  assert.ok(payload.includes('5303986'));
  assert.ok(payload.includes('5802BR'));

  const bodyWithoutCrc = payload.slice(0, -4);
  const crc = payload.slice(-4);
  assert.equal(crc, crc16Ccitt(bodyWithoutCrc));
});

test('getNextMissa picks the upcoming mass relative to current weekday and time', () => {
  const missas: MissaItem[] = [
    {
      id: 'm1',
      titulo: 'Missa Domingo Manhã',
      diaSemana: 'Domingo',
      horario: '07:00',
      local: 'Matriz',
      celebrante: 'Padre',
      tipo: 'Missa',
      ativo: true,
    },
    {
      id: 'm2',
      titulo: 'Missa Quarta',
      diaSemana: 'Quarta-feira',
      horario: '19:00',
      local: 'Matriz',
      celebrante: 'Padre',
      tipo: 'Missa',
      ativo: true,
    },
    {
      id: 'm3',
      titulo: 'Missa Sábado',
      diaSemana: 'Sábado',
      horario: '19:00',
      local: 'Matriz',
      celebrante: 'Padre',
      tipo: 'Missa',
      ativo: true,
    },
  ];

  // Quinta-feira 10:00 -> próxima missa deve ser Sábado 19:00
  const thursdayMorning = new Date(2026, 11, 17, 10, 0, 0);
  const next = getNextMissa(missas, thursdayMorning);
  assert.equal(next?.id, 'm3');
});

test('getNextUpcomingEvent prioritizes future events over past events', () => {
  const eventos: EventoItem[] = [
    {
      id: 'e-past',
      titulo: 'Evento Passado',
      categoria: 'Geral',
      data: '2026-12-10',
      horario: '19:00',
      local: 'Matriz',
      descricao: 'Passado',
      destaque: true,
      ativo: true,
    },
    {
      id: 'e-future',
      titulo: 'Novena de Natal',
      categoria: 'Festa',
      data: '2026-12-20',
      horario: '19:00',
      local: 'Matriz',
      descricao: 'Futuro',
      destaque: false,
      ativo: true,
    },
  ];

  const picked = getNextUpcomingEvent(eventos, '2026-12-17');
  assert.equal(picked?.id, 'e-future');
});

test('placeholder detectors flag default phone and bank values', () => {
  assert.equal(isPlaceholderPhone('5583999999999'), true);
  assert.equal(isPlaceholderPhone('(83) 3457-0000'), true);
  assert.equal(isPlaceholderPhone('5583998123456'), false);

  assert.equal(isPlaceholderBank('1234-5', '54321-0'), true);
  assert.equal(isPlaceholderBank('0456-7', '98765-4'), false);
});
