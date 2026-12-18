import React from 'react';
import { Tab } from '../types';
import { Home, Youtube, Circle, Bell, User } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'framer-motion';

interface BottomNavProps {
  currentTab: Tab;
  setCurrentTab: (tab: Tab) => void;
}

export function BottomNav({ currentTab, setCurrentTab }: BottomNavProps) {
  const tabs = [
    { id: 'inicio', icon: Home, label: 'Início' },
    { id: 'sermoes', icon: Youtube, label: 'Lives' },
    { id: 'perfil', icon: User, label: 'Perfil' },
  ] as const;

  return (
    <div className="fixed bottom-6 left-4 right-4 z-50 max-w-3xl mx-auto">
      <nav className="glass rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/40">
        <div className="flex justify-around items-center h-16 px-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setCurrentTab(tab.id as Tab)}
                className="relative flex flex-col items-center justify-center w-full h-full space-y-1 group"
              >
                {isActive && (
                  <motion.div
                    layoutId="active-nav"
                    className="absolute inset-0 bg-primary/10 rounded-2xl m-1"
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  />
                )}
                <motion.div 
                  whileTap={{ scale: 0.9 }}
                  className={cn(
                    "relative z-10 p-1.5 rounded-full transition-colors",
                    isActive ? "text-primary" : "text-gray-400 group-hover:text-gray-600"
                  )}
                >
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                </motion.div>
                <span className={cn(
                  "relative z-10 text-[9px] font-bold transition-colors uppercase tracking-wider",
                  isActive ? "text-primary" : "text-gray-400"
                )}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
