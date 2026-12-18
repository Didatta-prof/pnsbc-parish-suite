import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Radio,
  Play,
  CheckCircle2,
  RefreshCw,
  Maximize2,
  CalendarClock,
  Calendar,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PageHeader } from '../components/PageHeader';
import { VideoPlayer } from '../components/VideoPlayer';
import { useAppContext } from '../context/AppContext';
import { getStreamStatus } from '../lib/api';
import { cn } from '../lib/utils';

export function Sermons({ onBack }: { onBack?: () => void }) {
  const { youtubeVideos, isRefreshing, refreshData, openFullscreenStream } = useAppContext();
  const [search, setSearch] = useState('');
  const [selectedPastId, setSelectedPastId] = useState<string>('');
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);

  // Separação estrita entre Ao Vivo, Agendadas (Futuras) e Anteriores (Gravadas)
  const liveStreams = youtubeVideos.filter((v) => getStreamStatus(v) === 'live');
  const upcomingStreams = youtubeVideos.filter((v) => getStreamStatus(v) === 'upcoming');
  const pastStreams = youtubeVideos.filter((v) => getStreamStatus(v) === 'past');

  const activePastVideo =
    pastStreams.find((v) => v.id === selectedPastId) || pastStreams[0];

  useEffect(() => {
    if (!selectedPastId && pastStreams.length > 0) {
      setSelectedPastId(pastStreams[0].id);
    }
  }, [pastStreams, selectedPastId]);

  const filteredPast = pastStreams.filter((v) =>
    v.title.toLowerCase().includes(search.toLowerCase())
  );

  const safeDate = (iso?: string) => {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      return isNaN(d.getTime()) ? iso : format(d, "dd 'de' MMM, yyyy", { locale: ptBR });
    } catch {
      return '';
    }
  };

  const formatScheduledDate = (ymd?: string) => {
    if (!ymd) return 'Data programada';
    try {
      const d = new Date(`${ymd}T12:00:00`);
      return isNaN(d.getTime()) ? ymd : format(d, "dd/MM/yyyy • EEEE", { locale: ptBR });
    } catch {
      return ymd;
    }
  };

  const handleSelectPastVideo = (id: string) => {
    setSelectedPastId(id);
    setShouldAutoPlay(true);
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader
        title="Lives e Celebrações"
        subtitle={
          liveStreams.length > 0
            ? 'Transmissão ao vivo acontecendo agora'
            : 'PASCOM • Canal Oficial da Paróquia N. Sra. do Bom Conselho'
        }
        onBack={onBack}
        rightSlot={
          <button
            onClick={refreshData}
            aria-label="Atualizar transmissões"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center border border-white/25 active:scale-95 transition-all"
          >
            <RefreshCw size={16} strokeWidth={2} className={isRefreshing ? 'animate-spin' : ''} />
          </button>
        }
      />

      <main className="max-w-7xl mx-auto w-full p-4 md:px-6 lg:px-8 space-y-6 flex-1">
        {/* 1. AO VIVO AGORA — Abre imediatamente em tela cheia horizontal */}
        {liveStreams.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary animate-ping" />
                Ao Vivo Agora
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {liveStreams.map((stream) => (
                <div
                  key={stream.id}
                  className="parish-card-crimson rounded-[26px] overflow-hidden text-white flex flex-col"
                >
                  <div className="aspect-video bg-black relative">
                    <VideoPlayer
                      videoId={stream.videoId}
                      title={stream.title}
                      thumbnail={stream.thumbnail}
                      isLive={true}
                      onRequestFullscreen={() => openFullscreenStream(stream)}
                    />
                  </div>
                  <div className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="parish-pill-live inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        Ao Vivo
                      </span>
                      <h3 className="font-extrabold text-base leading-snug">{stream.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => openFullscreenStream(stream)}
                      className="parish-btn-gold px-4 py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shrink-0"
                    >
                      <Maximize2 size={15} />
                      Assistir Ao Vivo em Tela Cheia
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 2. AGENDA DE PRÓXIMAS MISSAS (Transmissões Agendadas — nunca marcadas como gravadas) */}
        {upcomingStreams.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary flex items-center gap-2">
                <CalendarClock size={16} />
                Agenda de Próximas Missas (Transmissões Agendadas)
              </h2>
              <span className="text-xs font-bold text-primary">
                {upcomingStreams.length} {upcomingStreams.length === 1 ? 'agendada' : 'agendadas'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingStreams.map((stream) => (
                <div
                  key={stream.id}
                  className="parish-card rounded-[22px] overflow-hidden flex flex-col justify-between"
                >
                  <div className="relative aspect-video bg-stone-900">
                    <img
                      src={stream.thumbnail}
                      alt={stream.title}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <span className="parish-btn-gold absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                      Agendada
                    </span>
                    {stream.scheduledDate && (
                      <div className="absolute bottom-2.5 left-3 right-3 text-white text-xs font-bold flex items-center gap-1.5">
                        <Calendar size={13} className="text-gold-bright shrink-0" />
                        <span className="capitalize truncate">
                          {formatScheduledDate(stream.scheduledDate)}
                          {stream.scheduledTime ? ` • ${stream.scheduledTime}` : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-stone-900 text-sm leading-snug">
                        {stream.title}
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">
                        {stream.description ||
                          'Transmissão programada no canal oficial da Paróquia no YouTube.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openFullscreenStream(stream)}
                      className="w-full py-2.5 px-3 rounded-xl bg-primary-soft hover:bg-primary/15 text-primary border border-primary/20 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Radio size={14} />
                      Abrir Transmissão Programada
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. TRANSMISSÕES ANTERIORES (Somente vídeos já encerrados) */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-stone-600">
              Transmissões Anteriores ({filteredPast.length})
            </h2>

            <div className="relative w-full sm:w-80">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/65"
                size={16}
                strokeWidth={2}
              />
              <input
                type="text"
                placeholder="Buscar missas, novenas ou homilias..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-white border border-primary/15 rounded-2xl py-2.5 pl-10 pr-4 text-xs md:text-sm font-medium text-stone-900 placeholder-stone-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>

          {activePastVideo && (
            <div ref={playerRef} className="parish-card rounded-[24px] overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-7 aspect-video bg-stone-950">
                  <VideoPlayer
                    videoId={activePastVideo.videoId}
                    title={activePastVideo.title}
                    thumbnail={activePastVideo.thumbnail}
                    isLive={false}
                    autoPlay={shouldAutoPlay}
                    onRequestFullscreen={() => openFullscreenStream(activePastVideo)}
                  />
                </div>
                <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary bg-primary-soft px-2.5 py-1 rounded-full">
                        Celebração Gravada
                      </span>
                      <span className="text-xs text-stone-500 font-medium">
                        {safeDate(activePastVideo.pubDate)}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-base md:text-lg leading-snug">
                      {activePastVideo.title}
                    </h3>
                    <p className="text-xs md:text-sm text-stone-600 mt-2 leading-relaxed">
                      Selecione qualquer celebração abaixo para assistir no app ou abra em tela cheia horizontal.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openFullscreenStream(activePastVideo)}
                    className="parish-btn-primary py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Maximize2 size={15} />
                    Expandir em Tela Cheia Horizontal
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredPast.map((video) => {
              const isSelected = activePastVideo?.id === video.id;
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => handleSelectPastVideo(video.id)}
                  className={cn(
                    'w-full text-left parish-card rounded-[20px] p-3 flex items-center gap-3.5 transition-all active:scale-[0.985]',
                    isSelected
                      ? 'ring-2 ring-primary/50 bg-primary-soft/40'
                      : 'hover:border-primary/30'
                  )}
                >
                  <div className="relative w-32 aspect-video rounded-[14px] overflow-hidden bg-stone-900 flex-shrink-0">
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                      <div className="w-8 h-8 rounded-full bg-white/95 text-primary flex items-center justify-center shadow">
                        <Play size={13} fill="currentColor" className="ml-0.5" />
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 py-0.5">
                    <div className="flex items-center gap-1.5 mb-1">
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-primary">
                          <CheckCircle2 size={12} strokeWidth={2} /> No player
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-400">
                          Transmissão anterior
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-stone-900 text-[13px] leading-snug line-clamp-2">
                      {video.title}
                    </h4>
                    <p className="text-[11px] font-medium text-stone-500 mt-1">
                      {safeDate(video.pubDate)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {filteredPast.length === 0 && (
            <div className="parish-card rounded-[20px] p-8 text-center text-stone-500 text-sm">
              Nenhuma transmissão anterior encontrada para "{search}".
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
