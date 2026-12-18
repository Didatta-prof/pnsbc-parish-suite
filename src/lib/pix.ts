/**
 * Gerador de payload PIX Estático no padrão EMV / BR Code do Banco Central do Brasil.
 * Permite que qualquer aplicativo bancário leia o QR Code ou o código Copia e Cola.
 */

function formatEmvField(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

function normalizeAscii(text: string, maxLen: number): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 .,-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface PixPayloadInput {
  pixKey: string;
  merchantName: string;
  merchantCity?: string;
  txid?: string;
  amount?: number;
}

export function buildPixBrCode({
  pixKey,
  merchantName,
  merchantCity = 'Princesa Isabel',
  txid = 'PNSBCPAROQUIA',
  amount,
}: PixPayloadInput): string {
  const cleanKey = pixKey.trim();
  if (!cleanKey) return '';

  const name = normalizeAscii(merchantName || 'Paroquia N S Bom Conselho', 25) || 'PAROQUIA';
  const city = normalizeAscii(merchantCity.split('-')[0] || 'Princesa Isabel', 15) || 'BRASIL';
  const cleanTxid =
    txid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***';

  const merchantAccountInfo =
    formatEmvField('00', 'br.gov.bcb.pix') +
    formatEmvField('01', cleanKey.slice(0, 77));

  const fields = [
    formatEmvField('00', '01'), // Payload Format Indicator
    formatEmvField('26', merchantAccountInfo), // Merchant Account Information
    formatEmvField('52', '0000'), // Merchant Category Code
    formatEmvField('53', '986'), // Transaction Currency (BRL)
  ];

  if (typeof amount === 'number' && amount > 0) {
    fields.push(formatEmvField('54', amount.toFixed(2)));
  }

  fields.push(
    formatEmvField('58', 'BR'),
    formatEmvField('59', name),
    formatEmvField('60', city),
    formatEmvField('62', formatEmvField('05', cleanTxid)),
    '6304'
  );

  const withoutCrc = fields.join('');
  return `${withoutCrc}${crc16Ccitt(withoutCrc)}`;
}
