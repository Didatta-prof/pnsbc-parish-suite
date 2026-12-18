import React, { useState, useEffect } from 'react';
import { Calendar, Loader2, ChevronLeft } from 'lucide-react';
import { Evento, loadEventos } from '../lib/parishData';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function Eventos({ onBack }: { onBack?: () => void }) {
  const [eventsData, setEventsData] = useState<Evento[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  useEffect(() => {
    async function fetchEvents() {
      const data = await loadEventos();
      setEventsData(data);
      setLoadingEvents(false);
    }
    fetchEvents();
  }, []);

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
          <h1 className="text-2xl font-black text-gray-900 text-center w-full">Eventos</h1>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {loadingEvents ? (
          <div className="flex flex-col items-center justify-center py-20 text-primary">
            <Loader2 className="animate-spin mb-4" size={32} />
            <p className="text-gray-500 font-medium">Carregando calendário...</p>
          </div>
        ) : eventsData.length > 0 ? (
          eventsData.map(evento => (
            <div key={evento.id} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex gap-4">
              <div className="w-14 h-14 bg-orange-50 rounded-2xl flex flex-col items-center justify-center text-orange-500 flex-shrink-0 border border-orange-100">
                <span className="text-[10px] font-bold uppercase">{format(new Date(evento.date), 'MMM', { locale: ptBR })}</span>
                <span className="text-lg font-black leading-none">{format(new Date(evento.date), 'dd')}</span>
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{evento.title}</h3>
                <p className="text-sm text-gray-500 font-medium">{evento.time} • {evento.location}</p>
                {evento.description && <p className="text-xs text-gray-400 mt-2">{evento.description}</p>}
              </div>
            </div>
          ))
        ) : (
          <p className="text-center text-gray-500 font-medium mt-10">Nenhum evento programado.</p>
        )}
      </div>
    </div>
  );
}
