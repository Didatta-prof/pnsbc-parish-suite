import React from 'react';
import {
  Home,
  User,
  RefreshCw,
  Wifi,
  Radio,
} from 'lucide-react';
import { Tab, StreamItem } from '@shared/types';
import { cn } from '../lib/utils';
import { ParishEmblem } from './ParishEmblem';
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
} from './ParishIcons';

interface TabletNavRailProps {
  currentTab: Tab;
  onSelect: (tab: Tab) => void;
  parishName: string;
  cityState: string;
  noticesCount: number;
  liveStream?: StreamItem;
  onWatchLive?: (stream: StreamItem) => void;
  isOnline: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
}

const navGroups: {
  label: string;
  items: {
    id: Tab;
    label: string;
    icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  }[];
}[] = [
  {
    label: 'Principal',
    items: [
      { id: 'inicio', label: 'Início', icon: Home },
      { id: 'sermoes', label: 'Lives & Agenda', icon: IconLiveStream },
      { id: 'missas', label: 'Missas', icon: IconParishChurch },
      { id: 'terco', label: 'Santo Terço', icon: IconRosary },
      { id: 'calendario', label: 'Calendário Litúrgico', icon: IconLiturgicalCalendar },
      { id: 'eventos', label: 'Eventos', icon: IconLiturgicalCalendar },
      { id: 'avisos', label: 'Avisos', icon: IconParishBell },
    ],
  },
  {
    label: 'Comunidade',
    items: [
      { id: 'galeria', label: 'Galeria', icon: IconParishGallery },
      { id: 'catequese', label: 'Cursos', icon: IconCatequeseBook },
      { id: 'intencoes', label: 'Intenções', icon: IconPrayerCandle },
      { id: 'pastorais', label: 'Pastorais', icon: IconCommunity },
      { id: 'doacoes', label: 'Doações', icon: IconOffering },
      { id: 'perfil', label: 'Paróquia', icon: User },
    ],
  },
];

export function TabletNavRail({
  currentTab,
  onSelect,
  cityState,
  noticesCount,
  liveStream,
  onWatchLive,
  isOnline,
  isRefreshing,
  onRefresh,
}: TabletNavRailProps) {
  return (
    <aside
      className="hidden md:flex md:w-56 lg:w-64 flex-col shrink-0 sticky top-0 h-screen text-white select-none border-r border-gold/35 shadow-[6px_0_28px_rgba(99,5,6,0.24)] z-30"
      style={{
        background:
          'radial-gradient(circle at 85% 8%, rgba(219, 53, 39, 0.34) 0%, transparent 42%), linear-gradient(175deg, #630506 0%, #981618 44%, #7D0B0E 78%, #4F0405 100%)',
      }}
    >
      {/* Parish Header */}
      <div
        className="px-4 pt-5 pb-4 border-b border-gold/25"
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 18px)' }}
      >
        <div className="flex items-center gap-3">
          <ParishEmblem className="w-11 h-11 shrink-0 drop-shadow-md" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold-bright truncate">
              {cityState}
            </p>
            <h1 className="text-[14px] font-bold leading-tight text-white truncate">
              N. Sra. do Bom Conselho
            </h1>
            <p className="text-[10px] text-white/75 truncate">Diocese de Patos</p>
          </div>
        </div>

        {/* Live Badge */}
        {liveStream && (
          <button
            type="button"
            onClick={() => (onWatchLive ? onWatchLive(liveStream) : onSelect('sermoes'))}
            className="mt-3.5 w-full rounded-2xl px-3 py-2 bg-black/25 hover:bg-black/35 border border-gold/45 flex items-center gap-2 text-left transition-all active:scale-[0.98] shadow-md"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-gold-bright">
                Ao Vivo Agora • Assistir
              </p>
              <p className="text-[11px] font-medium text-white truncate">{liveStream.title}</p>
            </div>
            <Radio size={14} className="text-gold-bright shrink-0" />
          </button>
        )}
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4 hide-scrollbar">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-gold-light/70">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-all text-left relative',
                      active
                        ? 'parish-btn-gold font-extrabold shadow-md'
                        : 'text-white/88 hover:bg-white/12 hover:text-white font-semibold'
                    )}
                  >
                    <Icon
                      size={18}
                      strokeWidth={active ? 2.15 : 1.75}
                      className={active ? 'text-[#4A120D]' : 'text-gold-light'}
                    />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.id === 'avisos' && noticesCount > 0 && (
                      <span
                        className={cn(
                          'text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-5 text-center',
                          active
                            ? 'bg-[#630506] text-white'
                            : 'bg-white/20 text-white'
                        )}
                      >
                        {noticesCount}
                      </span>
                    )}
                    {item.id === 'sermoes' && liveStream && (
                      <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sync Footer */}
      <div className="px-3.5 py-3 border-t border-gold/25 bg-black/20 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Wifi size={14} className={isOnline ? 'text-emerald-300 shrink-0' : 'text-gold-light/80 shrink-0'} />
          <span className="text-[11px] font-semibold text-white/85 truncate">
            {isOnline ? 'Sincronizado' : 'Atualizar'}
          </span>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Sincronizar dados da paróquia"
          className="w-8 h-8 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 flex items-center justify-center transition-all active:scale-95"
        >
          <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-gold-bright' : 'text-white'} />
        </button>
      </div>
    </aside>
  );
}
