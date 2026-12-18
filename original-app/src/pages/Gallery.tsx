import React, { useState } from 'react';
import { Image as ImageIcon, ChevronLeft, Folder, Grid } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface GalleryProps {
  onBack: () => void;
}

const mockFolders = [
  { id: '1', name: 'Eventos GPC', count: 42, cover: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?q=80&w=300&auto=format&fit=crop' },
  { id: '2', name: 'EJC 2026', count: 128, cover: 'https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?q=80&w=300&auto=format&fit=crop' },
  { id: '3', name: 'Festa da Padroeira', count: 350, cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=300&auto=format&fit=crop' },
  { id: '4', name: 'Catequese', count: 15, cover: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=300&auto=format&fit=crop' },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const item = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { opacity: 1, scale: 1, transition: { type: "spring" } }
};

export function Gallery({ onBack }: GalleryProps) {
  const [activeFolder, setActiveFolder] = useState<string | null>(null);

  return (
    <motion.div 
      initial={{ opacity: 0, x: '100%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: '100%' }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed inset-0 bg-background z-50 flex flex-col"
    >
            <header className="pt-12 pb-4 px-6 bg-white sticky top-0 z-10 shadow-sm flex-shrink-0">
        <div className="relative flex items-center justify-center h-10 w-full">
          {onBack && (
            <button onClick={onBack} className="absolute left-0 flex items-center gap-1 pl-2 pr-4 py-2 rounded-full text-white bg-primary hover:bg-primary-dark active:scale-95 transition-transform shadow-md z-10">
              <ChevronLeft size={20} />
              <span className="font-bold text-sm">Voltar</span>
            </button>
          )}
          <h1 className="text-2xl font-black text-gray-900 text-center w-full">{activeFolder ? mockFolders.find(f => f.id === activeFolder)?.name : 'Galeria'}</h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-6">
        <AnimatePresence mode="wait">
          {!activeFolder ? (
            <motion.div 
              key="grid"
              variants={container} initial="hidden" animate="show" exit={{ opacity: 0 }}
              className="grid grid-cols-2 gap-4"
            >
              {mockFolders.map(folder => (
                <motion.button 
                  variants={item}
                  key={folder.id}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveFolder(folder.id)}
                  className="bg-white rounded-3xl p-2.5 shadow-sm border border-gray-50 text-left"
                >
                  <div className="aspect-square rounded-2xl bg-gray-100 mb-3 overflow-hidden relative shadow-inner">
                    <img src={folder.cover} alt={folder.name} className="w-full h-full object-cover transition-transform duration-500 hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-2 bg-black/40 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                      <ImageIcon size={12} /> {folder.count}
                    </div>
                  </div>
                  <h3 className="font-black text-gray-900 text-sm px-1.5 line-clamp-1">{folder.name}</h3>
                  <p className="text-[10px] font-bold text-gray-400 px-1.5 mt-0.5 uppercase tracking-wider">Drive Sync</p>
                </motion.button>
              ))}
            </motion.div>
          ) : (
            <motion.div 
              key="folder"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col h-full text-gray-400"
            >
              <div className="w-full flex justify-end mb-8">
                 <select className="bg-white border border-gray-100 rounded-xl px-4 py-2 text-sm font-bold text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                    <option value="">Todos os Anos</option>
                    {Array.from({ length: new Date().getFullYear() - 2020 + 1 }, (_, i) => new Date().getFullYear() - i).map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                 </select>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center pb-20">
                 <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                   <Grid size={40} className="text-gray-300" />
                 </div>
                 <p className="text-xl font-black text-gray-900">Álbum vazio</p>
                 <p className="text-sm font-medium text-center mt-3 max-w-[250px] leading-relaxed">
                   Esta pasta está sincronizada com o Google Drive. As fotos aparecerão aqui em breve.
                 </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </motion.div>
  );
}
