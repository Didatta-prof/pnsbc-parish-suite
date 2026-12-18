import React, { useState } from 'react';
import { Settings, RefreshCw, User, ChevronLeft } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';

type Mystery = 'Gozosos' | 'Dolorosos' | 'Gloriosos' | 'Luminosos';

const mysteriesList: Record<Mystery, { title: string, text: string }[]> = {
  Gozosos: [
    { title: "1º Mistério", text: "A Anunciação do Anjo a Maria." },
    { title: "2º Mistério", text: "A Visitação de Maria a sua prima Isabel." },
    { title: "3º Mistério", text: "O Nascimento de Jesus em Belém." },
    { title: "4º Mistério", text: "A Apresentação do Menino Jesus no Templo." },
    { title: "5º Mistério", text: "A Perda e o Encontro de Jesus no Templo." },
  ],
  Dolorosos: [
    { title: "1º Mistério", text: "A Agonia de Jesus no Horto das Oliveiras." },
    { title: "2º Mistério", text: "A Flagelação de Jesus atado à coluna." },
    { title: "3º Mistério", text: "A Coroação de Espinhos." },
    { title: "4º Mistério", text: "Jesus carregando a Cruz para o Calvário." },
    { title: "5º Mistério", text: "A Crucifixão e Morte de Jesus." },
  ],
  Gloriosos: [
    { title: "1º Mistério", text: "A Ressurreição de Jesus." },
    { title: "2º Mistério", text: "A Ascensão de Jesus ao Céu." },
    { title: "3º Mistério", text: "A Vinda do Espírito Santo sobre Maria e os Apóstolos." },
    { title: "4º Mistério", text: "A Assunção de Maria ao Céu." },
    { title: "5º Mistério", text: "A Coroação de Maria como Rainha do Céu e da Terra." },
  ],
  Luminosos: [
    { title: "1º Mistério", text: "O Batismo de Jesus no Rio Jordão." },
    { title: "2º Mistério", text: "O primeiro milagre nas Bodas de Caná." },
    { title: "3º Mistério", text: "O Anúncio do Reino de Deus e o convite à conversão." },
    { title: "4º Mistério", text: "A Transfiguração de Jesus." },
    { title: "5º Mistério", text: "A Instituição da Eucaristia." },
  ]
};

export function Rosary({ onBack }: { onBack?: () => void }) {
  const { state } = useAppContext();
  const [activeMystery, setActiveMystery] = useState<Mystery>('Gozosos');
  const [currentDecade, setCurrentDecade] = useState(0);
  const [currentBead, setCurrentBead] = useState(0);

  const themeColor = 'text-primary';
  const bgColor = 'bg-primary';
  const beadActiveColor = 'bg-red-500';
  const gradientBg = 'from-primary to-[#ff4d4d]';

  const handleNextBead = () => {
    if (currentBead < 10) {
      setCurrentBead(prev => prev + 1);
    } else if (currentDecade < 4) {
      setCurrentDecade(prev => prev + 1);
      setCurrentBead(0);
    } else {
      alert("Rosário concluído! Que Nossa Senhora interceda por você.");
      setCurrentDecade(0);
      setCurrentBead(0);
    }
  };

  const handleReset = () => {
    setCurrentDecade(0);
    setCurrentBead(0);
  };

  const renderBeads = () => {
    const beads = [];
    const radius = 135; // Distance from center
    
    for (let i = 0; i <= 10; i++) {
      const isPaiNosso = i === 0;
      const isPast = i < currentBead;
      const isCurrent = i === currentBead;
      
      // Calculate angle to form a circular rosary around the image
      // Let's distribute 11 beads evenly in a circle. Start at the bottom (90 degrees).
      const angleInDegrees = (i * (360 / 11)) + 90;
      const angleInRadians = angleInDegrees * (Math.PI / 180);
      const x = Math.cos(angleInRadians) * radius;
      const y = Math.sin(angleInRadians) * radius;
      
      beads.push(
        <motion.div 
          key={i}
          initial={false}
          animate={{
            scale: isCurrent ? 1.4 : 1,
            opacity: isPast ? 0.3 : 1,
            x,
            y
          }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={cn(
            "absolute rounded-full shadow-md border-2 border-white/80 z-20 transition-colors",
            isPaiNosso ? "w-6 h-6 bg-yellow-400 border-yellow-200" : "w-4 h-4",
            !isPaiNosso && (isPast || isCurrent) ? beadActiveColor : "",
            !isPaiNosso && !isPast && !isCurrent ? "bg-gray-100 border-gray-300 shadow-none" : ""
          )}
        />
      );
    }
    return beads;
  };

  return (
    <div className="pb-32 min-h-screen bg-background flex flex-col">
      <header className="pt-12 pb-4 px-6 flex justify-between items-center bg-transparent z-10 relative">
        <div className="relative flex items-center justify-center h-10 w-full">
          {onBack && (
            <button onClick={onBack} className={cn("absolute left-0 flex items-center gap-1 pl-2 pr-4 py-2 rounded-full bg-white shadow-sm active:scale-95 transition-transform z-10", themeColor)}>
              <ChevronLeft size={20} />
              <span className="font-bold text-sm">Voltar</span>
            </button>
          )}
          <h1 className={cn("text-2xl font-black text-center w-full", themeColor)}>Santo Rosário</h1>
        </div>
      </header>

      <main className="px-6 pb-6 flex-1 flex flex-col">
        <div className="flex gap-2 overflow-x-auto pb-4 hide-scrollbar">
          {(Object.keys(mysteriesList) as Mystery[]).map((m) => (
            <button
              key={m}
              onClick={() => { setActiveMystery(m); handleReset(); }}
              className={cn(
                "whitespace-nowrap px-5 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-sm border",
                activeMystery === m 
                  ? `${bgColor} text-white border-transparent scale-105` 
                  : "bg-white text-gray-500 hover:bg-gray-50 border-gray-100"
              )}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="text-center mt-4 mb-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeMystery}-${currentDecade}`}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <span className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-1 block">
                {currentDecade === 0 ? "Alegria" : currentDecade === 1 ? "Luz" : currentDecade === 2 ? "Dor" : "Glória"}
              </span>
              <h2 className={cn("text-2xl font-black leading-tight", themeColor)}>
                {mysteriesList[activeMystery][currentDecade].title}
              </h2>
              <p className="text-sm text-gray-600 mt-3 max-w-[280px] mx-auto font-medium">
                "{mysteriesList[activeMystery][currentDecade].text}"
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex-1 relative flex flex-col items-center justify-center min-h-[340px]">
          {/* Medal */}
          <motion.div 
            whileTap={{ scale: 0.95 }}
            className={cn(
              "w-52 h-52 rounded-full p-1.5 relative z-10 shadow-2xl flex items-center justify-center bg-gradient-to-br",
              gradientBg
            )}
          >
            <div className="w-full h-full rounded-full overflow-hidden border-4 border-yellow-400 shadow-inner relative bg-black">
              <img 
                src="https://images.unsplash.com/photo-1607593674681-30db295f70bb?q=80&w=600&auto=format&fit=crop" 
                alt="Nossa Senhora"
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-0 right-0 text-center text-white/90 text-sm font-bold tracking-widest uppercase drop-shadow-md">
                Ave Maria
              </div>
            </div>
          </motion.div>
          
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {renderBeads()}
          </div>
        </div>

        <div className="mt-8">
          <div className="flex justify-between items-center px-6 mb-6">
            <button onClick={handleReset} className="flex flex-col items-center text-gray-400 hover:text-gray-700 transition-colors">
              <RefreshCw size={24} />
            </button>
            <button className="flex flex-col items-center text-gray-400 hover:text-gray-700 transition-colors">
              <User size={24} />
            </button>
          </div>

          <motion.button 
            whileTap={{ scale: 0.95 }}
            onClick={handleNextBead}
            className={cn(
              "w-full text-white font-black py-5 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all text-lg tracking-wide",
              bgColor
            )}
          >
            {currentBead === 10 ? "Glória ao Pai" : currentBead === 0 ? "Pai Nosso" : "Avançar Conta"}
          </motion.button>
        </div>
      </main>
    </div>
  );
}
