import React from 'react';
import {
  ChevronRight,
  Quote,
  Clock,
  MapPin,
  User,
  Radio,
  Mail,
  Phone,
  MessageCircle,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Tab } from '@shared/types';
import { useAppContext } from '../context/AppContext';
import { getStreamStatus, resolveMediaUrl } from '../lib/api';
import { getNextMissa, getNextUpcomingEvent } from '../lib/schedule';
import { getLiturgicalDayInfo } from '../lib/liturgicalCalendar';
import { buildChurchDirectionsUrl } from '../lib/maps';
import { ParishEmblem } from '../components/ParishEmblem';
import { VideoPlayer } from '../components/VideoPlayer';
import { DailyWordScreen } from '../components/DailyWordScreen';
import {
  IconLiveStream,
  IconParishChurch,
  IconRosary,
  IconLiturgicalCalendar,
  IconOffering,
  IconParishBell,
  IconParishGallery,
  IconCatequeseBook,
  IconPrayerCandle,
  IconCommunity,
} from '../components/ParishIcons';

interface HomeProps {
  onNavigate: (tab: Tab) => void;
}

interface GalleryCardItem {
  id: Tab;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  highlight?: boolean;
}

const communityCards: GalleryCardItem[] = [
  {
    id: 'intencoes',
    title: 'Intenções',
    subtitle: 'Pedidos de oração',
    icon: IconPrayerCandle,
  },
  {
    id: 'galeria',
    title: 'Galeria',
    subtitle: 'Fotos da paróquia',
    icon: IconParishGallery,
  },
  {
    id: 'catequese',
    title: 'Cursos',
    subtitle: 'Catequese, noivado e coroinhas',
    icon: IconCatequeseBook,
  },
  {
    id: 'pastorais',
    title: 'Pastorais',
    subtitle: 'Grupos e serviços',
    icon: IconCommunity,
  },
];

export function Home({ onNavigate }: HomeProps) {
  const {
    parish,
    youtubeVideos,
    profile,
    openFullscreenStream,
  } = useAppContext();

  const [dailyWordOpen, setDailyWordOpen] = React.useState(false);

  const nextMissa = getNextMissa(parish.missas);
  const nextEvento = getNextUpcomingEvent(parish.eventos);
  const featuredNotice = parish.avisos.find((a) => a.destaque) || parish.avisos[0];
  const todayLiturgy = getLiturgicalDayInfo(new Date(), parish.eventos);

  const liveVideo = youtubeVideos.find((v) => getStreamStatus(v) === 'live');
  const nextUpcomingStream = youtubeVideos.find((v) => getStreamStatus(v) === 'upcoming');

  const heroImageSrc = resolveMediaUrl(
    parish.settings.heroImageUrl || '/parish-photos/matriz-fachada-noite.jpg'
  );

  const safeFormatEventDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(`${dateStr}T12:00:00`);
      if (isNaN(d.getTime())) return dateStr;
      return format(d, "dd 'de' MMM", { locale: ptBR });
    } catch {
      return dateStr;
    }
  };

  const formatShortYmd = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(`${dateStr}T12:00:00`);
      if (isNaN(d.getTime())) return dateStr;
      return format(d, 'dd/MM');
    } catch {
      return dateStr;
    }
  };

  const formatPhoneDisplay = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
    if (local.length === 11) {
      return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
    }
    if (local.length === 10) {
      return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
    }
    return raw;
  };

  const primaryCards: GalleryCardItem[] = [
    {
      id: 'missas',
      title: 'Horários das Missas',
      subtitle: nextMissa
        ? `${nextMissa.diaSemana} às ${nextMissa.horario}`
        : 'Dias e horários',
      icon: IconParishChurch,
    },
    {
      id: 'sermoes',
      title: 'Missas na TV',
      subtitle: liveVideo
        ? 'Ao vivo agora'
        : nextUpcomingStream?.scheduledDate
          ? `Próxima: ${formatShortYmd(nextUpcomingStream.scheduledDate)}${nextUpcomingStream.scheduledTime ? ` às ${nextUpcomingStream.scheduledTime}` : ''}`
          : 'Lives e gravadas',
      icon: IconLiveStream,
      highlight: Boolean(liveVideo || nextUpcomingStream),
    },
    {
      id: 'terco',
      title: 'Santo Terço',
      subtitle: 'Rezar passo a passo',
      icon: IconRosary,
    },
    {
      id: 'calendario',
      title: 'Calendário Litúrgico',
      subtitle: `Hoje: ${todayLiturgy.color.label} • ${todayLiturgy.season}`,
      icon: IconLiturgicalCalendar,
    },
    {
      id: 'avisos',
      title: 'Avisos',
      subtitle: featuredNotice ? featuredNotice.titulo : 'Recados da paróquia',
      icon: IconParishBell,
    },
    {
      id: 'eventos',
      title: 'Eventos',
      subtitle: nextEvento
        ? `${nextEvento.titulo} • ${safeFormatEventDate(nextEvento.data)}`
        : 'Festas e encontros',
      icon: IconLiturgicalCalendar,
    },
    {
      id: 'doacoes',
      title: 'Dízimo e Ofertas',
      subtitle: 'PIX e contribuições',
      icon: IconOffering,
    },
  ];

  return (
    <div className="pb-28 md:pb-10 bg-transparent min-h-screen">
      {/* Hero Sacro com camada de seda carmesim drapeada e moldura dourada */}
      <header
        className="md:hidden relative rounded-b-[34px] overflow-hidden shadow-[0_14px_34px_rgba(99,5,6,0.30)] border-b-2 border-gold-bright/45 bg-primary-dark text-white min-h-[268px] flex flex-col justify-between"
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 16px)' }}
      >
        <img
          src={heroImageSrc}
          alt="Igreja Matriz Nossa Senhora do Bom Conselho"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 92% 8%, rgba(219,53,39,0.42) 0%, transparent 45%), linear-gradient(180deg, rgba(99,5,6,0.88) 0%, rgba(152,22,24,0.34) 46%, rgba(99,5,6,0.94) 100%)',
          }}
        />

        <div className="relative z-10 px-5 pt-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ParishEmblem className="w-11 h-11 shadow-md flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold-bright leading-snug">
                {parish.settings.diocese}
              </p>
              <p className="text-xs font-semibold text-white/90 leading-snug">
                {parish.settings.cityState}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('perfil')}
              aria-label="Perfil e informações da paróquia"
              className="w-10 h-10 rounded-full bg-black/25 hover:bg-black/40 active:scale-92 flex items-center justify-center backdrop-blur-md border border-white/25 transition-all"
            >
              <User size={18} strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="relative z-10 px-5 pb-12 pt-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-bright/95">
            Paróquia
          </p>
          <a
            href={buildChurchDirectionsUrl(parish.settings)}
            target="_blank"
            rel="noreferrer"
            className="inline-block group"
          >
            <h1 className="font-editorial text-[26px] leading-[1.12] font-bold text-white drop-shadow-sm mt-0.5 group-hover:text-gold-bright transition-colors">
              Nossa Senhora do Bom Conselho
            </h1>
            <span className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-gold-bright/95 underline-offset-2 group-hover:underline">
              <MapPin size={13} strokeWidth={2.2} />
              Ver local no Google Maps
            </span>
          </a>
          <p className="mt-2 text-base font-medium text-white/95 drop-shadow-sm">
            Paz e bem, <span className="text-gold-bright font-extrabold">{profile.name}</span>
          </p>
        </div>
      </header>

      {/* Conteúdo Principal em Galeria de Cards */}
      <main className="max-w-5xl mx-auto px-4 md:px-6 lg:px-8 -mt-7 md:mt-0 pt-0 md:pt-6 relative z-20 space-y-6">
        {/* Banner Editorial no Tablet/Desktop */}
        <section className="hidden md:flex relative rounded-[28px] overflow-hidden shadow-[0_14px_34px_rgba(99,5,6,0.24)] border-2 border-gold/45 p-7 text-white bg-primary-dark items-center justify-between gap-6 min-h-[190px]">
          <img
            src={heroImageSrc}
            alt="Igreja Matriz Nossa Senhora do Bom Conselho"
            className="absolute inset-0 w-full h-full object-cover opacity-70"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 92% 10%, rgba(219,53,39,0.40) 0%, transparent 45%), linear-gradient(115deg, rgba(99,5,6,0.92) 0%, rgba(152,22,24,0.62) 55%, rgba(99,5,6,0.90) 100%)',
            }}
          />
          <div className="relative z-10">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold-bright">
              {parish.settings.diocese} • {parish.settings.cityState}
            </p>
            <a
              href={buildChurchDirectionsUrl(parish.settings)}
              target="_blank"
              rel="noreferrer"
              className="inline-block group"
            >
              <h2 className="font-editorial text-3xl font-bold tracking-tight mt-1 leading-tight group-hover:text-gold-bright transition-colors">
                {parish.settings.parishName}
              </h2>
              <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-gold-bright/95 underline-offset-2 group-hover:underline">
                <MapPin size={13} strokeWidth={2.2} />
                Ver local no Google Maps
              </span>
            </a>
            <p className="text-base text-white/95 mt-2">
              Paz e bem, <span className="text-gold-bright font-bold">{profile.name}</span>. Escolha um cartão abaixo.
            </p>
          </div>
          <ParishEmblem className="relative z-10 w-16 h-16 shrink-0 drop-shadow-lg" />
        </section>

        {/* Cartão em Destaque: Transmissão Ao Vivo Agora (com Player) */}
        {liveVideo && (
          <section className="parish-card-crimson rounded-[26px] p-4 sm:p-5 text-white shadow-xl space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-extrabold uppercase tracking-wider text-gold-bright">
                <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                Missa Ao Vivo Agora
              </div>
              <button
                type="button"
                onClick={() => openFullscreenStream(liveVideo)}
                className="parish-btn-gold px-3.5 py-1.5 rounded-full text-xs font-extrabold shrink-0"
              >
                Tela Cheia
              </button>
            </div>
            <div className="aspect-video rounded-[18px] overflow-hidden border border-white/20 shadow-md">
              <VideoPlayer
                videoId={liveVideo.videoId}
                title={liveVideo.title}
                thumbnail={liveVideo.thumbnail}
                isLive={true}
                onRequestFullscreen={() => openFullscreenStream(liveVideo)}
              />
            </div>
            <h3 className="text-base sm:text-lg font-bold leading-snug line-clamp-2 px-0.5">
              {liveVideo.title}
            </h3>
          </section>
        )}

        {/* Cartão Destaque: Próxima Missa */}
        {nextMissa && (
          <motion.div
            role="button"
            tabIndex={0}
            whileTap={{ scale: 0.985 }}
            onClick={() => onNavigate('missas')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onNavigate('missas');
              }
            }}
            className="w-full text-left parish-card parish-frame-gold rounded-[26px] p-4 sm:p-5 flex items-center gap-4 border-l-4 border-l-primary hover:border-primary/50 transition-all group cursor-pointer"
          >
            <div className="w-14 h-14 rounded-[18px] parish-icon-medallion text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <IconParishChurch size={28} strokeWidth={1.8} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-primary">
                  Próxima Celebração
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-stone-900 mt-0.5 leading-tight">
                {nextMissa.diaSemana} • {nextMissa.horario}
              </h3>
              <a
                href={buildChurchDirectionsUrl(parish.settings, nextMissa.local)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-xs sm:text-sm font-semibold text-primary hover:underline underline-offset-2 mt-1 inline-flex items-center gap-1.5 max-w-full"
              >
                <MapPin size={14} className="text-gold shrink-0" />
                <span className="truncate">{nextMissa.local}</span>
              </a>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <ChevronRight size={22} />
            </div>
          </motion.div>
        )}

        {/* Galeria Principal de Cards Importantes (disposição horizontal) */}
        <section aria-label="Galeria principal">
          <div className="px-1 mb-3">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary">
              Acesso Rápido
            </h2>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 sm:gap-4 pb-1 -mx-4 px-4 md:mx-0 md:px-0 hide-scrollbar">
            {primaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <motion.button
                  key={card.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigate(card.id)}
                  className={`shrink-0 w-[164px] sm:w-[192px] snap-start min-h-[138px] text-left rounded-[24px] p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all group ${
                    card.highlight
                      ? 'parish-card parish-frame-gold bg-gradient-to-br from-primary-soft/80 to-surface'
                      : 'parish-card hover:border-gold/55'
                  }`}
                >
                  <div className="w-13 h-13 rounded-[18px] parish-icon-medallion text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Icon size={26} strokeWidth={1.8} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-[16px] sm:text-[17px] font-extrabold text-stone-900 leading-tight group-hover:text-primary transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] font-medium text-stone-600 mt-1 line-clamp-2 leading-snug">
                      {card.subtitle}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Próxima Transmissão Agendada (quando não há live ao vivo) */}
        {!liveVideo && nextUpcomingStream && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => onNavigate('sermoes')}
            className="w-full text-left parish-card parish-frame-gold rounded-[24px] p-4 sm:p-5 flex items-center gap-4 hover:border-primary/45 transition-all"
          >
            <div className="w-12 h-12 rounded-[16px] parish-pill-upcoming flex items-center justify-center shrink-0">
              <Radio size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-gold">
                Próxima Missa na TV
              </p>
              <h3 className="text-sm sm:text-base font-bold text-stone-900 truncate mt-0.5">
                {nextUpcomingStream.title}
              </h3>
              {(nextUpcomingStream.scheduledDate || nextUpcomingStream.scheduledTime) && (
                <p className="text-xs font-semibold text-stone-600 mt-1 flex items-center gap-1.5">
                  <Clock size={13} className="text-primary" />
                  {formatShortYmd(nextUpcomingStream.scheduledDate)}
                  {nextUpcomingStream.scheduledTime ? ` às ${nextUpcomingStream.scheduledTime}` : ''}
                </p>
              )}
            </div>
            <ChevronRight size={20} className="text-primary/60 shrink-0" />
          </motion.button>
        )}

        {/* Palavra do Dia — Cartão Editorial Sacro */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.985 }}
          onClick={() => setDailyWordOpen(true)}
          className="w-full text-left parish-card-crimson rounded-[26px] p-6 text-white relative overflow-hidden group"
        >
          <Quote size={76} strokeWidth={1.2} className="absolute -right-2 -bottom-2 text-white/10 pointer-events-none" />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-gold-bright mb-2">
            Palavra do Dia • {parish.dailyWord.referencia}
          </p>
          <p className="font-editorial text-2xl sm:text-[26px] font-semibold leading-snug italic line-clamp-2">
            “{parish.dailyWord.texto}”
          </p>
          <div className="mt-3.5 border-t border-white/15 pt-3 flex items-center justify-between gap-2 text-xs font-bold text-gold-bright group-hover:text-white transition-colors">
            <span>Toque para ler completo</span>
            <ChevronRight size={16} className="shrink-0" />
          </div>
        </motion.button>

        {/* Comunidade & Serviços — Galeria Secundária Compacta */}
        <section aria-label="Comunidade e serviços">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary mb-3 px-1">
            Comunidade & Serviços
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {communityCards.map((item) => {
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigate(item.id)}
                  className="parish-card rounded-[20px] p-3.5 sm:p-4 flex flex-col items-start gap-2.5 text-left hover:border-primary/35 transition-all"
                >
                  <div className="w-11 h-11 rounded-[14px] parish-icon-medallion text-primary flex items-center justify-center shrink-0">
                    <Icon size={22} strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0 w-full">
                    <h4 className="text-sm sm:text-[15px] font-bold text-stone-900 truncate">
                      {item.title}
                    </h4>
                    <p className="text-[11px] sm:text-xs font-medium text-stone-600 mt-0.5 line-clamp-1">
                      {item.subtitle}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Informações da Paróquia */}
        <section aria-label="Informações da paróquia">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary mb-3 px-1">
            Informações
          </h2>
          <div className="parish-card rounded-[24px] divide-y divide-gold/20 overflow-hidden">
            {parish.settings.email && (
              <a
                href={`mailto:${parish.settings.email}`}
                className="p-4 flex items-center gap-3.5 hover:bg-primary-soft/45 active:bg-primary-soft/70 transition-colors group"
              >
                <div className="w-11 h-11 rounded-[14px] parish-icon-medallion flex items-center justify-center shrink-0">
                  <Mail size={20} strokeWidth={1.8} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-text-muted">
                    E-mail
                  </p>
                  <p className="text-sm sm:text-[15px] font-bold text-stone-900 truncate group-hover:text-primary transition-colors">
                    {parish.settings.email}
                  </p>
                </div>
                <ChevronRight size={18} className="text-primary/50 shrink-0" />
              </a>
            )}

            {parish.settings.phone && (
              <a
                href={`tel:${parish.settings.phone.replace(/\D/g, '')}`}
                className="p-4 flex items-center gap-3.5 hover:bg-primary-soft/45 active:bg-primary-soft/70 transition-colors group"
              >
                <div className="w-11 h-11 rounded-[14px] parish-icon-medallion flex items-center justify-center shrink-0">
                  <Phone size={20} strokeWidth={1.8} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-text-muted">
                    Telefone
                  </p>
                  <p className="text-sm sm:text-[15px] font-bold text-stone-900 truncate group-hover:text-primary transition-colors">
                    {parish.settings.phone}
                  </p>
                </div>
                <ChevronRight size={18} className="text-primary/50 shrink-0" />
              </a>
            )}

            {parish.settings.whatsapp && (
              <a
                href={`https://wa.me/${parish.settings.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="p-4 flex items-center gap-3.5 hover:bg-primary-soft/45 active:bg-primary-soft/70 transition-colors group"
              >
                <div className="w-11 h-11 rounded-[14px] parish-icon-medallion flex items-center justify-center shrink-0">
                  <MessageCircle size={20} strokeWidth={1.8} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-text-muted">
                    WhatsApp
                  </p>
                  <p className="text-sm sm:text-[15px] font-bold text-stone-900 truncate group-hover:text-primary transition-colors">
                    {formatPhoneDisplay(parish.settings.whatsapp)}
                  </p>
                </div>
                <ChevronRight size={18} className="text-primary/50 shrink-0" />
              </a>
            )}
          </div>
        </section>
      </main>

      <DailyWordScreen
        open={dailyWordOpen}
        onClose={() => setDailyWordOpen(false)}
        dailyWord={parish.dailyWord}
        parishName={parish.settings.parishName}
      />
    </div>
  );
}
