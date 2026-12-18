import React, { useState } from 'react';
import { Calendar, Clock, MapPin, Star, Share2, Check, ChevronRight, Navigation, ClipboardList } from 'lucide-react';
import { Share } from '@capacitor/share';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { EventoItem } from '@shared/types';
import { PageHeader } from '../components/PageHeader';
import { DetailSheet } from '../components/DetailSheet';
import { RegistrationModal, RegistrationTarget } from '../components/RegistrationModal';
import { useAppContext } from '../context/AppContext';
import { buildChurchDirectionsUrl, openChurchDirections } from '../lib/maps';
import { resolveMediaUrl } from '../lib/api';
import { cn } from '../lib/utils';

export function Eventos({ onBack }: { onBack?: () => void }) {
  const { parish } = useAppContext();
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedEvent, setSelectedEvent] = useState<EventoItem | null>(null);
  const [copiedEvent, setCopiedEvent] = useState(false);
  const [regTarget, setRegTarget] = useState<RegistrationTarget | null>(null);

  const isRegistrationEvent = (ev: EventoItem) =>
    /inscri[çc]|inscrev|matr[íi]cul|vagas/i.test(`${ev.titulo} ${ev.descricao}`);

  const categories = ['Todos', ...Array.from(new Set(parish.eventos.map((e) => e.categoria)))];
  const filtered = parish.eventos.filter((e) =>
    selectedCategory === 'Todos' ? true : e.categoria === selectedCategory
  );

  const parseSafeDate = (dateStr: string) => {
    const d = new Date(`${dateStr}T12:00:00`);
    return isNaN(d.getTime()) ? new Date() : d;
  };

  const handleShareEvent = async (evento: EventoItem) => {
    const text = `${evento.titulo}\n📅 ${format(parseSafeDate(evento.data), 'dd/MM/yyyy')} às ${evento.horario}\n📍 ${evento.local}\n\n${evento.descricao}`;
    try {
      await Share.share({
        title: evento.titulo,
        text,
        dialogTitle: 'Compartilhar Evento da Paróquia',
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (navigator.clipboard) {
        navigator.clipboard
          .writeText(text)
          .then(() => {
            setCopiedEvent(true);
            setTimeout(() => setCopiedEvent(false), 2200);
          })
          .catch(() => {});
      }
    }
  };

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader title="Eventos e Festas" subtitle="Agenda da Paróquia" onBack={onBack} />

      <div className="bg-surface/90 backdrop-blur-md border-b border-primary/15 px-4 md:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto hide-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all',
                selectedCategory === cat
                  ? 'parish-btn-primary'
                  : 'bg-stone-100 text-stone-600 hover:bg-primary-soft hover:text-primary border border-stone-200'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((evento) => {
            const d = parseSafeDate(evento.data);
            return (
              <button
                key={evento.id}
                type="button"
                onClick={() => setSelectedEvent(evento)}
                className="w-full text-left parish-card rounded-[24px] overflow-hidden flex flex-col hover:border-primary/35 active:scale-[0.985] transition-all group"
              >
                {evento.imagem && (
                  <div className="relative h-40 w-full bg-stone-200 overflow-hidden">
                    <img
                      src={resolveMediaUrl(evento.imagem)}
                      alt={evento.titulo}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 w-12 h-12 rounded-2xl parish-btn-primary flex flex-col items-center justify-center shadow-lg">
                      <span className="text-[9px] font-bold uppercase text-gold-bright">
                        {format(d, 'MMM', { locale: ptBR })}
                      </span>
                      <span className="text-base font-extrabold leading-none mt-0.5">
                        {format(d, 'dd')}
                      </span>
                    </div>
                    {evento.destaque && (
                      <span className="parish-btn-gold absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                        <Star size={11} className="fill-current" /> Destaque
                      </span>
                    )}
                  </div>
                )}

                <div className="p-4 flex-1 flex flex-col justify-between gap-2.5 w-full">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-primary-soft text-primary border border-primary/15">
                        {evento.categoria}
                      </span>
                      {!evento.imagem && (
                        <span className="text-xs font-bold text-primary">
                          {format(d, 'dd/MM')}
                        </span>
                      )}
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-[15px] mt-2 leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                      {evento.titulo}
                    </h3>
                    {evento.descricao && (
                      <p className="text-xs text-stone-600 mt-1.5 line-clamp-2 leading-relaxed">
                        {evento.descricao}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-gold/15 text-xs text-stone-600 font-medium flex items-center justify-between gap-2 w-full">
                    <span className="flex items-center gap-1.5 truncate">
                      <Clock size={12} strokeWidth={2} className="text-primary shrink-0" />
                      <span className="shrink-0">{evento.horario}</span>
                      <span className="text-stone-300">•</span>
                      <a
                        href={buildChurchDirectionsUrl(parish.settings, evento.local)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 truncate text-primary hover:underline underline-offset-2 font-semibold"
                      >
                        <MapPin size={12} strokeWidth={2} className="text-primary shrink-0" />
                        <span className="truncate">{evento.local}</span>
                      </a>
                    </span>
                    <span className="font-bold text-primary inline-flex items-center gap-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform">
                      Ler <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="parish-card rounded-[24px] text-center py-12 text-stone-500 text-sm font-medium">
            Nenhum evento cadastrado nesta categoria.
          </div>
        )}
      </main>

      <DetailSheet
        open={Boolean(selectedEvent)}
        onClose={() => {
          setSelectedEvent(null);
          setCopiedEvent(false);
        }}
        title={selectedEvent?.titulo || ''}
        media={
          selectedEvent?.imagem ? (
            <img
              src={resolveMediaUrl(selectedEvent.imagem)}
              alt={selectedEvent.titulo}
              className="w-full h-44 sm:h-52 object-cover"
            />
          ) : undefined
        }
        badge={
          selectedEvent && (
            <>
              <span className="bg-primary-soft text-primary border border-primary/15 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                {selectedEvent.categoria}
              </span>
              {selectedEvent.destaque && (
                <span className="parish-pill-upcoming px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                  <Star size={10} className="fill-current" /> Destaque
                </span>
              )}
            </>
          )
        }
        meta={
          selectedEvent && (
            <>
              <p className="flex items-center gap-2 capitalize">
                <Calendar size={14} strokeWidth={2} className="text-primary shrink-0" />
                <span>
                  {format(parseSafeDate(selectedEvent.data), "EEEE, dd 'de' MMMM 'de' yyyy", {
                    locale: ptBR,
                  })}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Clock size={14} strokeWidth={2} className="text-primary shrink-0" />
                <span>{selectedEvent.horario}</span>
              </p>
              <a
                href={buildChurchDirectionsUrl(parish.settings, selectedEvent.local)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-primary font-semibold hover:underline underline-offset-2"
              >
                <MapPin size={14} strokeWidth={2} className="shrink-0" />
                <span>{selectedEvent.local} — Traçar rota</span>
              </a>
            </>
          )
        }
        footer={
          selectedEvent && (
            <>
              {isRegistrationEvent(selectedEvent) && (
                <button
                  type="button"
                  onClick={() => {
                    const target: RegistrationTarget = {
                      origem: 'Evento',
                      referenciaId: selectedEvent.id,
                      referenciaTitulo: selectedEvent.titulo,
                      subtitle: `${selectedEvent.horario} • ${selectedEvent.local}`,
                    };
                    setSelectedEvent(null);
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
                onClick={() => openChurchDirections(parish.settings, selectedEvent.local)}
                className="px-3.5 py-3 rounded-2xl bg-primary-soft text-primary border border-primary/20 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-primary/10 transition-colors"
              >
                <Navigation size={14} strokeWidth={2} />
                Ver Local
              </button>
              <button
                type="button"
                onClick={() => handleShareEvent(selectedEvent)}
                className="parish-btn-gold px-3.5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5"
              >
                {copiedEvent ? <Check size={15} /> : <Share2 size={15} strokeWidth={2} />}
                {copiedEvent ? 'Copiado!' : 'Compartilhar'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="flex-1 py-3 rounded-2xl parish-btn-primary font-bold text-sm"
              >
                Fechar
              </button>
            </>
          )
        }
      >
        {selectedEvent?.descricao || 'Mais informações com a secretaria paroquial.'}
      </DetailSheet>

      <RegistrationModal target={regTarget} onClose={() => setRegTarget(null)} />
    </div>
  );
}
