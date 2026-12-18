import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Bell, Church, Calendar, Circle, HeartHandshake, Users, BookOpen, X, BellRing, Image as ImageIcon, Loader2, ChevronRight, ChevronLeft, Youtube, User } from 'lucide-react';
import { VideoPlayer } from '../components/VideoPlayer';
import { AnimatePresence, motion } from 'framer-motion';

const quickAccess = [
  { icon: Youtube, label: 'Lives', id: 'sermoes', color: 'bg-stone-100 text-stone-700' },
  { icon: Church, label: 'Missas', id: 'missas', color: 'bg-stone-100 text-stone-700' },
  { icon: Calendar, label: 'Eventos', id: 'eventos', color: 'bg-stone-100 text-stone-700' },
  { icon: Circle, label: 'Rosário', id: 'rosario', color: 'bg-stone-100 text-stone-700' },
  { icon: HeartHandshake, label: 'Doações', id: 'doacoes', color: 'bg-stone-100 text-stone-700' },
  { icon: Bell, label: 'Avisos', id: 'avisos', color: 'bg-stone-100 text-stone-700' },
  { icon: ImageIcon, label: 'Galeria', id: 'galeria', color: 'bg-stone-100 text-stone-700' },
  { icon: BookOpen, label: 'Catequese', id: 'catequese', color: 'bg-stone-100 text-stone-700' },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

import { Evento, Missa, loadEventos, loadMissas } from '../lib/parishData';
import { format } from 'date-fns';
import bannerImg from '../assets/banner.png';
import { ptBR } from 'date-fns/locale';

export function Home({ onNavigate }: { onNavigate?: (tab: any) => void }) {
  const { state } = useAppContext();
  const [showEvents, setShowEvents] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(typeof window !== 'undefined' && 'Notification' in window ? Notification.permission === 'granted' : false);
  const [missasData, setMissasData] = useState<Missa[]>([]);
  const [loadingMissas, setLoadingMissas] = useState(false);
  const [eventsData, setEventsData] = useState<Evento[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);


  const [liveVideo, setLiveVideo] = useState<any>(null);

  

  const fetchLiveVideo = async () => {
    try {
      const res = await fetch('https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.youtube.com%2Ffeeds%2Fvideos.xml%3Fchannel_id%3DUC3UPKgteAHiUPCd7x72YlWA');
      if (res.ok) {
        const data = await res.json();
        if (data.items && data.items.length > 0) {
          const latest = data.items[0];
          const pubDate = new Date(latest.pubDate);
          const now = new Date();
          const diffHours = (now.getTime() - pubDate.getTime()) / (1000 * 60 * 60);
          
          if (latest.title.toLowerCase().includes('ao vivo') && diffHours < 4) {
             const videoIdMatch = latest.link.match(/v=([^&]+)/);
             const videoId = videoIdMatch ? videoIdMatch[1] : latest.guid.split(':')[2];
             setLiveVideo({ ...latest, id: videoId });
          }
        }
      }
    } catch(e) {
      console.error(e);
    }
  };

  const fetchEvents = async () => {
    setLoadingEvents(true);
    try {
      const data = await loadEventos();
      setEventsData(data);
    } catch (e) { console.error(e); } finally { setLoadingEvents(false); }
  };

  const fetchMissas = async () => {
    setLoadingMissas(true);
    try {
      const data = await loadMissas();
      setMissasData(data);
    } catch (e) { console.error(e); } finally { setLoadingMissas(false); }
  };
  
  useEffect(() => {
    fetchMissas();
  }, []);

  const handleQuickAccess = (id: string) => {
    if (onNavigate) {
      if (id === 'rosario') onNavigate('terco');
      else onNavigate(id as any);
    }
  };

  const requestNotifications = async () => {
    if (!('Notification' in window)) { alert('Navegador não suporta notificações.'); return; }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotificationsEnabled(true);
      new Notification('PNSBC', {
        body: 'Notificações ativadas com sucesso!',
        icon: 'https://cdn-icons-png.flaticon.com/512/1004/1004692.png'
      });
    }
  };

  return (
    <div className="pb-32 bg-background min-h-screen">
      {/* 
        Para usar sua própria imagem:
        1. Faça upload da imagem no projeto e chame de 'banner.png'
        2. Ela aparecerá automaticamente aqui com o degradê inferior
      */}
      <div 
        className="rounded-b-[40px] pt-12 pb-32 px-6 text-white relative overflow-hidden shadow-lg bg-[length:100%_auto] bg-top bg-no-repeat min-h-[380px]"
        style={{ backgroundImage: `url(${bannerImg})`, backgroundColor: 'var(--color-primary)' }}
      >
        {/* Degradê escuro no topo para contraste do texto */}
        <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-b from-black/70 to-transparent pointer-events-none"></div>
        
        {/* Degradê inferior branco (cor do fundo) */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent pointer-events-none"></div>

        <div className="absolute top-0 right-0 opacity-10 pointer-events-none">
          <Church size={300} className="-mr-10 -mt-10" />
        </div>
        
                <header className="flex justify-between items-start relative z-10">
          <div>
            <p className="text-sm font-medium text-white/80 uppercase tracking-widest mb-1">Paróquia</p>
            <h1 className="text-2xl font-black leading-tight">Nossa Senhora do<br />Bom Conselho</h1>
            <p className="text-xs text-white/70 mt-2 font-medium">Princesa Isabel - PB</p>
          </div>
          <button 
            onClick={() => onNavigate && onNavigate('perfil')}
            className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm border border-white/30 shadow-inner hover:bg-white/30 transition-colors"
          >
            <User size={24} className="text-white" />
          </button>
        </header>
      </div>

      <main className="px-6 -mt-14 relative z-20 space-y-8">
        {loadingMissas ? (
          <div className="bg-white rounded-3xl p-6 shadow-xl border border-gray-50 flex items-center justify-center py-8">
            <Loader2 className="animate-spin text-primary" size={24} />
          </div>
        ) : missasData.length > 0 ? (
          <motion.div 
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white rounded-3xl p-6 shadow-xl border border-gray-50 flex items-center justify-between cursor-pointer"
            onClick={() => handleQuickAccess('missas')}
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Próxima Missa</span>
              </div>
              <h3 className="text-xl font-black text-gray-900">{format(missasData[0].data, "dd/MM")} • {missasData[0].horario}</h3>
              <p className="text-sm text-gray-500 font-medium mt-1 flex items-center gap-1">
                {missasData[0].local}
              </p>
            </div>
            <div className="w-12 h-12 bg-red-50 text-primary rounded-full flex items-center justify-center">
              <ChevronRight size={24} />
            </div>
          </motion.div>
        ) : (
          <div className="bg-white rounded-3xl p-6 shadow-xl border border-gray-50 flex items-center justify-center py-8 text-center">
            <p className="text-sm text-gray-500 font-medium">Nenhuma missa próxima</p>
          </div>
        )}

        <div>
          <h3 className="text-lg font-black text-gray-900 mb-4 px-2">Acesso rápido</h3>
          <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-4 gap-y-6 gap-x-3"
          >
            {quickAccess.map((item, index) => {
              const Icon = item.icon;
              return (
                <motion.button 
                  variants={item}
                  key={index} 
                  onClick={() => handleQuickAccess(item.id)} 
                  className="flex flex-col items-center gap-3 group"
                >
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm group-active:scale-90 transition-transform ${item.color}`}>
                    <Icon size={24} strokeWidth={2.5} />
                  </div>
                  <span className="text-[10px] font-bold text-gray-700 text-center leading-tight">
                    {item.label}
                  </span>
                </motion.button>
              );
            })}
          </motion.div>
        </div>

        <div className="pb-4">
          {liveVideo ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: "easeOut" }}>
              <div className="flex justify-between items-end mb-4 px-2">
                <h3 className="text-lg font-black text-red-600 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
                  Ao Vivo Agora
                </h3>
              </div>
              <div className="bg-white rounded-3xl overflow-hidden shadow-md border border-gray-100">
                <div className="relative aspect-video bg-gray-900">
                  <VideoPlayer videoId={liveVideo.id} title={liveVideo.title} autoPlay={true} />
                </div>
                <div className="p-4">
                  <h4 className="font-black text-gray-900 line-clamp-2">{liveVideo.title}</h4>
                </div>
              </div>
            </motion.div>
          ) : (
            <>
              <div className="flex justify-between items-end mb-4 px-2">
                <h3 className="text-lg font-black text-gray-900">Próximos eventos</h3>
                <button onClick={() => handleQuickAccess('eventos')} className="text-xs font-bold text-primary hover:underline">Ver todos</button>
              </div>
              
              {loadingEvents ? (
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex items-center justify-center py-8">
                  <Loader2 className="animate-spin text-primary" size={24} />
                </div>
              ) : eventsData.length > 0 ? (
                <motion.div 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleQuickAccess('eventos')} 
                  className="bg-white rounded-3xl p-5 shadow-md border border-gray-100 flex items-center gap-4 cursor-pointer"
                >
                  <div className="bg-gradient-to-br from-orange-400 to-red-500 text-white p-4 rounded-2xl shadow-inner">
                    <Calendar size={24} />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-black text-gray-800 text-base">{eventsData[0].titulo}</h4>
                    <p className="text-sm font-bold text-primary mt-1">{format(eventsData[0].data, "dd 'de' MMMM", { locale: ptBR })}</p>
                    <p className="text-xs text-gray-500 font-medium mt-1 line-clamp-1">{eventsData[0].local}</p>
                  </div>
                  <div className="text-gray-300">
                    <ChevronRight size={24} />
                  </div>
                </motion.div>
              ) : (
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex items-center justify-center py-8 text-center">
                  <p className="text-sm text-gray-500 font-medium">Nenhum evento próximo</p>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      
    </div>
  );
}
