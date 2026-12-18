import React from 'react';
import { BookOpen, ChevronLeft } from 'lucide-react';

export function Catequese({ onBack }: { onBack?: () => void }) {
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
          <h1 className="text-2xl font-black text-gray-900 text-center w-full">Catequese</h1>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center text-gray-400">
         <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
           <BookOpen size={40} className="text-gray-300" />
         </div>
         <p className="text-xl font-black text-gray-900">Em Breve</p>
         <p className="text-sm font-medium text-center mt-3 max-w-[250px] leading-relaxed">
           A área de catequese está sendo preparada.
         </p>
      </div>
    </div>
  );
}
