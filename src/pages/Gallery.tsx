import React, { useState } from 'react';
import { Image as ImageIcon, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { GaleriaAlbum } from '@shared/types';
import { PageHeader } from '../components/PageHeader';
import { useAppContext } from '../context/AppContext';
import { resolveMediaUrl } from '../lib/api';

export function Gallery({ onBack }: { onBack?: () => void }) {
  const { parish } = useAppContext();
  const [activeAlbum, setActiveAlbum] = useState<GaleriaAlbum | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightboxPhoto =
    activeAlbum && lightboxIndex !== null ? activeAlbum.fotos[lightboxIndex] : null;

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader
        title={activeAlbum ? activeAlbum.titulo : 'Galeria de Fotos'}
        subtitle={
          activeAlbum
            ? `${activeAlbum.fotos.length} fotos • ${activeAlbum.ano}`
            : 'Registros Reais da Paróquia Nossa Senhora do Bom Conselho'
        }
        onBack={() => {
          if (activeAlbum) {
            setActiveAlbum(null);
            setLightboxIndex(null);
          } else if (onBack) {
            onBack();
          }
        }}
      />

      <main className="max-w-7xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8">
        {!activeAlbum ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {parish.galeria.map((album) => (
              <button
                key={album.id}
                onClick={() => setActiveAlbum(album)}
                className="parish-card rounded-[22px] p-3 text-left active:scale-[0.98] transition-all group"
              >
                <div className="aspect-[4/3] rounded-[16px] bg-stone-200 overflow-hidden relative mb-2.5">
                  <img
                    src={resolveMediaUrl(album.capa)}
                    alt={album.titulo}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                  <span className="absolute bottom-2 left-2 parish-pill-live text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <ImageIcon size={11} strokeWidth={2} /> {album.fotos.length}
                  </span>
                </div>
                <h3 className="font-extrabold text-stone-900 text-sm px-1 line-clamp-1 group-hover:text-primary transition-colors">
                  {album.titulo}
                </h3>
                <p className="text-xs font-bold text-primary px-1 mt-0.5">{album.ano}</p>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {activeAlbum.descricao && (
              <p className="text-xs md:text-sm text-stone-700 parish-card p-4 md:p-5 rounded-[20px] leading-relaxed border-l-4 border-l-primary">
                {activeAlbum.descricao}
              </p>
            )}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {activeAlbum.fotos.map((foto, idx) => (
                <button
                  key={foto.id}
                  onClick={() => setLightboxIndex(idx)}
                  className="parish-card rounded-[20px] overflow-hidden active:scale-95 transition-transform flex flex-col text-left group"
                >
                  <div className="aspect-[4/3] w-full bg-stone-200 overflow-hidden">
                    <img
                      src={resolveMediaUrl(foto.url)}
                      alt={foto.legenda || activeAlbum.titulo}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  {foto.legenda && (
                    <p className="px-3 py-2 text-[11px] font-semibold text-stone-700 line-clamp-2">
                      {foto.legenda}
                    </p>
                  )}
                </button>
              ))}
            </div>
            {activeAlbum.fotos.length === 0 && (
              <p className="text-center text-stone-500 text-sm py-12">
                Nenhuma foto disponível neste álbum no momento.
              </p>
            )}
          </div>
        )}
      </main>

      {lightboxPhoto && activeAlbum && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <div className="w-full max-w-5xl flex items-center justify-between mb-3">
            <span className="text-white/80 text-xs md:text-sm font-bold">
              {lightboxIndex + 1} de {activeAlbum.fotos.length} • {activeAlbum.titulo}
            </span>
            <button
              onClick={() => setLightboxIndex(null)}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/20"
            >
              <X size={20} />
            </button>
          </div>

          <div
            className="relative flex items-center justify-center w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxIndex > 0 && (
              <button
                onClick={() => setLightboxIndex(lightboxIndex - 1)}
                className="absolute left-3 w-11 h-11 rounded-full bg-black/60 hover:bg-primary text-white flex items-center justify-center border border-white/25 transition-colors"
              >
                <ChevronLeft size={22} />
              </button>
            )}
            <img
              src={resolveMediaUrl(lightboxPhoto.url)}
              alt={lightboxPhoto.legenda || 'Foto'}
              className="max-h-[76vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
            {lightboxIndex < activeAlbum.fotos.length - 1 && (
              <button
                onClick={() => setLightboxIndex(lightboxIndex + 1)}
                className="absolute right-3 w-11 h-11 rounded-full bg-black/60 hover:bg-primary text-white flex items-center justify-center border border-white/25 transition-colors"
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>

          {lightboxPhoto.legenda && (
            <p className="text-white text-xs md:text-sm font-medium mt-4 text-center max-w-2xl">
              {lightboxPhoto.legenda}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
