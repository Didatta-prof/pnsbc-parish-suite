import React, { useEffect, useState } from 'react';
import {
  Radio,
  CalendarClock,
  Film,
  RefreshCw,
  Plus,
  Eye,
  EyeOff,
  Trash2,
  RotateCcw,
  ExternalLink,
  Save,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import type { StreamItem, StreamStatus, StreamStatusOverride } from '@shared/types';
import {
  fetchAdminYouTube,
  syncAdminYouTube,
  createStream,
  updateStream,
  deleteStream,
  fetchAdminParish,
  extractYouTubeIdClient,
} from './api';

interface TransmissoesSectionProps {
  pin: string;
  youtubeChannelId: string;
  dbStreams: StreamItem[];
  onStreamsChange: (streams: StreamItem[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

type StreamFilter = 'all' | 'live' | 'upcoming' | 'past' | 'hidden';

const STATUS_LABELS: Record<StreamStatus, string> = {
  live: 'Ao Vivo',
  upcoming: 'Agendada (Próxima)',
  past: 'Transmissão Passada',
};

export function TransmissoesSection({
  pin,
  youtubeChannelId,
  dbStreams,
  onStreamsChange,
  onToast,
}: TransmissoesSectionProps) {
  const [items, setItems] = useState<StreamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<StreamFilter>('all');
  const [search, setSearch] = useState('');
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});
  const [isFallback, setIsFallback] = useState(false);

  // Add stream form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newUrlOrId, setNewUrlOrId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newStatus, setNewStatus] = useState<StreamStatusOverride>('upcoming');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const loadYouTube = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminYouTube(pin);
      setItems(data.items || []);
      setIsFallback(Boolean(data.fallback));
      setDirtyIds({});
    } catch (err) {
      onToast((err as Error).message || 'Erro ao carregar transmissões do YouTube.', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadYouTube();
  }, [pin]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const data = await syncAdminYouTube(pin);
      setItems(data.items || []);
      setIsFallback(Boolean(data.fallback));
      setDirtyIds({});
      onToast(
        data.fallback
          ? 'Sincronização concluída em modo fallback (verifique conexão).'
          : `YouTube sincronizado! ${data.items.length} transmissões carregadas.`
      );
    } catch (err) {
      onToast((err as Error).message || 'Erro ao sincronizar com YouTube.', true);
    } finally {
      setSyncing(false);
    }
  };

  const syncParentStreams = async () => {
    try {
      const freshDb = await fetchAdminParish(pin);
      onStreamsChange(freshDb.streams || []);
    } catch {
      // ignore background sync failure; primary mutation already persisted
    }
  };

  const handleAddStream = async (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractYouTubeIdClient(newUrlOrId);
    if (!extracted && !newUrlOrId.trim()) {
      onToast('Informe a URL ou ID do vídeo no YouTube.', true);
      return;
    }
    setCreating(true);
    try {
      await createStream(pin, {
        videoId: extracted || newUrlOrId.trim(),
        link: newUrlOrId.includes('http') ? newUrlOrId.trim() : undefined,
        title: newTitle.trim() || 'Santa Missa — Transmissão Paroquial',
        statusOverride: newStatus,
        status: newStatus === 'auto' ? 'upcoming' : newStatus,
        scheduledDate: newDate || undefined,
        scheduledTime: newTime || undefined,
        description: newDesc.trim() || undefined,
        manual: true,
        source: 'manual',
      });
      setNewUrlOrId('');
      setNewTitle('');
      setNewDate('');
      setNewTime('');
      setNewDesc('');
      setNewStatus('upcoming');
      setShowAddForm(false);
      await Promise.all([loadYouTube(), syncParentStreams()]);
      onToast('Transmissão adicionada e publicada na agenda!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao adicionar transmissão.', true);
    } finally {
      setCreating(false);
    }
  };

  const updateLocalItem = (id: string, patch: Partial<StreamItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    setDirtyIds((prev) => ({ ...prev, [id]: true }));
  };

  const persistItem = async (item: StreamItem, patch?: Partial<StreamItem>, reloadAfter = false) => {
    const key = item.videoId || item.id;
    setSavingId(key);
    try {
      const payload: Partial<StreamItem> = {
        videoId: item.videoId,
        title: item.title,
        description: item.description,
        scheduledDate: item.scheduledDate,
        scheduledTime: item.scheduledTime,
        statusOverride: item.statusOverride || 'auto',
        status: item.status,
        hidden: Boolean(item.hidden),
        manual: item.manual,
        source: item.source,
        ...patch,
      };
      const updated = await updateStream(pin, key, payload);
      setDirtyIds((prev) => ({ ...prev, [item.id]: false }));
      if (reloadAfter) {
        await Promise.all([loadYouTube(), syncParentStreams()]);
      } else {
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id || it.videoId === key ? { ...it, ...updated } : it
          )
        );
        await syncParentStreams();
      }
      onToast('Transmissão atualizada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao salvar transmissão.', true);
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteOrReset = async (item: StreamItem) => {
    const key = item.videoId || item.id;
    setSavingId(key);
    try {
      await deleteStream(pin, key);
      await Promise.all([loadYouTube(), syncParentStreams()]);
      onToast(
        item.manual
          ? 'Transmissão manual removida.'
          : 'Substituição manual removida; classificação automática restaurada.'
      );
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover/restaurar transmissão.', true);
    } finally {
      setSavingId(null);
    }
  };

  const liveCount = items.filter((i) => !i.hidden && i.status === 'live').length;
  const upcomingCount = items.filter((i) => !i.hidden && i.status === 'upcoming').length;
  const pastCount = items.filter((i) => !i.hidden && i.status === 'past').length;
  const hiddenCount = items.filter((i) => i.hidden).length;

  const filteredItems = items.filter((item) => {
    if (filter === 'hidden') {
      if (!item.hidden) return false;
    } else if (filter !== 'all') {
      if (item.hidden || item.status !== filter) return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (item.title ?? '').toLowerCase().includes(q) ||
        (item.videoId ?? '').toLowerCase().includes(q) ||
        (item.scheduledDate ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <Radio size={20} className="text-[#C8102E]" />
            Transmissões & Agenda YouTube
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Canal oficial: <span className="font-mono font-bold text-[#7A081A]">{youtubeChannelId}</span>
            {' '}• Separe Lives ao vivo, Missas agendadas e transmissões passadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="admin-btn-gold px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Sincronizando...' : 'Sincronizar com YouTube'}
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="admin-btn-primary px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
          >
            <Plus size={14} /> {showAddForm ? 'Fechar Formulário' : 'Adicionar Transmissão'}
          </button>
        </div>
      </div>

      {isFallback && (
        <div className="admin-gold-banner rounded-2xl px-4 py-3 text-xs font-bold text-[#7A081A]">
          Exibindo lista em cache/fallback do servidor. Clique em "Sincronizar com YouTube" quando houver conexão.
        </div>
      )}

      {/* Summary Stats & Filter Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[
          { id: 'all' as const, label: 'Todas', count: items.length, tone: 'bg-white border-[#C8102E]/20 text-[#1F1716]' },
          { id: 'live' as const, label: 'Ao Vivo', count: liveCount, tone: 'bg-rose-50 border-rose-300 text-[#C8102E]' },
          { id: 'upcoming' as const, label: 'Agendadas', count: upcomingCount, tone: 'bg-amber-50 border-amber-300 text-[#966812]' },
          { id: 'past' as const, label: 'Anteriores', count: pastCount, tone: 'bg-stone-50 border-stone-200 text-stone-700' },
          { id: 'hidden' as const, label: 'Ocultas', count: hiddenCount, tone: 'bg-slate-100 border-slate-300 text-slate-600' },
        ].map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-2xl px-3 py-2.5 border text-left transition-all ${tab.tone} ${
                active ? 'ring-2 ring-[#C8102E] shadow-sm' : 'opacity-85 hover:opacity-100'
              }`}
            >
              <div className="text-[11px] font-extrabold uppercase tracking-wide">{tab.label}</div>
              <div className="text-lg font-black">{tab.count}</div>
            </button>
          );
        })}
      </div>

      {/* Add Manual Stream Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddStream}
          className="admin-gold-banner rounded-2xl p-4 space-y-3"
        >
          <h3 className="text-xs font-black uppercase tracking-wide text-[#7A081A]">
            Nova Transmissão ou Missa Agendada (YouTube)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#6E625E] mb-1">
                URL ou ID do Vídeo no YouTube *
              </label>
              <input
                type="text"
                required
                value={newUrlOrId}
                onChange={(e) => setNewUrlOrId(e.target.value)}
                placeholder="Ex: https://youtube.com/watch?v=... ou 1lwsJyZXNpU"
                className="admin-input w-full px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6E625E] mb-1">
                Título da Transmissão *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex: Santa Missa — 12/12/2026"
                className="admin-input w-full px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6E625E] mb-1">
                Classificação / Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as StreamStatusOverride)}
                className="admin-input w-full px-3 py-2 text-xs font-bold"
              >
                <option value="upcoming">Agendada (Próxima Missa)</option>
                <option value="live">Ao Vivo Agora</option>
                <option value="past">Transmissão Passada</option>
                <option value="auto">Automático</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6E625E] mb-1">
                Data Agendada (YYYY-MM-DD)
              </label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="admin-input w-full px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6E625E] mb-1">
                Horário (HH:mm)
              </label>
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="admin-input w-full px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6E625E] mb-1">
                Observação / Descrição
              </label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Ex: Novena de Nossa Senhora do Bom Conselho"
                className="admin-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="admin-btn-secondary px-4 py-2 rounded-xl text-xs font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creating}
              className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
            >
              {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Adicionar e Publicar
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar por título, data (ex: 2026-12-12) ou ID do vídeo..."
        className="admin-input w-full px-3.5 py-2.5 text-xs font-semibold"
      />

      {/* List */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-[#7A081A]">
          <Loader2 size={26} className="animate-spin" />
          <span className="text-xs font-bold">Carregando agenda e transmissões do YouTube...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#6E625E] bg-[#FAF4EB] rounded-2xl border border-dashed border-[#C8102E]/20">
          Nenhuma transmissão encontrada para este filtro.
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredItems.map((item) => {
            const isSaving = savingId === (item.videoId || item.id);
            const isDirty = Boolean(dirtyIds[item.id]);
            const effectiveStatus: StreamStatus = item.status || 'past';

            return (
              <div
                key={item.id}
                className={`rounded-2xl p-4 space-y-3 ${
                  item.hidden ? 'admin-card-hidden' : 'admin-card'
                }`}
              >
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* Thumbnail */}
                  <div className="w-full lg:w-52 shrink-0">
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-black/90 border border-[#C8102E]/20">
                      <img
                        src={item.thumbnail || `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-black shadow flex items-center gap-1 ${
                          effectiveStatus === 'live'
                            ? 'bg-[#C8102E] text-white'
                            : effectiveStatus === 'upcoming'
                              ? 'bg-[#D4A034] text-[#560512]'
                              : 'bg-black/75 text-white'
                        }`}
                      >
                        {effectiveStatus === 'live' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white admin-live-dot" />
                        )}
                        {effectiveStatus === 'upcoming' && <CalendarClock size={11} />}
                        {effectiveStatus === 'past' && <Film size={11} />}
                        {STATUS_LABELS[effectiveStatus]}
                      </span>
                      {item.hidden && (
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-800/90 text-white">
                          Oculta no App
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#6E625E] font-semibold">
                      <span className="font-mono">ID: {item.videoId}</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#FAF4EB] border border-[#C8102E]/15 text-[#7A081A] font-bold">
                        {item.manual ? 'Manual' : 'YouTube RSS'}
                      </span>
                    </div>
                  </div>

                  {/* Fields */}
                  <div className="flex-1 space-y-2.5">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                      <div className="md:col-span-6">
                        <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                          Título
                        </label>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => updateLocalItem(item.id, { title: e.target.value })}
                          className="admin-input w-full px-3 py-2 text-xs font-bold"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                          Classificação / Override
                        </label>
                        <select
                          value={item.statusOverride || 'auto'}
                          onChange={(e) => {
                            const nextOverride = e.target.value as StreamStatusOverride;
                            updateLocalItem(item.id, { statusOverride: nextOverride });
                            persistItem(item, { statusOverride: nextOverride }, true);
                          }}
                          className="admin-input w-full px-2.5 py-2 text-xs font-bold"
                        >
                          <option value="auto">Automático</option>
                          <option value="live">Ao Vivo</option>
                          <option value="upcoming">Agendada (Próxima)</option>
                          <option value="past">Transmissão Passada</option>
                        </select>
                      </div>
                      <div className="md:col-span-3 flex gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                            Data
                          </label>
                          <input
                            type="date"
                            value={item.scheduledDate || ''}
                            onChange={(e) =>
                              updateLocalItem(item.id, { scheduledDate: e.target.value })
                            }
                            className="admin-input w-full px-2 py-2 text-xs font-semibold"
                          />
                        </div>
                        <div className="w-24">
                          <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                            Hora
                          </label>
                          <input
                            type="time"
                            value={item.scheduledTime || ''}
                            onChange={(e) =>
                              updateLocalItem(item.id, { scheduledTime: e.target.value })
                            }
                            className="admin-input w-full px-2 py-2 text-xs font-semibold"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        Descrição / Observações
                      </label>
                      <input
                        type="text"
                        value={item.description || ''}
                        onChange={(e) =>
                          updateLocalItem(item.id, { description: e.target.value })
                        }
                        placeholder="Observação exibida junto à agenda ou transmissão..."
                        className="admin-input w-full px-3 py-1.5 text-xs"
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => persistItem(item, undefined, true)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                            isDirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                          }`}
                        >
                          {isSaving ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : isDirty ? (
                            <Save size={13} />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                          {isDirty ? 'Salvar Alterações' : 'Salvar'}
                        </button>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() =>
                            persistItem(item, { hidden: !item.hidden }, true)
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                            item.hidden
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                          }`}
                        >
                          {item.hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                          {item.hidden ? 'Mostrar no App' : 'Ocultar do App'}
                        </button>

                        <a
                          href={item.link || `https://www.youtube.com/watch?v=${item.videoId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="admin-btn-secondary px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1"
                        >
                          <ExternalLink size={12} /> YouTube
                        </a>
                      </div>

                      {(item.manual ||
                        dbStreams.some(
                          (s) => s.id === item.id || s.videoId === item.videoId
                        )) && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleDeleteOrReset(item)}
                          className="admin-btn-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                        >
                          {item.manual ? <Trash2 size={13} /> : <RotateCcw size={13} />}
                          {item.manual ? 'Remover' : 'Restaurar Automático'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
