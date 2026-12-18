import React, { useState, useEffect } from 'react';
import { Youtube, Search, Loader2, ChevronLeft } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { VideoPlayer } from '../components/VideoPlayer';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export function Sermons({ onBack }: { onBack?: () => void }) {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function fetchVideos() {
      try {
        const res = await fetch('https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.youtube.com%2Ffeeds%2Fvideos.xml%3Fchannel_id%3DUC3UPKgteAHiUPCd7x72YlWA');
        if (!res.ok) throw new Error('Falha ao carregar vídeos');
        const data = await res.json();
        
        const videoItems = data.items.map((item: any) => {
          // Extract video ID from URL (e.g. https://www.youtube.com/watch?v=12345)
          const videoIdMatch = item.link.match(/v=([^&]+)/);
          const videoId = videoIdMatch ? videoIdMatch[1] : item.guid.split(':')[2];
          return {
            id: videoId,
            title: item.title,
            pubDate: item.pubDate
          };
        });
        
        setVideos(videoItems);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchVideos();
  }, []);

  const filteredVideos = videos.filter(v => v.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="pb-32 min-h-screen bg-background flex flex-col">
      <header className="pt-12 pb-4 px-6 bg-white sticky top-0 z-10 shadow-sm flex-shrink-0">
        <div className="relative flex items-center justify-center mb-4 h-10">
          {onBack && (
            <button onClick={onBack} className="absolute left-0 flex items-center gap-1 pl-2 pr-4 py-2 rounded-full text-white bg-primary hover:bg-primary-dark active:scale-95 transition-transform shadow-md z-10">
              <ChevronLeft size={20} />
              <span className="font-bold text-sm">Voltar</span>
            </button>
          )}
          <h1 className="text-2xl font-black text-gray-900 text-center w-full">Lives</h1>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Buscar vídeos e missas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-3 pl-12 pr-4 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
          />
        </div>
      </header>

      <main className="flex-1 p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-primary">
            <Loader2 className="animate-spin mb-4" size={32} />
            <p className="text-gray-500 font-medium">Buscando vídeos recentes...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center text-primary mb-4">
              <Youtube size={32} />
            </div>
            <p className="text-gray-900 font-bold mb-2">Canal do Youtube</p>
            <p className="text-sm text-gray-500 px-6">Ocorreu um erro ao carregar os vídeos.</p>
          </div>
        ) : (
          <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-6"
          >
            {filteredVideos.map((video) => (
              <motion.div 
                variants={item}
                key={video.id} 
                className="block bg-white rounded-[32px] overflow-hidden shadow-md border border-gray-100"
              >
                <div className="relative aspect-video bg-gray-100">
                  <VideoPlayer videoId={video.id} title={video.title} />
                </div>
                <div className="p-5 bg-white">
                  <h3 className="font-black text-gray-900 leading-tight line-clamp-2 mb-2 text-lg">
                    {video.title}
                  </h3>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                    {video.pubDate ? format(new Date(video.pubDate), "dd 'de' MMMM", { locale: ptBR }) : ''}
                  </p>
                </div>
              </motion.div>
            ))}
            
            {filteredVideos.length === 0 && (
              <p className="text-center text-gray-500 font-medium mt-10">Nenhum vídeo encontrado.</p>
            )}
          </motion.div>
        )}
      </main>
    </div>
  );
}
