import React, { useState } from 'react';
import { Clock, MapPin, UserCheck, CalendarClock, Calendar, Radio, ChevronDown, Info, Navigation } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Tab } from '@shared/types';
import { PageHeader } from '../components/PageHeader';
import { IconParishChurch } from '../components/ParishIcons';
import { buildChurchDirectionsUrl } from '../lib/maps';
import { useAppContext } from '../context/AppContext';
import { getStreamStatus } from '../lib/api';
import { cn } from '../lib/utils';

interface MissasProps {
  onBack?: () => void;
  onNavigate?: (tab: Tab) => void;
}

export function Missas({ onBack, onNavigate }: MissasProps) {
  const { parish, youtubeVideos, openFullscreenStream } = useAppContext();
  const [filter, setFilter] = useState<'Todas' | 'Missa' | 'Adoração' | 'Confissão'>('Todas');
  const [guideOpen, setGuideOpen] = useState(false);

  const items = parish.missas.filter((m) => (filter === 'Todas' ? true : m.tipo === filter));
  const upcomingStreams = youtubeVideos.filter((v) => getStreamStatus(v) === 'upcoming');
  const liveStreams = youtubeVideos.filter((v) => getStreamStatus(v) === 'live');

  const formatScheduledDate = (ymd?: string) => {
    if (!ymd) return 'Em breve';
    try {
      const d = new Date(`${ymd}T12:00:00`);
      return isNaN(d.getTime()) ? ymd : format(d, "dd/MM/yyyy • EEEE", { locale: ptBR });
    } catch {
      return ymd;
    }
  };

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader
        title="Missas e Celebrações"
        subtitle={parish.settings.parishName}
        onBack={onBack}
      />

      {/* Filtro segmentado */}
      <div className="bg-surface/90 backdrop-blur-md border-b border-primary/15 px-4 md:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto">
          <div className="bg-stone-200/75 p-1 rounded-2xl grid grid-cols-4 gap-1.5 max-w-xl">
            {(['Todas', 'Missa', 'Adoração', 'Confissão'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={cn(
                  'py-2 rounded-xl text-xs font-bold transition-all truncate px-2',
                  filter === t
                    ? 'parish-btn-primary shadow-sm'
                    : 'text-stone-600 hover:text-primary'
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto w-full p-4 md:px-6 lg:px-8 space-y-6 flex-1">
        {/* Guia Acolhedor para Visitantes (recolhido por padrão para dar foco aos horários) */}
        <section className="parish-card rounded-[20px] overflow-hidden border border-gold/25 bg-gradient-to-r from-[#FFFDF7] to-white">
          <button
            type="button"
            onClick={() => setGuideOpen((prev) => !prev)}
            aria-expanded={guideOpen}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-primary-soft/40 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl parish-icon-medallion text-primary flex items-center justify-center shrink-0">
                <Info size={16} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-stone-900 truncate">
                  Primeira vez na igreja? Seja bem-vindo!
                </p>
                <p className="text-[11px] font-medium text-stone-500 truncate">
                  Toque para entender cada celebração
                </p>
              </div>
            </div>
            <ChevronDown
              size={18}
              className={cn(
                'text-primary/70 shrink-0 transition-transform duration-200',
                guideOpen && 'rotate-180'
              )}
            />
          </button>

          {guideOpen && (
            <div className="px-4 pb-4 pt-1 border-t border-gold/15 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-stone-700 leading-relaxed">
              <div className="bg-background/80 rounded-xl p-3 border border-gold/15">
                <p className="font-extrabold text-primary mb-0.5">Santa Missa</p>
                <p>Celebração aberta a todos (dura cerca de 1h; basta chegar com 10 min de antecedência).</p>
              </div>
              <div className="bg-background/80 rounded-xl p-3 border border-gold/15">
                <p className="font-extrabold text-primary mb-0.5">Adoração</p>
                <p>Momento tranquilo de oração silenciosa diante do Santíssimo Sacramento no altar.</p>
              </div>
              <div className="bg-background/80 rounded-xl p-3 border border-gold/15">
                <p className="font-extrabold text-primary mb-0.5">Confissão</p>
                <p>Conversa reservada e acolhedora com o sacerdote para reconciliação.</p>
              </div>
            </div>
          )}
        </section>

        {/* Próximas Transmissões Agendadas (YouTube / Paróquia) */}
        {(liveStreams.length > 0 || upcomingStreams.length > 0) && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary flex items-center gap-2">
                <CalendarClock size={16} />
                Próximas Transmissões Agendadas (YouTube / Paróquia)
              </h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('sermoes')}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  Ir para Lives & Agenda →
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liveStreams.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => openFullscreenStream(s)}
                  className="text-left parish-card-crimson rounded-[22px] p-4 text-white flex items-center gap-3.5 active:scale-[0.985] transition-transform"
                >
                  <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                    <Radio size={22} className="text-gold-bright animate-pulse" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="parish-pill-live inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider">
                      Ao Vivo Agora
                    </span>
                    <h3 className="font-bold text-sm mt-1 line-clamp-1">{s.title}</h3>
                    <p className="text-[11px] text-gold-light mt-0.5 font-semibold">
                      Toque para assistir em tela cheia
                    </p>
                  </div>
                </button>
              ))}

              {upcomingStreams.map((s) => (
                <div
                  key={s.id}
                  className="parish-card rounded-[22px] p-4 flex items-start gap-3.5 border-l-4 border-l-gold"
                >
                  <div className="w-11 h-11 rounded-2xl parish-btn-gold flex items-center justify-center shrink-0">
                    <Calendar size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                        Agendada
                      </span>
                      {s.scheduledTime && (
                        <span className="text-xs font-bold text-primary">{s.scheduledTime}</span>
                      )}
                    </div>
                    <h3 className="font-bold text-stone-900 text-sm mt-1.5 leading-snug">
                      {s.title}
                    </h3>
                    <p className="text-xs font-semibold text-primary mt-1 capitalize">
                      {formatScheduledDate(s.scheduledDate)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Horários Semanais na Igreja Matriz */}
        <section className="space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-stone-600">
            Programação Semanal na Matriz ({items.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((missa) => (
              <div
                key={missa.id}
                className="parish-card rounded-[22px] p-4 md:p-5 flex items-start gap-3.5"
              >
                <div className="w-11 h-11 rounded-[15px] parish-icon-medallion text-primary flex items-center justify-center flex-shrink-0">
                  <IconParishChurch size={20} strokeWidth={1.75} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary-soft text-primary border border-primary/15">
                      {missa.diaSemana}
                    </span>
                    <span className="text-xs font-extrabold text-primary flex items-center gap-1">
                      <Clock size={12} strokeWidth={2} /> {missa.horario}
                    </span>
                  </div>
                  <h3 className="font-bold text-stone-900 text-[15px] mt-1.5 leading-snug">
                    {missa.titulo}
                  </h3>
                  <a
                    href={buildChurchDirectionsUrl(parish.settings, missa.local)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-primary hover:underline underline-offset-2 flex items-center gap-1.5 mt-1 font-semibold w-fit"
                  >
                    <MapPin size={13} strokeWidth={1.8} className="text-primary flex-shrink-0" />
                    <span>{missa.local}</span>
                  </a>
                  {missa.celebrante && (
                    <p className="text-xs text-stone-500 flex items-center gap-1.5 mt-0.5">
                      <UserCheck size={13} strokeWidth={1.8} className="text-primary/70 flex-shrink-0" />
                      {missa.celebrante}
                    </p>
                  )}
                  {missa.observacao && (
                    <p className="text-xs text-stone-600 mt-2.5 bg-amber-50/60 border border-gold/25 rounded-xl px-3 py-2">
                      {missa.observacao}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {items.length === 0 && (
            <div className="parish-card rounded-[22px] text-center py-12 text-stone-500 text-sm font-medium">
              Nenhum horário encontrado nesta categoria.
            </div>
          )}
        </section>

        {/* Secretaria Paroquial */}
        <div className="parish-card rounded-[22px] p-5 border-l-4 border-l-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold text-primary uppercase tracking-wider">
              Secretaria Paroquial
            </p>
            <p className="text-xs md:text-sm text-stone-800 mt-1 font-semibold">
              {parish.settings.officeHours}
            </p>
            <a
              href={buildChurchDirectionsUrl(parish.settings)}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-stone-600 hover:text-primary mt-1 inline-flex items-center gap-1.5 underline-offset-2 hover:underline"
            >
              <MapPin size={13} strokeWidth={2} className="text-primary shrink-0" />
              <span>{parish.settings.address}</span>
            </a>
          </div>
          <a
            href={buildChurchDirectionsUrl(parish.settings)}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2.5 rounded-xl bg-primary-soft text-primary border border-primary/20 font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-primary/10 transition-colors shrink-0"
          >
            <Navigation size={14} strokeWidth={2} />
            Ver Local
          </a>
        </div>
      </main>
    </div>
  );
}
