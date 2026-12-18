import type { InscricaoItem, ParishSettings } from '@shared/types';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return escapeHtml(iso);
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function statusLabel(status?: InscricaoItem['status']): { text: string; cls: string } {
  if (status === 'concluida') return { text: 'Concluída', cls: 'badge-done' };
  if (status === 'contatado') return { text: 'Contatado', cls: 'badge-contacted' };
  return { text: 'Pendente', cls: 'badge-pending' };
}

export interface BuildInscricoesPrintOptions {
  items: InscricaoItem[];
  settings?: Partial<ParishSettings>;
  filterLabel?: string;
  generatedAt?: Date;
}

export function buildInscricoesPrintHtml({
  items,
  settings = {},
  filterLabel = 'Lista Geral de Inscritos',
  generatedAt = new Date(),
}: BuildInscricoesPrintOptions): string {
  const parishName = escapeHtml(
    settings.parishName || 'Paróquia Nossa Senhora do Bom Conselho'
  );
  const diocese = escapeHtml(settings.diocese || 'Diocese de Patos');
  const cityState = escapeHtml(settings.cityState || 'Princesa Isabel - PB');
  const pastorName = escapeHtml(settings.pastorName || '');
  const address = escapeHtml(settings.address || '');

  const dateFormatted = generatedAt.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const timeFormatted = generatedAt.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const countsByOrigin: Record<string, number> = {};
  let pendingCount = 0;
  let contactedCount = 0;
  let doneCount = 0;

  for (const it of items) {
    const o = it.origem || 'Outro';
    countsByOrigin[o] = (countsByOrigin[o] || 0) + 1;
    if (it.status === 'concluida') doneCount += 1;
    else if (it.status === 'contatado') contactedCount += 1;
    else pendingCount += 1;
  }

  const originPills = Object.entries(countsByOrigin)
    .map(
      ([origem, count]) =>
        `<span class="summary-pill"><strong>${count}</strong> ${escapeHtml(origem)}</span>`
    )
    .join('');

  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="6" class="empty-cell">Nenhum inscrito encontrado para o filtro selecionado.</td></tr>`
      : items
          .map((item, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const fullName = escapeHtml(`${item.nome} ${item.sobrenome}`.trim());
            const phone = escapeHtml(item.telefone || '—');
            const ref = escapeHtml(item.referenciaTitulo || '—');
            const origem = escapeHtml(item.origem || 'Outro');
            const obs = item.observacao ? escapeHtml(item.observacao) : '';
            const dateStr = formatDateTime(item.criadoEm);
            const st = statusLabel(item.status);

            return `
              <tr>
                <td class="col-num">${num}</td>
                <td>
                  <div class="person-name">${fullName}</div>
                  ${obs ? `<div class="person-obs">${obs}</div>` : ''}
                </td>
                <td class="col-phone">${phone}</td>
                <td>
                  <span class="badge-origin">${origem}</span>
                  <div class="ref-title">${ref}</div>
                </td>
                <td class="col-date">${dateStr}</td>
                <td class="col-status"><span class="badge-status ${st.cls}">${st.text}</span></td>
              </tr>
            `;
          })
          .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lista de Inscritos — ${parishName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      background: #F4E7D4;
      color: #2C1B14;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 20px;
      background: #630506;
      color: #FFFBF2;
      border-bottom: 2px solid #C3823E;
    }
    .toolbar-title {
      font-size: 13px;
      font-weight: 700;
    }
    .toolbar-actions {
      display: flex;
      gap: 8px;
    }
    .toolbar-btn {
      appearance: none;
      border: 1px solid rgba(242, 226, 148, 0.65);
      background: linear-gradient(135deg, #F7ED8B 0%, #E1984B 52%, #C3823E 100%);
      color: #4A120D;
      font-weight: 800;
      font-size: 12px;
      padding: 8px 16px;
      border-radius: 10px;
      cursor: pointer;
    }
    .toolbar-btn-secondary {
      appearance: none;
      border: 1px solid rgba(255, 255, 255, 0.25);
      background: rgba(255, 255, 255, 0.12);
      color: #FFFBF2;
      font-weight: 700;
      font-size: 12px;
      padding: 8px 14px;
      border-radius: 10px;
      cursor: pointer;
    }
    .sheet {
      max-width: 210mm;
      margin: 18px auto;
      background: #FFFDF7;
      border: 1.5px solid rgba(195, 130, 62, 0.55);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 12px 34px rgba(99, 5, 6, 0.14);
    }
    .parish-header {
      background: radial-gradient(circle at 88% 12%, rgba(219, 53, 39, 0.36) 0%, transparent 48%),
        linear-gradient(135deg, #630506 0%, #981618 52%, #7D0B0E 100%);
      color: #FFFBF2;
      padding: 20px 24px;
      border-bottom: 3px solid #C3823E;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .cross-medallion {
      width: 48px;
      height: 48px;
      border-radius: 999px;
      background: radial-gradient(circle at 35% 30%, #FFF7D6 0%, #F5E2B2 58%, #E6C584 100%);
      border: 2px solid #F2E294;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #7D0B0E;
    }
    .parish-kicker {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #F2E294;
      margin: 0 0 3px;
    }
    .parish-title {
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 23px;
      font-weight: 700;
      line-height: 1.1;
      margin: 0;
      color: #FFFBF2;
    }
    .parish-sub {
      font-size: 11px;
      color: rgba(255, 251, 242, 0.86);
      margin: 4px 0 0;
    }
    .header-right {
      text-align: right;
      font-size: 11px;
      color: rgba(255, 251, 242, 0.9);
      flex-shrink: 0;
    }
    .header-right strong {
      display: block;
      font-size: 13px;
      color: #F2E294;
      margin-bottom: 2px;
    }
    .summary-bar {
      background: linear-gradient(180deg, #FBF2E1 0%, #F7EAD3 100%);
      border-bottom: 1px solid rgba(195, 130, 62, 0.35);
      padding: 12px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .summary-title {
      font-size: 12px;
      font-weight: 800;
      color: #7D0B0E;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .summary-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .summary-pill {
      font-size: 10px;
      font-weight: 700;
      color: #630506;
      background: #FFFDF7;
      border: 1px solid rgba(195, 130, 62, 0.42);
      border-radius: 999px;
      padding: 3px 9px;
    }
    .content {
      padding: 16px 24px 22px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    thead th {
      text-align: left;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #7D0B0E;
      background: #FBF2E1;
      border-bottom: 2px solid rgba(195, 130, 62, 0.5);
      padding: 9px 10px;
    }
    tbody td {
      padding: 10px;
      border-bottom: 1px solid rgba(195, 130, 62, 0.22);
      vertical-align: top;
    }
    tbody tr:nth-child(even) {
      background: rgba(251, 242, 225, 0.32);
    }
    .col-num {
      width: 34px;
      font-weight: 800;
      color: #981618;
    }
    .person-name {
      font-weight: 800;
      color: #2C1B14;
      font-size: 12px;
    }
    .person-obs {
      font-size: 10.5px;
      color: #6E564B;
      margin-top: 3px;
      line-height: 1.35;
    }
    .col-phone {
      white-space: nowrap;
      font-weight: 700;
      color: #4A120D;
    }
    .badge-origin {
      display: inline-block;
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #7D0B0E;
      background: rgba(152, 22, 24, 0.09);
      border: 1px solid rgba(152, 22, 24, 0.22);
      border-radius: 999px;
      padding: 1px 7px;
      margin-bottom: 3px;
    }
    .ref-title {
      font-weight: 600;
      color: #3D2920;
      font-size: 11px;
      line-height: 1.3;
    }
    .col-date {
      white-space: nowrap;
      font-size: 10.5px;
      color: #6E564B;
    }
    .col-status {
      white-space: nowrap;
    }
    .badge-status {
      display: inline-block;
      font-size: 9.5px;
      font-weight: 800;
      border-radius: 999px;
      padding: 2px 8px;
      text-transform: uppercase;
    }
    .badge-pending {
      background: #FEF3C7;
      color: #92400E;
      border: 1px solid #F59E0B55;
    }
    .badge-contacted {
      background: #DBEAFE;
      color: #1E40AF;
      border: 1px solid #3B82F655;
    }
    .badge-done {
      background: #D1FAE5;
      color: #065F46;
      border: 1px solid #10B98155;
    }
    .empty-cell {
      text-align: center;
      padding: 28px;
      color: #6E564B;
      font-weight: 600;
    }
    .sheet-footer {
      border-top: 1px solid rgba(195, 130, 62, 0.35);
      background: #FBF2E1;
      padding: 10px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      font-size: 10px;
      color: #6E564B;
    }
    @media print {
      body {
        background: #FFFFFF !important;
      }
      .toolbar {
        display: none !important;
      }
      .sheet {
        margin: 0;
        border: none;
        border-radius: 0;
        box-shadow: none;
        max-width: none;
      }
      tr {
        page-break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span class="toolbar-title">Relatório de Inscrições • ${parishName}</span>
    <div class="toolbar-actions">
      <button type="button" class="toolbar-btn-secondary" onclick="window.close()">Fechar</button>
      <button type="button" class="toolbar-btn" onclick="window.print()">Imprimir / Salvar PDF</button>
    </div>
  </div>

  <div class="sheet">
    <header class="parish-header">
      <div class="header-left">
        <div class="cross-medallion" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M12 3v18M6 9h12" />
          </svg>
        </div>
        <div>
          <p class="parish-kicker">${diocese} • ${cityState}</p>
          <h1 class="parish-title">${parishName}</h1>
          <p class="parish-sub">
            ${pastorName ? `Pároco: ${pastorName}` : ''}${pastorName && address ? ' • ' : ''}${address}
          </p>
        </div>
      </div>
      <div class="header-right">
        <strong>Lista de Inscritos</strong>
        <span>${dateFormatted} às ${timeFormatted}</span>
      </div>
    </header>

    <div class="summary-bar">
      <div class="summary-title">${escapeHtml(filterLabel)} • Total: ${items.length}</div>
      <div class="summary-pills">
        <span class="summary-pill"><strong>${pendingCount}</strong> Pendentes</span>
        <span class="summary-pill"><strong>${contactedCount}</strong> Contatados</span>
        <span class="summary-pill"><strong>${doneCount}</strong> Concluídas</span>
        ${originPills}
      </div>
    </div>

    <main class="content">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Nome Completo</th>
            <th>Telefone</th>
            <th>Inscrição / Turma</th>
            <th>Data</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </main>

    <footer class="sheet-footer">
      <span>Documento gerado pelo Painel Administrativo • PNSBC</span>
      <span>${parishName} — ${cityState}</span>
    </footer>
  </div>
</body>
</html>`;
}
