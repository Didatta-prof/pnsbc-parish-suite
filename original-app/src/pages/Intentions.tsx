import React, { useState, useEffect } from 'react';
import { Heart, Loader2, Calendar, AlertCircle, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../context/AppContext';
import { Intencao, loadIntencoes } from '../lib/parishData';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function Intentions({ onBack }: { onBack: () => void }) {
  const { state } = useAppContext();
  const [intentions, setIntentions] = useState<Intencao[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchIntentions();
  }, []);

  const fetchIntentions = async () => {
    try {
      setLoading(true);
      const data = await loadIntencoes();
      setIntentions(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: '100%' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: '100%' }}
      className="fixed inset-0 bg-background z-50 flex flex-col"
    >
      <header className="px-6 pt-12 pb-4 flex justify-between items-center bg-white shadow-sm z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="flex items-center gap-1 pl-2 pr-4 py-2 -ml-2 rounded-full text-white bg-primary hover:bg-primary-dark active:scale-95 transition-transform shadow-md">
            <ChevronLeft size={20} />
            <span className="font-bold text-sm">Voltar</span>
          </button>
          <div className="flex flex-col">
            <h2 className="text-xl font-black text-gray-900">Intenções</h2>
            <p className="text-xs font-bold text-red-500 uppercase tracking-widest">Da Semana</p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-6 flex flex-col">
        <div className="flex-1 space-y-4">
          {loading ? (
             <div className="flex flex-col items-center justify-center py-10 text-red-500">
               <Loader2 className="animate-spin mb-4" size={32} />
               <p className="text-gray-500 font-medium">Carregando...</p>
             </div>
          ) : error ? (
            <div className="text-center py-10">
               <AlertCircle className="mx-auto mb-4 text-red-500" size={32} />
               <p className="text-gray-500 font-medium">{error}</p>
            </div>
          ) : intentions.length === 0 ? (
            <p className="text-center text-gray-500 py-10 font-medium">Nenhuma intenção cadastrada.</p>
          ) : intentions.map(intention => (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={intention.id} className="bg-white border border-red-100 rounded-3xl p-5 shadow-sm flex items-start gap-4">
               <div className="bg-red-50 text-red-500 p-3 rounded-2xl">
                 <Heart size={24} className="fill-red-500/20" />
               </div>
               <div className="flex-1 pt-1">
                 <h4 className="font-black text-gray-900 text-base leading-tight">{intention.texto}</h4>
                 <div className="flex items-center gap-3 mt-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
                   {intention.inicio && (
                     <div className="flex items-center gap-1">
                       <Calendar size={12} /> {format(intention.inicio, "dd/MM")}
                     </div>
                   )}
                   {intention.fim && (
                     <div className="flex items-center gap-1">
                       até {format(intention.fim, "dd/MM")}
                     </div>
                   )}
                 </div>
               </div>
            </motion.div>
          ))}
        </div>
      </main>
    </motion.div>
  );
}
