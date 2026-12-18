import React, { useState } from 'react';
import { Bell, Star, Calendar, ChevronRight, Share2, Check, MapPin, Navigation, ClipboardList } from 'lucide-react';
import { Share } from '@capacitor/share';
import { format } from 'date-fns';
import { AvisoItem } from '@shared/types';
import { PageHeader } from '../components/PageHeader';
import { DetailSheet } from '../components/DetailSheet';
import { RegistrationModal, RegistrationTarget } from '../components/RegistrationModal';
import { useAppContext } from '../context/AppContext';
import { cn } from '../lib/utils';
import { buildChurchDirectionsUrl, openChurchDirections } from '../lib/maps';

export function Notices({ onBack }: { onBack?: () => void }) {
  const { parish } = useAppContext();
  const [activeFilter, setActiveFilter] = useState('Todos');
  const [selectedNotice, setSelectedNotice] = useState<AvisoItem | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [regTarget, setRegTarget] = useState<RegistrationTarget | null>(null);

  const isRegistrationNotice = (notice: AvisoItem) =>
    /inscri[çc]|inscrev|matr[íi]cul/i.test(`${notice.titulo} ${notice.descricao}`);

  const baseFilters = ['Todos', 'Geral', 'Liturgia', 'GPC', 'EJC', 'Pastorais', 'Dízimo'];
  const extraCategories = Array.from(
    new Set(parish.avisos.map((n) => n.categoria).filter((c) => c && !baseFilters.includes(c)))
  );
  const filters = [...baseFilters, ...extraCategories];

  const filteredNotices = parish.avisos
    .filter((n) => (activeFilter === 'Todos' ? true : n.categoria === activeFilter))
    .sort((a, b) => Number(b.destaque) - Number(a.destaque));

  const leadFeatured =
    activeFilter === 'Todos' && filteredNotices[0]?.destaque ? filteredNotices[0] : null;
  const gridNotices = leadFeatured ? filteredNotices.slice(1) : filteredNotices;

  const formatShort = (dateStr: string, pattern = 'dd/MM/yyyy') => {
    try {
      const d = new Date(`${dateStr}T12:00:00`);
      return isNaN(d.getTime()) ? dateStr : format(d, pattern);
    } catch {
      return dateStr;
    }
  };

  const handleShareNotice = async (notice: AvisoItem) => {
    const text = `${notice.titulo}\n[${notice.categoria}]\n\n${notice.descricao}\n\nParóquia N. Sra. do Bom Conselho`;
    try {
      await Share.share({
        title: notice.titulo,
        text,
        dialogTitle: 'Compartilhar Comunicado',
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (navigator.clipboard) {
        navigator.clipboard
          .writeText(text)
          .then(() => {
            setCopiedNotice(true);
            setTimeout(() => setCopiedNotice(false), 2200);
          })
          .catch(() => {});
      }
    }
  };

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader title="Mural de Avisos" subtitle="Comunicados da Paróquia" onBack={onBack} />

      <div className="bg-surface/90 backdrop-blur-md border-b border-gold/15 px-4 md:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto hide-scrollbar">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={cn(
                'px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all',
                activeFilter === f
                  ? 'parish-btn-primary'
                  : 'bg-stone-100/90 text-stone-600 hover:bg-primary-soft hover:text-primary border border-stone-200/80'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8 space-y-5">
        {filteredNotices.length === 0 ? (
          <div className="parish-card rounded-[24px] flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 parish-icon-medallion rounded-full flex items-center justify-center text-primary/65 mb-4">
              <Bell size={28} strokeWidth={1.7} />
            </div>
            <h2 className="font-editorial text-xl font-bold text-stone-900">
              Tudo tranquilo por aqui
            </h2>
            <p className="text-xs text-stone-500 mt-1 max-w-xs">
              Nenhum aviso nesta categoria no momento.
            </p>
          </div>
        ) : (
          <>
            {leadFeatured && (
              <button
                type="button"
                onClick={() => setSelectedNotice(leadFeatured)}
                className="w-full text-left rounded-[26px] p-5 sm:p-6 parish-card parish-frame-gold hover:border-primary/45 active:scale-[0.992] transition-all group relative overflow-hidden"
              >
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-primary via-primary to-gold" />
                <div className="pl-2 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="parish-pill-upcoming px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                        <Star size={10} className="fill-current" /> Em Destaque
                      </span>
                      <span className="bg-primary-soft text-primary border border-primary/15 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                        {leadFeatured.categoria}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-stone-500 hidden sm:inline-flex items-center gap-1">
                      <Calendar size={12} className="text-gold" />
                      Até {formatShort(leadFeatured.fim, 'dd/MM/yyyy')}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-editorial text-2xl sm:text-[26px] font-bold text-stone-900 leading-tight group-hover:text-primary transition-colors">
                      {leadFeatured.titulo}
                    </h2>
                    <p className="text-xs sm:text-[13px] text-stone-600 leading-relaxed mt-2 line-clamp-2 max-w-3xl">
                      {leadFeatured.descricao}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gold/15 text-xs">
                    <span className="text-[11px] font-semibold text-stone-500 sm:hidden flex items-center gap-1">
                      <Calendar size={12} className="text-gold" />
                      Até {formatShort(leadFeatured.fim, 'dd/MM')}
                    </span>
                    <span className="font-bold text-primary inline-flex items-center gap-1 ml-auto group-hover:translate-x-0.5 transition-transform">
                      Ler comunicado <ChevronRight size={15} />
                    </span>
                  </div>
                </div>
              </button>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {gridNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => setSelectedNotice(notice)}
                  className={cn(
                    'parish-card text-left rounded-[22px] p-5 flex flex-col justify-between gap-3.5 hover:border-primary/35 active:scale-[0.988] transition-all group',
                    notice.destaque && 'border-l-[3px] border-l-primary'
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="bg-primary-soft text-primary border border-primary/15 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                        {notice.categoria}
                      </span>
                      {notice.destaque && (
                        <span className="text-[10px] font-extrabold text-gold uppercase tracking-wider inline-flex items-center gap-1">
                          <Star size={11} className="fill-current" /> Destaque
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-stone-900 text-[15px] leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                      {notice.titulo}
                    </h3>

                    <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                      {notice.descricao}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] pt-3 border-t border-gold/15 w-full">
                    <span className="text-stone-500 font-semibold flex items-center gap-1.5">
                      <Calendar size={12} strokeWidth={1.8} className="text-primary/80" />
                      {formatShort(notice.inicio, 'dd/MM')} – {formatShort(notice.fim, 'dd/MM')}
                    </span>
                    <span className="font-bold text-primary inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                      Ler <ChevronRight size={14} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </main>

      <DetailSheet
        open={Boolean(selectedNotice)}
        onClose={() => {
          setSelectedNotice(null);
          setCopiedNotice(false);
        }}
        title={selectedNotice?.titulo || ''}
        badge={
          selectedNotice && (
            <>
              <span className="bg-primary-soft text-primary border border-primary/15 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                {selectedNotice.categoria}
              </span>
              {selectedNotice.destaque && (
                <span className="parish-pill-upcoming px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                  <Star size={10} className="fill-current" /> Destaque
                </span>
              )}
            </>
          )
        }
        meta={
          selectedNotice && (
            <>
              <p className="flex items-center gap-2">
                <Calendar size={14} strokeWidth={2} className="text-primary shrink-0" />
                <span>
                  Válido de <strong>{formatShort(selectedNotice.inicio)}</strong> até{' '}
                  <strong>{formatShort(selectedNotice.fim)}</strong>
                </span>
              </p>
              <a
                href={buildChurchDirectionsUrl(parish.settings)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-primary font-semibold hover:underline underline-offset-2"
              >
                <MapPin size={14} strokeWidth={2} className="shrink-0" />
                <span>{parish.settings.parishName} — Traçar rota</span>
              </a>
            </>
          )
        }
        footer={
          selectedNotice && (
            <>
              {isRegistrationNotice(selectedNotice) && (
                <button
                  type="button"
                  onClick={() => {
                    const target: RegistrationTarget = {
                      origem: /catequese/i.test(selectedNotice.titulo) ? 'Catequese' : 'Aviso',
                      referenciaId: selectedNotice.id,
                      referenciaTitulo: selectedNotice.titulo,
                      subtitle: selectedNotice.categoria,
                    };
                    setSelectedNotice(null);
                    setRegTarget(target);
                  }}
                  className="parish-btn-primary px-3.5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <ClipboardList size={14} strokeWidth={2} />
                  Inscrever-se
                </button>
              )}
              <button
                type="button"
                onClick={() => openChurchDirections(parish.settings)}
                className="px-3.5 py-3 rounded-2xl bg-primary-soft text-primary border border-primary/20 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-primary/10 transition-colors"
              >
                <Navigation size={14} strokeWidth={2} />
                Ver Local
              </button>
              <button
                type="button"
                onClick={() => handleShareNotice(selectedNotice)}
                className="parish-btn-gold px-3.5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5"
              >
                {copiedNotice ? <Check size={15} /> : <Share2 size={15} strokeWidth={2} />}
                {copiedNotice ? 'Copiado!' : 'Compartilhar'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="flex-1 py-3 rounded-2xl parish-btn-primary font-bold text-sm"
              >
                Fechar
              </button>
            </>
          )
        }
      >
        {selectedNotice?.descricao}
      </DetailSheet>

      <RegistrationModal target={regTarget} onClose={() => setRegTarget(null)} />
    </div>
  );
}
