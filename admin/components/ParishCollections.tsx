import React, { useState } from 'react';
import {
  Church,
  Bell,
  Calendar,
  Heart,
  BookOpen,
  Users,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Save,
  Upload,
  FolderOpen,
  Star,
  Loader2,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type {
  MissaItem,
  AvisoItem,
  EventoItem,
  IntencaoItem,
  CatequeseItem,
  PastoralItem,
  ParishSettings,
} from '@shared/types';
import { buildIntentionsPrintHtml } from './intentionsPrint';
import {
  createCollectionItem,
  updateCollectionItem,
  deleteCollectionItem,
  uploadAdminImage,
} from './api';
import { PhotoPickerModal } from './PhotoPickerModal';

type VisibilityFilter = 'all' | 'visible' | 'hidden';

function FilterBar({
  search,
  onSearchChange,
  visFilter,
  onVisFilterChange,
  placeholder,
}: {
  search: string;
  onSearchChange: (v: string) => void;
  visFilter: VisibilityFilter;
  onVisFilterChange: (v: VisibilityFilter) => void;
  placeholder: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-2.5">
      <input
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={placeholder}
        className="admin-input flex-1 px-3.5 py-2 text-xs font-semibold"
      />
      <div className="flex rounded-xl overflow-hidden border border-[#C8102E]/20 bg-white">
        {([
          ['all', 'Todos'],
          ['visible', 'Visíveis'],
          ['hidden', 'Ocultos'],
        ] as [VisibilityFilter, string][]).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onVisFilterChange(id)}
            className={`px-3 py-2 text-xs font-bold transition-colors ${
              visFilter === id
                ? 'bg-[#C8102E] text-white'
                : 'text-[#6E625E] hover:bg-[#FAF4EB]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ================================ MISSAS ================================ */
export function MissasSection({
  pin,
  items,
  onChange,
  onToast,
}: {
  pin: string;
  items: MissaItem[];
  onChange: (next: MissaItem[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState<VisibilityFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});

  const isHidden = (m: MissaItem) => m.ativo === false || m.hidden === true;

  const handleCreate = async () => {
    setBusyId('new');
    try {
      const created = await createCollectionItem<MissaItem>(pin, 'missas', {
        id: `m-${Date.now()}`,
        titulo: 'Nova Celebração',
        diaSemana: 'Domingo',
        data: '',
        horario: '19:00',
        local: 'Igreja Matriz N. S. do Bom Conselho',
        celebrante: 'Pe. Pároco',
        observacao: '',
        tipo: 'Missa',
        ordem: items.length + 1,
        ativo: true,
        hidden: false,
      });
      onChange([created, ...items]);
      onToast('Novo horário de celebração adicionado!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao criar celebração.', true);
    } finally {
      setBusyId(null);
    }
  };

  const updateLocal = (id: string, patch: Partial<MissaItem>) => {
    onChange(items.map((m) => (m.id === id ? { ...m, ...patch } : m)));
    setDirtyIds((prev) => ({ ...prev, [id]: true }));
  };

  const persist = async (m: MissaItem, patch?: Partial<MissaItem>) => {
    setBusyId(m.id);
    try {
      const updated = await updateCollectionItem<MissaItem>(pin, 'missas', m.id, {
        ...m,
        ...patch,
      });
      onChange(items.map((x) => (x.id === m.id ? updated : x)));
      setDirtyIds((prev) => ({ ...prev, [m.id]: false }));
      onToast('Celebração atualizada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao atualizar celebração.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteCollectionItem(pin, 'missas', id);
      onChange(items.filter((x) => x.id !== id));
      onToast('Celebração removida.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover celebração.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((m) => {
    const hidden = isHidden(m);
    if (visFilter === 'visible' && hidden) return false;
    if (visFilter === 'hidden' && !hidden) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (m.titulo ?? '').toLowerCase().includes(q) ||
        (m.diaSemana ?? '').toLowerCase().includes(q) ||
        (m.local ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <Church size={20} className="text-[#C8102E]" />
            Missas e Celebrações
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Crie, edite, oculte ou remova horários semanais e datas especiais.
          </p>
        </div>
        <button
          type="button"
          disabled={busyId === 'new'}
          onClick={handleCreate}
          className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
        >
          {busyId === 'new' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Adicionar Horário
        </button>
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        visFilter={visFilter}
        onVisFilterChange={setVisFilter}
        placeholder="Buscar por título, dia da semana ou local..."
      />

      <div className="space-y-3">
        {filtered.map((m) => {
          const hidden = isHidden(m);
          const dirty = Boolean(dirtyIds[m.id]);
          return (
            <div
              key={m.id}
              className={`rounded-2xl p-4 space-y-3 ${
                hidden ? 'admin-card-hidden' : 'admin-card'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Título
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs font-bold"
                    value={m.titulo}
                    onChange={(e) => updateLocal(m.id, { titulo: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Dia da Semana
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs font-semibold"
                    value={m.diaSemana}
                    onChange={(e) => updateLocal(m.id, { diaSemana: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Data Específica
                  </label>
                  <input
                    type="date"
                    className="admin-input w-full px-2.5 py-2 text-xs"
                    value={m.data || ''}
                    onChange={(e) => updateLocal(m.id, { data: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Horário
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs font-semibold"
                    value={m.horario}
                    onChange={(e) => updateLocal(m.id, { horario: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Tipo
                  </label>
                  <select
                    className="admin-input w-full px-2.5 py-2 text-xs font-bold"
                    value={m.tipo}
                    onChange={(e) => {
                      const nextTipo = e.target.value as MissaItem['tipo'];
                      updateLocal(m.id, { tipo: nextTipo });
                      persist(m, { tipo: nextTipo });
                    }}
                  >
                    <option value="Missa">Missa</option>
                    <option value="Adoração">Adoração</option>
                    <option value="Confissão">Confissão</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Local
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={m.local}
                    onChange={(e) => updateLocal(m.id, { local: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Celebrante
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={m.celebrante}
                    onChange={(e) => updateLocal(m.id, { celebrante: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Observação
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={m.observacao || ''}
                    placeholder="Ex: Transmissão ao vivo pelo YouTube"
                    onChange={(e) => updateLocal(m.id, { observacao: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Ordem
                  </label>
                  <input
                    type="number"
                    className="admin-input w-full px-2.5 py-2 text-xs font-bold"
                    value={m.ordem ?? ''}
                    placeholder="1"
                    onChange={(e) =>
                      updateLocal(m.id, {
                        ordem: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === m.id}
                    onClick={() => persist(m)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                      dirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                    }`}
                  >
                    <Save size={13} /> {dirty ? 'Salvar Alterações' : 'Salvar'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === m.id}
                    onClick={() =>
                      persist(m, { ativo: hidden, hidden: !hidden })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                      hidden
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                    {hidden ? 'Mostrar no App' : 'Ocultar do App'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busyId === m.id}
                  onClick={() => handleDelete(m.id)}
                  className="admin-btn-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 size={13} /> Excluir
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ================================ AVISOS ================================ */
export function AvisosSection({
  pin,
  items,
  onChange,
  onToast,
}: {
  pin: string;
  items: AvisoItem[];
  onChange: (next: AvisoItem[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState<VisibilityFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});
  const todayStr = new Date().toISOString().slice(0, 10);

  const isHidden = (a: AvisoItem) => a.ativo === false || a.hidden === true;

  const handleCreate = async () => {
    setBusyId('new');
    try {
      const created = await createCollectionItem<AvisoItem>(pin, 'avisos', {
        id: `a-${Date.now()}`,
        titulo: 'Novo Aviso Paroquial',
        categoria: 'Geral',
        descricao: '',
        inicio: todayStr,
        fim: '2027-12-31',
        destaque: false,
        ativo: true,
        hidden: false,
      });
      onChange([created, ...items]);
      onToast('Novo aviso criado!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao criar aviso.', true);
    } finally {
      setBusyId(null);
    }
  };

  const updateLocal = (id: string, patch: Partial<AvisoItem>) => {
    onChange(items.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    setDirtyIds((prev) => ({ ...prev, [id]: true }));
  };

  const persist = async (a: AvisoItem, patch?: Partial<AvisoItem>) => {
    setBusyId(a.id);
    try {
      const updated = await updateCollectionItem<AvisoItem>(pin, 'avisos', a.id, {
        ...a,
        ...patch,
      });
      onChange(items.map((x) => (x.id === a.id ? updated : x)));
      setDirtyIds((prev) => ({ ...prev, [a.id]: false }));
      onToast('Aviso atualizado!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao atualizar aviso.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteCollectionItem(pin, 'avisos', id);
      onChange(items.filter((x) => x.id !== id));
      onToast('Aviso removido.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover aviso.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((a) => {
    const hidden = isHidden(a);
    if (visFilter === 'visible' && hidden) return false;
    if (visFilter === 'hidden' && !hidden) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (a.titulo ?? '').toLowerCase().includes(q) ||
        (a.categoria ?? '').toLowerCase().includes(q) ||
        (a.descricao ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <Bell size={20} className="text-[#C8102E]" />
            Mural de Avisos
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Publique comunicados urgentes, defina vigência e destaque avisos na tela inicial.
          </p>
        </div>
        <button
          type="button"
          disabled={busyId === 'new'}
          onClick={handleCreate}
          className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
        >
          {busyId === 'new' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Novo Aviso
        </button>
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        visFilter={visFilter}
        onVisFilterChange={setVisFilter}
        placeholder="Buscar avisos por título, categoria ou texto..."
      />

      <div className="space-y-3">
        {filtered.map((a) => {
          const hidden = isHidden(a);
          const dirty = Boolean(dirtyIds[a.id]);
          return (
            <div
              key={a.id}
              className={`rounded-2xl p-4 space-y-3 ${
                hidden ? 'admin-card-hidden' : 'admin-card'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Título do Aviso
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs font-bold"
                    value={a.titulo}
                    onChange={(e) => updateLocal(a.id, { titulo: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Categoria
                  </label>
                  <select
                    className="admin-input w-full px-2.5 py-2 text-xs font-bold"
                    value={a.categoria}
                    onChange={(e) => {
                      updateLocal(a.id, { categoria: e.target.value });
                      persist(a, { categoria: e.target.value });
                    }}
                  >
                    {['Geral', 'Liturgia', 'GPC', 'EJC', 'Pastorais', 'Dízimo'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Início
                  </label>
                  <input
                    type="date"
                    className="admin-input w-full px-2.5 py-2 text-xs"
                    value={a.inicio}
                    onChange={(e) => updateLocal(a.id, { inicio: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Fim
                  </label>
                  <input
                    type="date"
                    className="admin-input w-full px-2.5 py-2 text-xs"
                    value={a.fim}
                    onChange={(e) => updateLocal(a.id, { fim: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-1 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => persist(a, { destaque: !a.destaque })}
                    title="Destacar na tela inicial"
                    className={`w-full py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 border ${
                      a.destaque
                        ? 'bg-[#F4CC6A] border-[#A97718] text-[#560512]'
                        : 'bg-white border-[#C8102E]/20 text-[#6E625E]'
                    }`}
                  >
                    <Star size={13} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                  Texto do Aviso
                </label>
                <textarea
                  rows={2}
                  className="admin-input w-full px-3 py-2 text-xs"
                  value={a.descricao}
                  placeholder="Descrição completa do aviso..."
                  onChange={(e) => updateLocal(a.id, { descricao: e.target.value })}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => persist(a)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                      dirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                    }`}
                  >
                    <Save size={13} /> {dirty ? 'Salvar Alterações' : 'Salvar'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() =>
                      persist(a, { ativo: hidden, hidden: !hidden })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                      hidden
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                    {hidden ? 'Mostrar no App' : 'Ocultar do App'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busyId === a.id}
                  onClick={() => handleDelete(a.id)}
                  className="admin-btn-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 size={13} /> Excluir
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ================================ EVENTOS ================================ */
export function EventosSection({
  pin,
  items,
  onChange,
  onToast,
}: {
  pin: string;
  items: EventoItem[];
  onChange: (next: EventoItem[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState<VisibilityFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});
  const [pickerEventId, setPickerEventId] = useState<string | null>(null);
  const todayStr = new Date().toISOString().slice(0, 10);

  const isHidden = (e: EventoItem) => e.ativo === false || e.hidden === true;

  const handleCreate = async () => {
    setBusyId('new');
    try {
      const created = await createCollectionItem<EventoItem>(pin, 'eventos', {
        id: `e-${Date.now()}`,
        titulo: 'Novo Evento Paroquial',
        categoria: 'Festa',
        data: todayStr,
        horario: '19:00',
        local: 'Igreja Matriz',
        descricao: '',
        imagem: '/parish-photos/matriz-fachada-dia.jpg',
        destaque: false,
        ativo: true,
        hidden: false,
      });
      onChange([created, ...items]);
      onToast('Novo evento criado!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao criar evento.', true);
    } finally {
      setBusyId(null);
    }
  };

  const updateLocal = (id: string, patch: Partial<EventoItem>) => {
    onChange(items.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)));
    setDirtyIds((prev) => ({ ...prev, [id]: true }));
  };

  const persist = async (ev: EventoItem, patch?: Partial<EventoItem>) => {
    setBusyId(ev.id);
    try {
      const updated = await updateCollectionItem<EventoItem>(pin, 'eventos', ev.id, {
        ...ev,
        ...patch,
      });
      onChange(items.map((x) => (x.id === ev.id ? updated : x)));
      setDirtyIds((prev) => ({ ...prev, [ev.id]: false }));
      onToast('Evento atualizado!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao atualizar evento.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteCollectionItem(pin, 'eventos', id);
      onChange(items.filter((x) => x.id !== id));
      onToast('Evento removido.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover evento.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((ev) => {
    const hidden = isHidden(ev);
    if (visFilter === 'visible' && hidden) return false;
    if (visFilter === 'hidden' && !hidden) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (ev.titulo ?? '').toLowerCase().includes(q) ||
        (ev.categoria ?? '').toLowerCase().includes(q) ||
        (ev.local ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <Calendar size={20} className="text-[#C8102E]" />
            Eventos e Festas
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Gerencie novenas, festas da padroeira, encontros e imagens locais ou enviadas.
          </p>
        </div>
        <button
          type="button"
          disabled={busyId === 'new'}
          onClick={handleCreate}
          className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
        >
          {busyId === 'new' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Novo Evento
        </button>
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        visFilter={visFilter}
        onVisFilterChange={setVisFilter}
        placeholder="Buscar eventos por título, local ou categoria..."
      />

      <div className="space-y-3.5">
        {filtered.map((ev) => {
          const hidden = isHidden(ev);
          const dirty = Boolean(dirtyIds[ev.id]);
          return (
            <div
              key={ev.id}
              className={`rounded-2xl p-4 space-y-3 ${
                hidden ? 'admin-card-hidden' : 'admin-card'
              }`}
            >
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Preview */}
                <div className="w-full lg:w-44 shrink-0 space-y-2">
                  <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#FAF4EB] border border-[#C8102E]/20">
                    {ev.imagem ? (
                      <img
                        src={ev.imagem}
                        alt={ev.titulo}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[11px] text-[#6E625E]">
                        Sem imagem
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPickerEventId(ev.id)}
                      className="admin-btn-secondary flex-1 py-1.5 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1"
                    >
                      <FolderOpen size={11} /> Local
                    </button>
                    <label className="admin-btn-gold flex-1 py-1.5 rounded-xl text-[10px] font-black cursor-pointer flex items-center justify-center gap-1">
                      <Upload size={11} /> Enviar
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const url = await uploadAdminImage(pin, f);
                            await persist(ev, { imagem: url });
                          } catch (err) {
                            onToast((err as Error).message || 'Erro no upload.', true);
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* Fields */}
                <div className="flex-1 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-5">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        Título do Evento
                      </label>
                      <input
                        className="admin-input w-full px-3 py-2 text-xs font-bold"
                        value={ev.titulo}
                        onChange={(e) => updateLocal(ev.id, { titulo: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        Categoria
                      </label>
                      <input
                        className="admin-input w-full px-3 py-2 text-xs font-semibold"
                        value={ev.categoria}
                        onChange={(e) => updateLocal(ev.id, { categoria: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        Data
                      </label>
                      <input
                        type="date"
                        className="admin-input w-full px-2.5 py-2 text-xs"
                        value={ev.data}
                        onChange={(e) => updateLocal(ev.id, { data: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        Horário
                      </label>
                      <input
                        className="admin-input w-full px-3 py-2 text-xs"
                        value={ev.horario}
                        onChange={(e) => updateLocal(ev.id, { horario: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        Local
                      </label>
                      <input
                        className="admin-input w-full px-3 py-2 text-xs"
                        value={ev.local}
                        onChange={(e) => updateLocal(ev.id, { local: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        URL / Caminho da Imagem
                      </label>
                      <input
                        className="admin-input w-full px-3 py-2 text-xs"
                        value={ev.imagem || ''}
                        onChange={(e) => updateLocal(ev.id, { imagem: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => persist(ev, { destaque: !ev.destaque })}
                        className={`w-full py-2 px-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 border ${
                          ev.destaque
                            ? 'bg-[#F4CC6A] border-[#A97718] text-[#560512]'
                            : 'bg-white border-[#C8102E]/20 text-[#6E625E]'
                        }`}
                      >
                        <Star size={12} /> Destaque
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={ev.descricao}
                    placeholder="Descrição do evento..."
                    onChange={(e) => updateLocal(ev.id, { descricao: e.target.value })}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === ev.id}
                        onClick={() => persist(ev)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                          dirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                        }`}
                      >
                        <Save size={13} /> {dirty ? 'Salvar Alterações' : 'Salvar'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ev.id}
                        onClick={() =>
                          persist(ev, { ativo: hidden, hidden: !hidden })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                          hidden
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-amber-50 border-amber-300 text-amber-900'
                        }`}
                      >
                        {hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                        {hidden ? 'Mostrar no App' : 'Ocultar do App'}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === ev.id}
                      onClick={() => handleDelete(ev.id)}
                      className="admin-btn-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <Trash2 size={13} /> Excluir
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <PhotoPickerModal
        open={pickerEventId !== null}
        pin={pin}
        title="Escolher Imagem do Evento"
        currentUrl={items.find((x) => x.id === pickerEventId)?.imagem}
        onClose={() => setPickerEventId(null)}
        onError={(msg) => onToast(msg, true)}
        onSelect={(url) => {
          const ev = items.find((x) => x.id === pickerEventId);
          if (ev) persist(ev, { imagem: url });
        }}
      />
    </div>
  );
}

/* ================================ INTENÇÕES ================================ */
export function IntencoesSection({
  pin,
  items,
  settings,
  onChange,
  onToast,
}: {
  pin: string;
  items: IntencaoItem[];
  settings?: ParishSettings;
  onChange: (next: IntencaoItem[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState<VisibilityFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});
  const todayStr = new Date().toISOString().slice(0, 10);

  const isHidden = (i: IntencaoItem) => i.aprovado === false || i.hidden === true;

  const handleCreate = async () => {
    setBusyId('new');
    try {
      const created = await createCollectionItem<IntencaoItem>(pin, 'intencoes', {
        id: `i-${Date.now()}`,
        texto: 'Nova intenção de oração comunitária',
        tipo: 'Geral',
        solicitante: 'Secretaria Paroquial',
        origem: 'admin',
        inicio: todayStr,
        fim: '2027-12-31',
        aprovado: true,
        hidden: false,
      });
      onChange([created, ...items]);
      onToast('Intenção adicionada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao adicionar intenção.', true);
    } finally {
      setBusyId(null);
    }
  };

  const updateLocal = (id: string, patch: Partial<IntencaoItem>) => {
    onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    setDirtyIds((prev) => ({ ...prev, [id]: true }));
  };

  const persist = async (it: IntencaoItem, patch?: Partial<IntencaoItem>) => {
    setBusyId(it.id);
    try {
      const updated = await updateCollectionItem<IntencaoItem>(pin, 'intencoes', it.id, {
        ...it,
        ...patch,
      });
      onChange(items.map((x) => (x.id === it.id ? updated : x)));
      setDirtyIds((prev) => ({ ...prev, [it.id]: false }));
      onToast('Intenção atualizada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao atualizar intenção.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteCollectionItem(pin, 'intencoes', id);
      onChange(items.filter((x) => x.id !== id));
      onToast('Intenção removida.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover intenção.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((it) => {
    const hidden = isHidden(it);
    if (visFilter === 'visible' && hidden) return false;
    if (visFilter === 'hidden' && !hidden) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (it.texto ?? '').toLowerCase().includes(q) ||
        (it.origem !== 'app' && (it.solicitante ?? '').toLowerCase().includes(q)) ||
        (it.tipo ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handlePrintPdf = () => {
    if (filtered.length === 0) {
      onToast('Nenhuma intenção no filtro atual para imprimir.', true);
      return;
    }
    const filterLabel =
      visFilter === 'visible'
        ? 'Somente Visíveis no App'
        : visFilter === 'hidden'
          ? 'Somente Ocultas / Pendentes'
          : 'Todas as Intenções Filtradas';
    const html = buildIntentionsPrintHtml({
      items: filtered,
      settings,
      filterLabel,
    });
    const printWin = window.open('', '_blank', 'width=920,height=780');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(html);
      printWin.document.close();
      return;
    }
    // Fallback iframe when popup blocker is active
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 1500);
      }, 300);
    } else {
      iframe.remove();
      onToast('Não foi possível abrir a janela de impressão.', true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <Heart size={20} className="text-[#C8102E]" />
            Intenções de Oração
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Aprove, edite, oculte ou imprima em PDF. Intenções enviadas pelo app chegam sem o nome do autor.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrintPdf}
            className="admin-btn-gold px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
          >
            <Printer size={14} />
            Imprimir PDF ({filtered.length})
          </button>
          <button
            type="button"
            disabled={busyId === 'new'}
            onClick={handleCreate}
            className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
          >
            {busyId === 'new' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Adicionar Intenção
          </button>
        </div>
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        visFilter={visFilter}
        onVisFilterChange={setVisFilter}
        placeholder="Buscar por pedido ou tipo..."
      />

      <div className="space-y-3">
        {filtered.map((it) => {
          const hidden = isHidden(it);
          const dirty = Boolean(dirtyIds[it.id]);
          return (
            <div
              key={it.id}
              className={`rounded-2xl p-4 space-y-2.5 ${
                hidden ? 'admin-card-hidden' : 'admin-card'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Pedido / Intenção
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs font-bold"
                    value={it.texto}
                    onChange={(e) => updateLocal(it.id, { texto: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Tipo
                  </label>
                  <select
                    className="admin-input w-full px-2.5 py-2 text-xs font-bold"
                    value={it.tipo}
                    onChange={(e) => {
                      const nextTipo = e.target.value as IntencaoItem['tipo'];
                      updateLocal(it.id, { tipo: nextTipo });
                      persist(it, { tipo: nextTipo });
                    }}
                  >
                    {['Ação de Graças', 'Saúde', 'Falecimento', 'Família', 'Geral'].map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    {it.origem === 'app' ? 'Origem / Privacidade' : 'Solicitante'}
                  </label>
                  {it.origem === 'app' ? (
                    <div className="px-2.5 py-2 rounded-lg bg-[#F9EAE4] border border-[#C8102E]/15 text-[11px] font-bold text-[#7A081A] flex items-center gap-1.5">
                      <ShieldCheck size={13} className="flex-shrink-0" />
                      <span className="truncate">
                        App (sem nome){it.duracaoDias ? ` • ${it.duracaoDias}d` : ''}
                      </span>
                    </div>
                  ) : (
                    <input
                      className="admin-input w-full px-3 py-2 text-xs"
                      value={it.solicitante || ''}
                      onChange={(e) => updateLocal(it.id, { solicitante: e.target.value })}
                    />
                  )}
                </div>
                <div className="sm:col-span-3 flex gap-2">
                  <div className="flex-1">
                    <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                      Início
                    </label>
                    <input
                      type="date"
                      className="admin-input w-full px-2 py-2 text-xs"
                      value={it.inicio}
                      onChange={(e) => updateLocal(it.id, { inicio: e.target.value })}
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                      Fim
                    </label>
                    <input
                      type="date"
                      className="admin-input w-full px-2 py-2 text-xs"
                      value={it.fim}
                      onChange={(e) => updateLocal(it.id, { fim: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === it.id}
                    onClick={() => persist(it)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                      dirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                    }`}
                  >
                    <Save size={13} /> {dirty ? 'Salvar Alterações' : 'Salvar'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === it.id}
                    onClick={() =>
                      persist(it, { aprovado: hidden, hidden: !hidden })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                      hidden
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                    {hidden ? 'Aprovar / Mostrar' : 'Ocultar do App'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busyId === it.id}
                  onClick={() => handleDelete(it.id)}
                  className="admin-btn-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 size={13} /> Excluir
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ================================ CATEQUESE ================================ */
export function CatequeseSection({
  pin,
  items,
  onChange,
  onToast,
}: {
  pin: string;
  items: CatequeseItem[];
  onChange: (next: CatequeseItem[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState<VisibilityFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});

  const isHidden = (c: CatequeseItem) => c.ativo === false || c.hidden === true;

  const handleCreate = async () => {
    setBusyId('new');
    try {
      const created = await createCollectionItem<CatequeseItem>(pin, 'catequese', {
        id: `c-${Date.now()}`,
        turma: 'Nova Turma de Catequese',
        diaHorario: 'Sábados • 09:00',
        local: 'Salão Paroquial',
        catequista: 'Equipe de Catequese',
        idadePublico: 'A partir de 9 anos',
        inscricoesAbertas: true,
        descricao: '',
        ativo: true,
        hidden: false,
      });
      onChange([created, ...items]);
      onToast('Turma de catequese criada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao criar turma.', true);
    } finally {
      setBusyId(null);
    }
  };

  const updateLocal = (id: string, patch: Partial<CatequeseItem>) => {
    onChange(items.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    setDirtyIds((prev) => ({ ...prev, [id]: true }));
  };

  const persist = async (c: CatequeseItem, patch?: Partial<CatequeseItem>) => {
    setBusyId(c.id);
    try {
      const updated = await updateCollectionItem<CatequeseItem>(pin, 'catequese', c.id, {
        ...c,
        ...patch,
      });
      onChange(items.map((x) => (x.id === c.id ? updated : x)));
      setDirtyIds((prev) => ({ ...prev, [c.id]: false }));
      onToast('Turma atualizada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao atualizar turma.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteCollectionItem(pin, 'catequese', id);
      onChange(items.filter((x) => x.id !== id));
      onToast('Turma removida.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover turma.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((c) => {
    const hidden = isHidden(c);
    if (visFilter === 'visible' && hidden) return false;
    if (visFilter === 'hidden' && !hidden) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (c.turma ?? '').toLowerCase().includes(q) ||
        (c.catequista ?? '').toLowerCase().includes(q) ||
        (c.local ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <BookOpen size={20} className="text-[#C8102E]" />
            Turmas de Catequese
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Edite todos os detalhes das turmas, catequistas, faixa etária e status de inscrição.
          </p>
        </div>
        <button
          type="button"
          disabled={busyId === 'new'}
          onClick={handleCreate}
          className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
        >
          {busyId === 'new' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Nova Turma
        </button>
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        visFilter={visFilter}
        onVisFilterChange={setVisFilter}
        placeholder="Buscar turmas, catequista ou local..."
      />

      <div className="space-y-3">
        {filtered.map((c) => {
          const hidden = isHidden(c);
          const dirty = Boolean(dirtyIds[c.id]);
          return (
            <div
              key={c.id}
              className={`rounded-2xl p-4 space-y-3 ${
                hidden ? 'admin-card-hidden' : 'admin-card'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Nome da Turma
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs font-bold"
                    value={c.turma}
                    onChange={(e) => updateLocal(c.id, { turma: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Dia e Horário
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={c.diaHorario}
                    onChange={(e) => updateLocal(c.id, { diaHorario: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Local
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={c.local}
                    onChange={(e) => updateLocal(c.id, { local: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() =>
                      persist(c, { inscricoesAbertas: !c.inscricoesAbertas })
                    }
                    className={`w-full py-2 px-2.5 rounded-xl text-[11px] font-black border ${
                      c.inscricoesAbertas
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-stone-100 border-stone-300 text-stone-600'
                    }`}
                  >
                    {c.inscricoesAbertas ? 'Inscrições Abertas' : 'Inscrições Fechadas'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Catequista / Equipe
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={c.catequista}
                    onChange={(e) => updateLocal(c.id, { catequista: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Idade / Público
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={c.idadePublico}
                    onChange={(e) => updateLocal(c.id, { idadePublico: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                  Descrição e Documentos
                </label>
                <textarea
                  rows={2}
                  className="admin-input w-full px-3 py-2 text-xs"
                  value={c.descricao}
                  placeholder="Informações sobre encontros, documentos ou preparação..."
                  onChange={(e) => updateLocal(c.id, { descricao: e.target.value })}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => persist(c)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                      dirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                    }`}
                  >
                    <Save size={13} /> {dirty ? 'Salvar Alterações' : 'Salvar'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() =>
                      persist(c, { ativo: hidden, hidden: !hidden })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                      hidden
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                    {hidden ? 'Mostrar no App' : 'Ocultar do App'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busyId === c.id}
                  onClick={() => handleDelete(c.id)}
                  className="admin-btn-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 size={13} /> Excluir
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ================================ PASTORAIS ================================ */
export function PastoraisSection({
  pin,
  items,
  onChange,
  onToast,
}: {
  pin: string;
  items: PastoralItem[];
  onChange: (next: PastoralItem[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState<VisibilityFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});

  const isHidden = (p: PastoralItem) => p.ativo === false || p.hidden === true;

  const handleCreate = async () => {
    setBusyId('new');
    try {
      const created = await createCollectionItem<PastoralItem>(pin, 'pastorais', {
        id: `p-${Date.now()}`,
        nome: 'Nova Pastoral / Movimento',
        sigla: 'NP',
        coordenador: 'Coordenação',
        diaHorario: 'Semanal',
        local: 'Salão Paroquial',
        descricao: '',
        contato: '',
        ativo: true,
        hidden: false,
      });
      onChange([created, ...items]);
      onToast('Pastoral adicionada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao criar pastoral.', true);
    } finally {
      setBusyId(null);
    }
  };

  const updateLocal = (id: string, patch: Partial<PastoralItem>) => {
    onChange(items.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setDirtyIds((prev) => ({ ...prev, [id]: true }));
  };

  const persist = async (p: PastoralItem, patch?: Partial<PastoralItem>) => {
    setBusyId(p.id);
    try {
      const updated = await updateCollectionItem<PastoralItem>(pin, 'pastorais', p.id, {
        ...p,
        ...patch,
      });
      onChange(items.map((x) => (x.id === p.id ? updated : x)));
      setDirtyIds((prev) => ({ ...prev, [p.id]: false }));
      onToast('Pastoral atualizada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao atualizar pastoral.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteCollectionItem(pin, 'pastorais', id);
      onChange(items.filter((x) => x.id !== id));
      onToast('Pastoral removida.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover pastoral.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((p) => {
    const hidden = isHidden(p);
    if (visFilter === 'visible' && hidden) return false;
    if (visFilter === 'hidden' && !hidden) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (p.nome ?? '').toLowerCase().includes(q) ||
        (p.sigla ?? '').toLowerCase().includes(q) ||
        (p.coordenador ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <Users size={20} className="text-[#C8102E]" />
            Pastorais e Movimentos
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Gerencie nome, sigla, coordenação, horários, local, descrição e contato.
          </p>
        </div>
        <button
          type="button"
          disabled={busyId === 'new'}
          onClick={handleCreate}
          className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
        >
          {busyId === 'new' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Nova Pastoral
        </button>
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        visFilter={visFilter}
        onVisFilterChange={setVisFilter}
        placeholder="Buscar por nome, sigla ou coordenador..."
      />

      <div className="space-y-3">
        {filtered.map((p) => {
          const hidden = isHidden(p);
          const dirty = Boolean(dirtyIds[p.id]);
          return (
            <div
              key={p.id}
              className={`rounded-2xl p-4 space-y-3 ${
                hidden ? 'admin-card-hidden' : 'admin-card'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Nome da Pastoral / Movimento
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs font-bold"
                    value={p.nome}
                    onChange={(e) => updateLocal(p.id, { nome: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Sigla
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs font-bold uppercase"
                    value={p.sigla}
                    onChange={(e) => updateLocal(p.id, { sigla: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Coordenador(a)
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={p.coordenador}
                    onChange={(e) => updateLocal(p.id, { coordenador: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Dia e Horário
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={p.diaHorario}
                    onChange={(e) => updateLocal(p.id, { diaHorario: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Local
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={p.local}
                    onChange={(e) => updateLocal(p.id, { local: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                    Contato (WhatsApp / Telefone)
                  </label>
                  <input
                    className="admin-input w-full px-3 py-2 text-xs"
                    value={p.contato || ''}
                    placeholder="(83) 9..."
                    onChange={(e) => updateLocal(p.id, { contato: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                  Descrição
                </label>
                <textarea
                  rows={2}
                  className="admin-input w-full px-3 py-2 text-xs"
                  value={p.descricao}
                  placeholder="Missão e atividades da pastoral..."
                  onChange={(e) => updateLocal(p.id, { descricao: e.target.value })}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => persist(p)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                      dirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                    }`}
                  >
                    <Save size={13} /> {dirty ? 'Salvar Alterações' : 'Salvar'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() =>
                      persist(p, { ativo: hidden, hidden: !hidden })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                      hidden
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                    {hidden ? 'Mostrar no App' : 'Ocultar do App'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() => handleDelete(p.id)}
                  className="admin-btn-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 size={13} /> Excluir
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
