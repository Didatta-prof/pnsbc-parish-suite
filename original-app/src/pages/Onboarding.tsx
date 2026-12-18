import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { User, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export function Onboarding() {
  const { updateProfile } = useAppContext();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ name: '', gender: '' as 'Homem' | 'Mulher' });

  const handleNext = () => {
    if (step === 1 && formData.name.trim()) setStep(2);
    else if (step === 2 && formData.gender) updateProfile({ ...formData, onboardingComplete: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-[#ff4d4d] flex flex-col items-center justify-center p-6 text-white overflow-hidden relative">
      
      {/* Decorative background elements */}
      <div className="absolute top-20 left-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
      <div className="absolute bottom-20 right-10 w-48 h-48 bg-black/10 rounded-full blur-3xl"></div>

      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div 
            key="step1"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-sm text-center relative z-10"
          >
            <div className="w-24 h-24 bg-white/20 backdrop-blur-lg rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-xl border border-white/20 rotate-3">
              <Sparkles size={48} className="text-white drop-shadow-md" />
            </div>
            <h1 className="text-4xl font-black mb-3 leading-tight tracking-tight">Bem-vindo<br />à sua Paróquia</h1>
            <p className="text-white/80 font-medium mb-10 text-sm px-4">Como podemos te chamar?</p>
            
            <input 
              type="text" 
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="Digite seu nome"
              className="w-full bg-white/10 border-2 border-white/20 rounded-[24px] px-6 py-4 text-center text-white placeholder-white/50 focus:outline-none focus:border-white focus:bg-white/20 transition-all font-black text-xl backdrop-blur-md"
              onKeyPress={e => e.key === 'Enter' && handleNext()}
              autoFocus
            />
            
            <motion.button 
              whileTap={{ scale: 0.95 }}
              onClick={handleNext}
              disabled={!formData.name.trim()}
              className="w-full bg-white text-primary font-black py-4 rounded-[24px] mt-6 shadow-[0_8px_30px_rgb(0,0,0,0.12)] disabled:opacity-50 disabled:scale-100 transition-all text-lg"
            >
              Continuar
            </motion.button>
          </motion.div>
        ) : (
          <motion.div 
            key="step2"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-sm text-center relative z-10"
          >
            <div className="w-24 h-24 bg-white/20 backdrop-blur-lg rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-xl border border-white/20 -rotate-3">
              <User size={48} className="text-white drop-shadow-md" />
            </div>
            <h1 className="text-3xl font-black mb-10 leading-tight">Você é...</h1>
            
            <div className="grid grid-cols-2 gap-4 mb-10">
              {['Homem', 'Mulher'].map((g) => (
                <motion.button 
                  whileTap={{ scale: 0.95 }}
                  key={g}
                  onClick={() => setFormData({ ...formData, gender: g as any })}
                  className={cn(
                    "py-6 rounded-[24px] font-black transition-all border-2 backdrop-blur-md",
                    formData.gender === g 
                      ? "bg-white text-primary border-white shadow-xl scale-105" 
                      : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                  )}
                >
                  {g}
                </motion.button>
              ))}
            </div>
            
            <motion.button 
              whileTap={{ scale: 0.95 }}
              onClick={handleNext}
              disabled={!formData.gender}
              className="w-full bg-gray-900 text-white font-black py-4 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.12)] disabled:opacity-50 disabled:scale-100 transition-all text-lg"
            >
              Finalizar
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
