import React, { useMemo, useState } from 'react';
import {
  Printer,
  Trash2,
  Phone,
  CheckCircle2,
  Clock,
  MessageCircle,
  Search,
  UserCheck,
} from 'lucide-react';
import type { InscricaoItem, ParishSettings } from '@shared/types';
import { deleteCollectionItem, updateCollectionItem } from './api';
import { buildInscricoesPrintHtml } from './inscricoesPrint';

interface InscricoesSectionProps {
  pin: string;
  items: InscricaoItem[];
  settings: ParishSettings;
  onChange: (items: InscricaoItem[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export function InscricoesSection({
  pin,
  items,
  settings,
  onChange,
  onToast,
}: InscricoesSectionProps) {
  const [statusFilter, setStatusFilter] = useState<'todas' | 'pendente' | 'contatado' | 'concluida'>(
    'todas'
  );
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const st = item.status || 'pendente';
      if (statusFilter !== 'todas' && st !== statusFilter) return false;
      if (!q) return true;
      const haystack = `${item.nome} ${item.sobrenome} ${item.telefone} ${item.referenciaTitulo} ${item.origem}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [items, statusFilter, search]);

  const handleStatusChange = async (
    item: InscricaoItem,
    nextStatus: InscricaoItem['status']
  ) => {
    setBusyId(item.id);
    try {
      const updated = await updateCollectionItem<InscricaoItem>(
        pin,
        'inscricoes',
        item.id,
        { status: nextStatus }
      );
      onChange(items.map((it) => (it.id === item.id ? { ...it, ...updated } : it)));
      onToast('Status da inscrição atualizado.');
    } catch {
      onToast('Não foi possível atualizar o status.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: InscricaoItem) => {
    if (!window.confirm(`Excluir a inscrição de ${item.nome} ${item.sobrenome}?`)) {
      return;
    }
    setBusyId(item.id);
    try {
      await deleteCollectionItem(pin, 'inscricoes', item.id);
      onChange(items.filter((it) => it.id !== item.id));
      onToast('Inscrição removida.');
    } catch {
      onToast('Erro ao remover inscrição.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handlePrintPdf = () => {
    const filterLabel =
      statusFilter === 'todas'
        ? 'Todas as Inscrições'
        : statusFilter === 'pendente'
          ? 'Inscrições Pendentes'
          : statusFilter === 'contatado'
            ? 'Inscrições Contatadas'
            : 'Inscrições Concluídas';
    const html = buildInscricoesPrintHtml({
      items: filtered,
      settings,
      filterLabel,
    });
    const win = window.open('', '_blank');
    if (!win) {
      onToast('Permita pop-ups para abrir o relatório em PDF.', true);
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const formatPhoneForWa = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('55')) return digits;
    return `55${digits}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#560512]">
            Inscrições Recebidas ({items.length})
          </h2>
          <p className="text-xs text-[#6E564B] font-medium mt-0.5">
            Pessoas que solicitaram inscrição pelo aplicativo com nome, sobrenome e telefone.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrintPdf}
          className="admin-btn-gold px-4 py-2.5 rounded-xl font-black text-xs flex items-center gap-2"
        >
          <Printer size={15} />
          Imprimir / Salvar PDF ({filtered.length})
        </button>
      </div>

      {/* Filtros e Busca */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'todas', label: 'Todas' },
              { id: 'pendente', label: 'Pendentes' },
              { id: 'contatado', label: 'Contatados' },
              { id: 'concluida', label: 'Concluídas' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-colors border ${
                statusFilter === tab.id
                  ? 'bg-[#7A081A] text-white border-transparent'
                  : 'bg-white text-[#560512] border-[#C3823E]/30 hover:bg-[#FBF2E1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A081A]/60"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nome, telefone, curso..."
            className="admin-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
          />
        </div>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C3823E]/40 bg-[#FBF2E1]/50 p-10 text-center text-xs font-semibold text-[#6E564B]">
          Nenhuma inscrição encontrada neste filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const status = item.status || 'pendente';
            const isBusy = busyId === item.id;
            const waNumber = formatPhoneForWa(item.telefone);

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[#C3823E]/30 bg-white p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#7A081A]/10 text-[#7A081A]">
                      {item.origem}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        status === 'concluida'
                          ? 'bg-emerald-100 text-emerald-800'
                          : status === 'contatado'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {status === 'concluida'
                        ? 'Concluída'
                        : status === 'contatado'
                          ? 'Contatado'
                          : 'Pendente'}
                    </span>
                    <span className="text-[11px] text-[#6E564B] font-semibold">
                      {new Date(item.criadoEm).toLocaleDateString('pt-BR')}
                    </span>
                  </div>

                  <h3 className="font-black text-base text-[#2C1B14]">
                    {item.nome} {item.sobrenome}
                  </h3>

                  <p className="text-xs font-bold text-[#7A081A]">
                    {item.referenciaTitulo}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#4A120D]">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone size={13} className="text-[#981618]" />
                      {item.telefone}
                    </span>
                    {waNumber.length >= 12 && (
                      <a
                        href={`https://wa.me/${waNumber}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-bold"
                      >
                        <MessageCircle size={13} />
                        Chamar no WhatsApp
                      </a>
                    )}
                  </div>

                  {item.observacao && (
                    <p className="text-xs text-[#6E564B] bg-[#FBF2E1]/70 rounded-xl px-3 py-2 border border-[#C3823E]/20">
                      {item.observacao}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {status !== 'contatado' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(item, 'contatado')}
                      className="px-3 py-2 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold inline-flex items-center gap-1 hover:bg-blue-100 disabled:opacity-50"
                    >
                      <Clock size={13} />
                      Contatado
                    </button>
                  )}
                  {status !== 'concluida' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(item, 'concluida')}
                      className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <CheckCircle2 size={13} />
                      Concluir
                    </button>
                  )}
                  {status !== 'pendente' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(item, 'pendente')}
                      className="px-3 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center gap-1 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <UserCheck size={13} />
                      Reabrir
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(item)}
                    title="Excluir inscrição"
                    className="p-2 rounded-xl bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
