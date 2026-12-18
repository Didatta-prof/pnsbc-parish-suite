import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Sparkles, MapPin, Clock } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PageHeader } from '../components/PageHeader';
import { useAppContext } from '../context/AppContext';
import {
  getLiturgicalDayInfo,
  LITURGICAL_COLORS,
  LiturgicalColorKey,
} from '../lib/liturgicalCalendar';
import { cn } from '../lib/utils';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const COLOR_ORDER: LiturgicalColorKey[] = ['branco', 'vermelho', 'verde', 'roxo', 'rosa'];

export function LiturgicalCalendar({ onBack }: { onBack?: () => void }) {
  const { parish } = useAppContext();
  const today = useMemo(() => new Date(), []);
  const [viewMonth, setViewMonth] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), 1, 12, 0, 0)
  );
  const [selectedDate, setSelectedDate] = useState<Date>(today);

  const todayInfo = useMemo(
    () => getLiturgicalDayInfo(today, parish.eventos),
    [today, parish.eventos]
  );

  const selectedInfo = useMemo(
    () => getLiturgicalDayInfo(selectedDate, parish.eventos),
    [selectedDate, parish.eventos]
  );

  const selectedEvents = useMemo(
    () => parish.eventos.filter((ev) => ev.data === selectedInfo.ymd),
    [parish.eventos, selectedInfo.ymd]
  );

  const monthDays = useMemo(() => {
    const start = startOfMonth(viewMonth);
    const end = endOfMonth(viewMonth);
    return eachDayOfInterval({ start, end });
  }, [viewMonth]);

  const leadingBlanks = useMemo(() => startOfMonth(viewMonth).getDay(), [viewMonth]);

  const todayYmd = format(today, 'yyyy-MM-dd');

  return (
    <div className="pb-28 md:pb-10 min-h-screen bg-transparent flex flex-col">
      <PageHeader
        title="Calendário Litúrgico"
        subtitle="Cores e tempos da Igreja"
        onBack={onBack}
      />

      <main className="max-w-4xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8 space-y-5">
        {/* Card do Dia de Hoje */}
        <section className="parish-card parish-frame-gold rounded-[26px] p-5 flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center shadow-md border-2 border-white"
            style={{ backgroundColor: todayInfo.color.hex }}
          >
            <CalendarIcon size={24} className="text-white drop-shadow-sm" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border',
                  todayInfo.color.badgeClass
                )}
              >
                <span className={cn('w-2 h-2 rounded-full', todayInfo.color.dotClass)} />
                Cor de Hoje: {todayInfo.color.label}
              </span>
              <span className="text-[11px] font-bold text-stone-500 capitalize">
                {format(today, "dd 'de' MMMM", { locale: ptBR })}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-stone-900 mt-1 leading-snug">
              {todayInfo.celebration}
            </h2>
            <p className="text-xs font-medium text-stone-600 mt-0.5">
              {todayInfo.season} • {todayInfo.color.meaning}
            </p>
          </div>
        </section>

        {/* Calendário Mensal */}
        <section className="parish-card rounded-[26px] p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <button
              type="button"
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
              aria-label="Mês anterior"
              className="w-10 h-10 rounded-full bg-primary-soft text-primary hover:bg-primary hover:text-white flex items-center justify-center transition-colors"
            >
              <ChevronLeft size={20} />
            </button>

            <h3 className="font-editorial text-xl sm:text-2xl font-bold text-stone-900 capitalize">
              {format(viewMonth, "MMMM 'de' yyyy", { locale: ptBR })}
            </h3>

            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              aria-label="Próximo mês"
              className="w-10 h-10 rounded-full bg-primary-soft text-primary hover:bg-primary hover:text-white flex items-center justify-center transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="text-[11px] font-extrabold uppercase tracking-wider text-stone-500 py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="aspect-square" />
            ))}

            {monthDays.map((dayDate) => {
              const info = getLiturgicalDayInfo(dayDate, parish.eventos);
              const isSelected = info.ymd === selectedInfo.ymd;
              const isToday = info.ymd === todayYmd;
              const hasEvent = parish.eventos.some((ev) => ev.data === info.ymd);

              return (
                <button
                  key={info.ymd}
                  type="button"
                  onClick={() => setSelectedDate(dayDate)}
                  className={cn(
                    'relative aspect-square rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95',
                    info.color.dayBgClass,
                    info.color.dayTextClass,
                    isSelected && `ring-2 ring-offset-1 ${info.color.ringClass} shadow-md`,
                    isToday && !isSelected && 'ring-2 ring-primary/50'
                  )}
                >
                  <span className="text-xs sm:text-sm font-extrabold leading-none">
                    {format(dayDate, 'd')}
                  </span>
                  <span
                    className={cn('w-2.5 h-2.5 rounded-full shadow-xs', info.color.dotClass)}
                  />
                  {(info.isPatronSaintDay || hasEvent) && (
                    <span
                      title={info.celebration}
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-gold-bright"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Detalhes do Dia Selecionado */}
        <section className="parish-card parish-frame-gold rounded-[26px] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-primary capitalize">
              {format(selectedDate, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </p>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border',
                selectedInfo.color.badgeClass
              )}
            >
              <span className={cn('w-2.5 h-2.5 rounded-full', selectedInfo.color.dotClass)} />
              {selectedInfo.color.label}
            </span>
          </div>

          <div>
            <h4 className="font-editorial text-xl font-bold text-stone-900">
              {selectedInfo.celebration}
            </h4>
            <p className="text-sm font-medium text-stone-600 mt-1 text-justify">
              {selectedInfo.season} — {selectedInfo.color.meaning}.
            </p>
          </div>

          {selectedInfo.isPatronSaintDay && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 flex items-center gap-2.5 text-red-900 text-xs font-bold">
              <Sparkles size={16} className="text-red-700 shrink-0" />
              <span>Dia Solene em honra à Padroeira Nossa Senhora do Bom Conselho.</span>
            </div>
          )}

          {selectedEvents.length > 0 && (
            <div className="pt-2 border-t border-gold/20 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-gold">
                Eventos da Paróquia neste dia
              </p>
              {selectedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl bg-primary-soft/50 border border-primary/15 p-3.5 space-y-1"
                >
                  <p className="font-bold text-sm text-stone-900">{ev.titulo}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-stone-600 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} className="text-primary" /> {ev.horario}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} className="text-primary" /> {ev.local}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Legenda das Cores Litúrgicas */}
        <section className="parish-card rounded-[26px] p-5 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary">
            Significado das Cores Litúrgicas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {COLOR_ORDER.map((key) => {
              const meta = LITURGICAL_COLORS[key];
              return (
                <div
                  key={key}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-surface/70 border border-stone-200/80"
                >
                  <span
                    className={cn('w-4 h-4 rounded-full mt-0.5 shrink-0', meta.dotClass)}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-stone-900">{meta.label}</p>
                    <p className="text-[11px] text-stone-600 leading-snug mt-0.5">
                      {meta.meaning}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
