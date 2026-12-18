import React, { useState, useEffect } from 'react';
import { Bell, Filter, Loader2, AlertCircle, ChevronLeft } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'framer-motion';
import { useAppContext } from '../context/AppContext';
import { Aviso, loadAvisos } from '../lib/parishData';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export function Notices({ onBack }: { onBack?: () => void }) {
  const { state } = useAppContext();
  const [notices, setNotices] = useState<Aviso[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState('Todos');

  const filters = ['Todos', 'GPC', 'EJC', 'Pastorais', 'Geral'];

  useEffect(() => {
    async function fetchNotices() {
      try {
        const data = await loadAvisos();
        setNotices(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchNotices();
  }, []);

  const filteredNotices = notices.filter(n => 
    activeFilter === 'Todos' ? true : n.categoria.includes(activeFilter)
  );

  return (
    <div className="pb-32 min-h-screen bg-background flex flex-col">
      <header className="pt-12 pb-4 px-6 bg-white sticky top-0 z-10 shadow-sm flex-shrink-0">
        <div className="relative flex items-center justify-center h-10 w-full">
          {onBack && (
            <button onClick={onBack} className="absolute left-0 flex items-center gap-1 pl-2 pr-4 py-2 rounded-full text-white bg-primary hover:bg-primary-dark active:scale-95 transition-transform shadow-md z-10">
              <ChevronLeft size={20} />
              <span className="font-bold text-sm">Voltar</span>
            </button>
          )}
          <h1 className="text-2xl font-black text-gray-900 text-center w-full">Mural de Avisos</h1>
          <button className="absolute right-0 text-primary p-2.5 bg-red-50 rounded-full active:scale-95 transition-transform z-10">
            <Filter size={20} />
          </button>
        </div>
      </header>

      {/* Filters */}
      <div className="bg-white border-b border-gray-100">
        <div className="flex gap-2 overflow-x-auto px-6 py-4 hide-scrollbar">
          {filters.map(f => (
            <button 
              key={f}
              onClick={() => setActiveFilter(f)}
              className={cn(
                "px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all",
                activeFilter === f ? "bg-primary text-white shadow-md scale-105" : "bg-gray-50 text-gray-500 hover:bg-gray-100"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-primary">
            <Loader2 className="animate-spin mb-4" size={32} />
            <p className="text-gray-500 font-medium">Buscando avisos...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <AlertCircle className="mb-4 text-red-500" size={48} />
            <p className="px-6 text-gray-500 font-medium">{error}</p>
          </div>
        ) : filteredNotices.length === 0 ? (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 mb-4">
              <Bell size={48} strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-black text-gray-900 mb-2">Tudo tranquilo</h2>
            <p className="text-sm text-gray-500 max-w-[250px]">Nenhum aviso novo para esta categoria no momento.</p>
          </motion.div>
        ) : (
          <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-4"
          >
            {filteredNotices.map(notice => (
              <motion.div variants={item} key={notice.id} className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-50">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-black text-gray-900 text-lg leading-tight pr-4">
                    {notice.destaque && <span className="mr-2 text-primary">★</span>}
                    {notice.titulo}
                  </h3>
                  <span className="bg-red-50 text-primary text-[10px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider whitespace-nowrap">
                    {notice.categoria}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-4 font-medium leading-relaxed">{notice.descricao}</p>
                <div className="flex items-center gap-2 text-xs text-gray-400 font-bold uppercase tracking-wider">
                  <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                  De {format(notice.inicio, "dd/MM/yyyy")} a {format(notice.fim, "dd/MM/yyyy")}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </main>
    </div>
  );
}
