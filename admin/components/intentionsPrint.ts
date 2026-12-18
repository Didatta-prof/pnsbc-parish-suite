import type { IntencaoItem, ParishSettings } from '@shared/types';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBrDate(ymd?: string): string {
  if (!ymd) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return escapeHtml(ymd);
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export interface BuildIntentionsPrintOptions {
  items: IntencaoItem[];
  settings?: Partial<ParishSettings>;
  filterLabel?: string;
  generatedAt?: Date;
}

export function buildIntentionsPrintHtml({
  items,
  settings = {},
  filterLabel = 'Intenções Registradas',
  generatedAt = new Date(),
}: BuildIntentionsPrintOptions): string {
  const parishName = escapeHtml(settings.parishName || 'Paróquia Nossa Senhora do Bom Conselho');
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

  const countsByType: Record<string, number> = {};
  for (const it of items) {
    const t = it.tipo || 'Geral';
    countsByType[t] = (countsByType[t] || 0) + 1;
  }

  const summaryPills = Object.entries(countsByType)
    .map(
      ([tipo, count]) =>
        `<span class="summary-pill"><strong>${count}</strong> ${escapeHtml(tipo)}</span>`
    )
    .join('');

  const rowsHtml =
    items.length === 0
      ? `<div class="empty-state">Nenhuma intenção selecionada para impressão.</div>`
      : items
          .map((item, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const tipo = escapeHtml(item.tipo || 'Geral');
            const texto = escapeHtml(item.texto || '');
            const periodo = `${formatBrDate(item.inicio)} a ${formatBrDate(item.fim)}`;
            const duracao = item.duracaoDias
              ? ` • ${item.duracaoDias} ${item.duracaoDias === 1 ? 'dia' : 'dias'}`
              : '';
            const statusLabel =
              item.aprovado === false || item.hidden === true ? 'Oculta no App' : 'Visível no App';
            const statusClass =
              item.aprovado === false || item.hidden === true ? 'badge-muted' : 'badge-active';

            return `
              <article class="intention-card">
                <div class="intention-index">${num}</div>
                <div class="intention-body">
                  <div class="intention-meta">
                    <span class="badge-type">${tipo}</span>
                    <span class="badge-status ${statusClass}">${statusLabel}</span>
                    <span class="meta-dates">Período: ${periodo}${duracao}</span>
                  </div>
                  <p class="intention-text">${texto}</p>
                </div>
              </article>
            `;
          })
          .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Intenções de Oração — ${parishName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4;
      margin: 14mm;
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
      padding: 22px 26px;
      border-bottom: 3px solid #C3823E;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .cross-medallion {
      width: 50px;
      height: 50px;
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
      font-size: 24px;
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
      padding: 12px 26px;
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
      padding: 18px 26px 24px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .intention-card {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: linear-gradient(180deg, #FFFDF9 0%, #FBF4E7 100%);
      border: 1px solid rgba(195, 130, 62, 0.36);
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .intention-index {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: #981618;
      color: #FFFBF2;
      font-size: 11px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .intention-body {
      flex: 1;
      min-width: 0;
    }
    .intention-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-bottom: 5px;
    }
    .badge-type {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 2px 8px;
      border-radius: 999px;
      background: #F9EAE4;
      color: #981618;
      border: 1px solid rgba(152, 22, 24, 0.2);
    }
    .badge-status {
      font-size: 9px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
    }
    .badge-active {
      background: #ECFDF5;
      color: #065F46;
      border: 1px solid #A7F3D0;
    }
    .badge-muted {
      background: #F5F5F4;
      color: #57534E;
      border: 1px solid #D6D3D1;
    }
    .meta-dates {
      font-size: 10px;
      font-weight: 600;
      color: #6E5644;
      margin-left: auto;
    }
    .intention-text {
      margin: 0;
      font-size: 13px;
      line-height: 1.48;
      font-weight: 600;
      color: #2C1B14;
      white-space: pre-wrap;
    }
    .empty-state {
      text-align: center;
      padding: 28px;
      font-size: 13px;
      color: #6E5644;
      border: 1px dashed rgba(195, 130, 62, 0.45);
      border-radius: 12px;
    }
    .parish-footer {
      padding: 12px 26px 16px;
      border-top: 1px solid rgba(195, 130, 62, 0.35);
      background: #FBF2E1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      font-size: 10px;
      color: #6E5644;
    }
    .footer-motto {
      font-family: "Cormorant Garamond", Georgia, serif;
      font-style: italic;
      font-size: 13px;
      font-weight: 700;
      color: #7D0B0E;
    }
    @media print {
      body {
        background: #FFFFFF;
      }
      .no-print {
        display: none !important;
      }
      .sheet {
        margin: 0;
        border: none;
        border-radius: 0;
        box-shadow: none;
        max-width: none;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <span class="toolbar-title">Pré-visualização para Impressão / PDF — ${parishName}</span>
    <button type="button" class="toolbar-btn" onclick="window.print()">Imprimir / Salvar PDF</button>
  </div>

  <main class="sheet">
    <header class="parish-header">
      <div class="header-left">
        <div class="cross-medallion" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M12 3v18M7 8h10" />
          </svg>
        </div>
        <div>
          <p class="parish-kicker">Livro de Intenções de Oração</p>
          <h1 class="parish-title">${parishName}</h1>
          <p class="parish-sub">${diocese} • ${cityState}${pastorName ? ` • ${pastorName}` : ''}</p>
        </div>
      </div>
      <div class="header-right">
        <strong>${items.length} ${items.length === 1 ? 'Intenção' : 'Intenções'}</strong>
        <span>${escapeHtml(filterLabel)}</span><br />
        <span>Emitido em ${escapeHtml(dateFormatted)} às ${escapeHtml(timeFormatted)}</span>
      </div>
    </header>

    <section class="summary-bar">
      <span class="summary-title">Resumo para Altar e Celebrações</span>
      <div class="summary-pills">${summaryPills || '<span class="summary-pill">0 registros</span>'}</div>
    </section>

    <section class="content">
      ${rowsHtml}
    </section>

    <footer class="parish-footer">
      <span>${address || `${parishName} — ${cityState}`}</span>
      <span class="footer-motto">"Nossa Senhora do Bom Conselho, rogai por nós."</span>
    </footer>
  </main>

  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 250);
    });
  </script>
</body>
</html>`;
}
