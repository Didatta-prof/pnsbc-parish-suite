import React, { useState, useEffect } from 'react';
import { Church, Loader2, ChevronLeft } from 'lucide-react';
import { Missa, loadMissas } from '../lib/parishData';

export function Missas({ onBack }: { onBack?: () => void }) {
  const [missasData, setMissasData] = useState<Missa[]>([]);
  const [loadingMissas, setLoadingMissas] = useState(true);

  useEffect(() => {
    async function fetchMissas() {
      const data = await loadMissas();
      setMissasData(data);
      setLoadingMissas(false);
    }
    fetchMissas();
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
          <h1 className="text-2xl font-black text-gray-900 text-center w-full">Missas</h1>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {loadingMissas ? (
          <div className="flex flex-col items-center justify-center py-20 text-primary">
            <Loader2 className="animate-spin mb-4" size={32} />
            <p className="text-gray-500 font-medium">Carregando horários...</p>
          </div>
        ) : missasData.length > 0 ? (
          missasData.map(missa => (
            <div key={missa.id} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center text-red-500 flex-shrink-0">
                <Church size={24} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{missa.title}</h3>
                <p className="text-sm text-gray-500 font-medium">{missa.time}</p>
                <p className="text-xs text-gray-400">{missa.location}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="text-center text-gray-500 font-medium mt-10">Nenhum horário de missa cadastrado.</p>
        )}
      </div>
    </div>
  );
}
