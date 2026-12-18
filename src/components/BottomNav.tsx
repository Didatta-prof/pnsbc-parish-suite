import React from 'react';
import { Home, Bell, User } from 'lucide-react';
import { Tab } from '@shared/types';
import { cn } from '../lib/utils';
import { IconParishChurch, IconRosary } from './ParishIcons';

interface BottomNavProps {
  currentTab: Tab;
  onSelect: (tab: Tab) => void;
  noticesCount?: number;
}

const navItems: {
  id: Tab;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}[] = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'missas', label: 'Missas', icon: IconParishChurch },
  { id: 'terco', label: 'Rosário', icon: IconRosary },
  { id: 'avisos', label: 'Avisos', icon: Bell },
  { id: 'perfil', label: 'Paróquia', icon: User },
];

export function BottomNav({ currentTab, onSelect, noticesCount = 0 }: BottomNavProps) {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 10px)' }}
    >
      <div className="pointer-events-auto mx-4 w-full max-w-md glass border border-gold/40 shadow-[0_14px_38px_rgba(99,5,6,0.20),inset_0_1px_0_rgba(255,250,236,0.9)] rounded-[26px] px-2 py-1.5 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={cn(
                'relative flex flex-col items-center justify-center py-1.5 px-3.5 rounded-2xl transition-all duration-200 active:scale-92',
                active ? 'text-primary' : 'text-text-muted hover:text-text-main'
              )}
            >
              {active && (
                <span className="absolute inset-0 bg-gradient-to-b from-gold-bright/35 to-primary/[0.09] border border-gold/40 rounded-2xl -z-10" />
              )}
              <div className="relative">
                <Icon size={21} strokeWidth={active ? 2.2 : 1.7} />
                {item.id === 'avisos' && noticesCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-primary ring-2 ring-white" />
                )}
              </div>
              <span
                className={cn(
                  'text-[10px] mt-1 tracking-tight',
                  active ? 'font-bold text-primary' : 'font-medium text-text-muted'
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
