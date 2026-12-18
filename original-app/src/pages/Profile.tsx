import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Edit2, MapPin, User, Users, Heart, History, ChevronRight, Check, ChevronLeft } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Intentions } from './Intentions';

export function Profile({ onBack }: { onBack?: () => void }) {
  const { state, updateProfile } = useAppContext();
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(state.profile);
  const [showIntentions, setShowIntentions] = useState(false);

  const handleSave = () => {
    updateProfile(editForm);
    setIsEditing(false);
  };

  return (
    <div className="pb-32 min-h-screen bg-background">
      <div className="bg-gradient-to-br from-primary to-[#ff4d4d] pt-20 pb-24 px-6 rounded-b-[40px] text-center relative text-white shadow-lg overflow-hidden">
        <h1 className="absolute top-12 left-0 right-0 text-xl font-black text-center pointer-events-none">Perfil</h1>
        {onBack && (
          <button onClick={onBack} className="absolute top-10 left-6 flex items-center gap-1 pl-2 pr-4 py-2 rounded-full text-white bg-white/20 hover:bg-white/30 active:scale-95 transition-transform backdrop-blur-md z-10">
            <ChevronLeft size={20} />
            <span className="font-bold text-sm">Voltar</span>
          </button>
        )}
        
        <div className="relative w-28 h-28 mx-auto mb-5 z-10">
          <div className="w-full h-full bg-white rounded-full flex items-center justify-center overflow-hidden border-4 border-white/50 shadow-xl">
            {state.profile.photo ? (
              <img src={state.profile.photo} alt="Perfil" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-primary/20 flex flex-col items-center justify-center text-white">
                <User size={40} />
              </div>
            )}
          </div>
          <motion.button 
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsEditing(!isEditing)}
            className="absolute bottom-0 right-0 bg-white text-primary p-2.5 rounded-full shadow-lg hover:bg-gray-50"
          >
            {isEditing ? <Check size={18} strokeWidth={3} /> : <Edit2 size={18} />}
          </motion.button>
        </div>

        {isEditing ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3 max-w-xs mx-auto text-left relative z-10">
            <input 
              type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})}
              className="w-full px-4 py-3 rounded-2xl bg-white/20 text-white placeholder-white/60 focus:outline-none focus:bg-white/30 font-bold backdrop-blur-md border border-white/20"
              placeholder="Nome"
            />
            <select 
              value={editForm.gender} onChange={e => setEditForm({...editForm, gender: e.target.value as any})}
              className="w-full px-4 py-3 rounded-2xl bg-white/20 text-white focus:outline-none focus:bg-white/30 font-bold backdrop-blur-md border border-white/20 [&>option]:text-black"
            >
              <option value="">Selecione o sexo</option>
              <option value="Homem">Homem</option>
              <option value="Mulher">Mulher</option>
            </select>
            <input 
              type="date" value={editForm.birthDate} onChange={e => setEditForm({...editForm, birthDate: e.target.value})}
              className="w-full px-4 py-3 rounded-2xl bg-white/20 text-white placeholder-white/60 focus:outline-none focus:bg-white/30 font-bold backdrop-blur-md border border-white/20"
            />
            <button onClick={handleSave} className="w-full bg-white text-primary font-black py-3 rounded-2xl mt-4 shadow-lg active:scale-95 transition-transform">
              Salvar
            </button>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10">
            <h1 className="text-3xl font-black tracking-tight">{state.profile.name}</h1>
            <p className="text-sm text-white/80 mt-1 font-medium">Fiel da Paróquia</p>
            <div className="bg-white/20 backdrop-blur-md rounded-full py-1.5 px-4 inline-flex items-center gap-1.5 mt-3 border border-white/20">
              <MapPin size={14} className="text-white/80" /> 
              <span className="text-xs font-bold">PNSBC</span>
            </div>
          </motion.div>
        )}
      </div>

      <main className="px-6 -mt-10 relative z-20 space-y-6">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <MenuItem icon={User} title="Meus dados" subtitle="Informações pessoais" color="text-blue-500" bg="bg-blue-50" />
          <MenuItem icon={Users} title="Minha comunidade" subtitle="Grupos e pastorais" color="text-purple-500" bg="bg-purple-50" />
          <MenuItem icon={Heart} title="Minhas intenções" subtitle="Pedidos de oração" color="text-red-500" bg="bg-red-50" onClick={() => setShowIntentions(true)} />
          <MenuItem icon={History} title="Histórico" subtitle="Atividades realizadas" border={false} color="text-orange-500" bg="bg-orange-50" />
        </div>
      </main>

      <AnimatePresence>
        {showIntentions && <Intentions onBack={() => setShowIntentions(false)} />}
      </AnimatePresence>
    </div>
  );
}

function MenuItem({ icon: Icon, title, subtitle, border = true, color, bg, onClick }: { icon: any, title: string, subtitle: string, border?: boolean, color: string, bg: string, onClick?: () => void }) {
  return (
    <motion.button 
      whileTap={{ backgroundColor: "rgba(0,0,0,0.02)" }}
      onClick={onClick}
      className={cn(
        "w-full flex items-center p-4 text-left transition-colors",
        border ? "border-b border-gray-50" : ""
      )}
    >
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mr-4", bg, color)}>
        <Icon size={24} />
      </div>
      <div className="flex-1">
        <h3 className="font-black text-gray-800 text-sm">{title}</h3>
        <p className="text-xs text-gray-500 mt-0.5 font-medium">{subtitle}</p>
      </div>
      <div className="text-gray-300">
        <ChevronRight size={20} />
      </div>
    </motion.button>
  );
}
