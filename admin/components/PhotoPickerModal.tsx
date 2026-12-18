import React, { useEffect, useState } from 'react';
import { X, Upload, Link2, Image as ImageIcon, Check, Loader2 } from 'lucide-react';
import { fetchLocalPhotos, LocalPhotosResponse, uploadAdminImage } from './api';

interface PhotoPickerModalProps {
  open: boolean;
  pin: string;
  title?: string;
  currentUrl?: string;
  onSelect: (url: string) => void;
  onClose: () => void;
  onError?: (msg: string) => void;
}

export function PhotoPickerModal({
  open,
  pin,
  title = 'Selecionar Imagem da Paróquia',
  currentUrl,
  onSelect,
  onClose,
  onError,
}: PhotoPickerModalProps) {
  const [photos, setPhotos] = useState<LocalPhotosResponse>({
    parishPhotos: [],
    uploads: [],
    photos: [],
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [customUrl, setCustomUrl] = useState(currentUrl || '');

  useEffect(() => {
    if (!open) return;
    setCustomUrl(currentUrl || '');
    setLoading(true);
    fetchLocalPhotos(pin)
      .then((res) => setPhotos(res))
      .catch((err) => onError?.((err as Error).message || 'Erro ao carregar fotos locais.'))
      .finally(() => setLoading(false));
  }, [open, pin]);

  if (!open) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAdminImage(pin, file);
      onSelect(url);
      onClose();
    } catch (err) {
      onError?.((err as Error).message || 'Falha ao enviar arquivo.');
    } finally {
      setUploading(false);
    }
  };

  const renderGrid = (list: string[], emptyLabel: string) => {
    if (list.length === 0) {
      return (
        <p className="text-xs text-[#6E625E] italic py-4 text-center bg-[#FAF4EB] rounded-2xl border border-dashed border-[#C8102E]/20">
          {emptyLabel}
        </p>
      );
    }
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {list.map((url) => {
          const selected = currentUrl === url;
          const fileName = url.split('/').pop() || url;
          return (
            <button
              key={url}
              type="button"
              onClick={() => {
                onSelect(url);
                onClose();
              }}
              className={`group relative rounded-2xl overflow-hidden border-2 text-left transition-all ${
                selected
                  ? 'border-[#C8102E] ring-2 ring-[#D4A034] shadow-md'
                  : 'border-[#C8102E]/15 hover:border-[#C8102E]'
              }`}
            >
              <div className="aspect-[4/3] bg-[#FAF4EB] overflow-hidden">
                <img
                  src={url}
                  alt={fileName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>
              <div className="px-2 py-1.5 bg-white text-[10px] font-bold text-[#1F1716] truncate">
                {fileName}
              </div>
              {selected && (
                <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#C8102E] text-white flex items-center justify-center shadow">
                  <Check size={13} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="admin-panel w-full max-w-3xl max-h-[88vh] rounded-3xl flex flex-col overflow-hidden">
        <div className="admin-topbar text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ImageIcon size={18} className="text-[#F4CC6A]" />
            <h3 className="font-black text-sm sm:text-base">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Upload or URL Bar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end admin-gold-banner p-4 rounded-2xl">
            <div className="md:col-span-7 space-y-1">
              <label className="text-[11px] font-extrabold text-[#7A081A] uppercase flex items-center gap-1">
                <Link2 size={12} /> Ou cole uma URL / caminho da imagem
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="/parish-photos/... ou https://..."
                  className="admin-input flex-1 px-3 py-2 text-xs font-semibold"
                />
                <button
                  type="button"
                  disabled={!customUrl.trim()}
                  onClick={() => {
                    onSelect(customUrl.trim());
                    onClose();
                  }}
                  className="admin-btn-gold px-3.5 py-2 rounded-xl text-xs font-black disabled:opacity-50"
                >
                  Usar URL
                </button>
              </div>
            </div>
            <div className="md:col-span-5 flex justify-end">
              <label className="admin-btn-primary w-full justify-center px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer flex items-center gap-2">
                {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                {uploading ? 'Enviando...' : 'Enviar Nova Foto do Dispositivo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleFileUpload}
                />
              </label>
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-[#7A081A] gap-2">
              <Loader2 size={24} className="animate-spin" />
              <span className="text-xs font-bold">Carregando acervo local...</span>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wide text-[#7A081A]">
                  Fotos Reais da Paróquia (`/parish-photos`)
                </h4>
                {renderGrid(photos.parishPhotos, 'Nenhuma foto local encontrada em /parish-photos.')}
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wide text-[#7A081A]">
                  Fotos Enviadas (`/uploads`)
                </h4>
                {renderGrid(photos.uploads, 'Nenhum upload enviado ainda.')}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
