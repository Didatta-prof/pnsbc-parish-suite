import React, { useState } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  Eye,
  EyeOff,
  Save,
  Star,
  FolderOpen,
  Link2,
  Loader2,
} from 'lucide-react';
import type { GaleriaAlbum, GaleriaFoto } from '@shared/types';
import {
  createCollectionItem,
  updateCollectionItem,
  deleteCollectionItem,
  addAlbumPhoto,
  updateAlbumPhoto,
  deleteAlbumPhoto,
  uploadAdminImage,
} from './api';
import { PhotoPickerModal } from './PhotoPickerModal';

interface GaleriaSectionProps {
  pin: string;
  albums: GaleriaAlbum[];
  onAlbumsChange: (next: GaleriaAlbum[]) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export function GaleriaSection({
  pin,
  albums,
  onAlbumsChange,
  onToast,
}: GaleriaSectionProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dirtyAlbums, setDirtyAlbums] = useState<Record<string, boolean>>({});
  const [dirtyFotos, setDirtyFotos] = useState<Record<string, boolean>>({});
  const [urlInputs, setUrlInputs] = useState<Record<string, string>>({});
  const [pickerTarget, setPickerTarget] = useState<
    | { kind: 'cover'; albumId: string }
    | { kind: 'addFoto'; albumId: string }
    | null
  >(null);

  const isHidden = (a: GaleriaAlbum) => a.ativo === false || a.hidden === true;

  const handleCreateAlbum = async () => {
    setBusyId('new-album');
    try {
      const created = await createCollectionItem<GaleriaAlbum>(pin, 'galeria', {
        id: `g-${Date.now()}`,
        titulo: 'Novo Álbum Paroquial',
        ano: String(new Date().getFullYear()),
        capa: '/parish-photos/matriz-fachada-noite.jpg',
        descricao: '',
        fotos: [],
        ativo: true,
        hidden: false,
      });
      onAlbumsChange([created, ...albums]);
      onToast('Novo álbum criado!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao criar álbum.', true);
    } finally {
      setBusyId(null);
    }
  };

  const updateLocalAlbum = (id: string, patch: Partial<GaleriaAlbum>) => {
    onAlbumsChange(albums.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    setDirtyAlbums((prev) => ({ ...prev, [id]: true }));
  };

  const persistAlbum = async (album: GaleriaAlbum, patch?: Partial<GaleriaAlbum>) => {
    setBusyId(album.id);
    try {
      const payload: Partial<GaleriaAlbum> = {
        titulo: album.titulo,
        ano: album.ano,
        descricao: album.descricao || '',
        capa: album.capa,
        ativo: album.ativo ?? true,
        hidden: Boolean(album.hidden),
        ...patch,
      };
      const updated = await updateCollectionItem<GaleriaAlbum>(
        pin,
        'galeria',
        album.id,
        payload
      );
      onAlbumsChange(
        albums.map((a) => (a.id === album.id ? { ...a, ...updated, fotos: a.fotos } : a))
      );
      setDirtyAlbums((prev) => ({ ...prev, [album.id]: false }));
      onToast('Álbum atualizado!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao salvar álbum.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAlbum = async (album: GaleriaAlbum) => {
    setBusyId(album.id);
    try {
      await deleteCollectionItem(pin, 'galeria', album.id);
      onAlbumsChange(albums.filter((a) => a.id !== album.id));
      onToast('Álbum removido.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover álbum.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddPhotoUrl = async (album: GaleriaAlbum, url: string, legenda = '') => {
    if (!url.trim()) return;
    setBusyId(`add-${album.id}`);
    try {
      const createdFoto = await addAlbumPhoto(pin, album.id, {
        url: url.trim(),
        legenda,
        hidden: false,
      });
      const updatedAlbum: GaleriaAlbum = {
        ...album,
        capa: album.capa || createdFoto.url,
        fotos: [...(album.fotos || []), createdFoto],
      };
      onAlbumsChange(albums.map((a) => (a.id === album.id ? updatedAlbum : a)));
      setUrlInputs((prev) => ({ ...prev, [album.id]: '' }));
      onToast('Foto adicionada ao álbum!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao adicionar foto.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadPhoto = async (album: GaleriaAlbum, file: File) => {
    setBusyId(`upload-${album.id}`);
    try {
      const url = await uploadAdminImage(pin, file);
      await handleAddPhotoUrl(album, url);
    } catch (err) {
      onToast((err as Error).message || 'Erro no upload da imagem.', true);
      setBusyId(null);
    }
  };

  const updateLocalFoto = (albumId: string, fotoId: string, patch: Partial<GaleriaFoto>) => {
    onAlbumsChange(
      albums.map((a) =>
        a.id === albumId
          ? {
              ...a,
              fotos: a.fotos.map((f) => (f.id === fotoId ? { ...f, ...patch } : f)),
            }
          : a
      )
    );
    setDirtyFotos((prev) => ({ ...prev, [`${albumId}:${fotoId}`]: true }));
  };

  const persistFoto = async (
    albumId: string,
    foto: GaleriaFoto,
    patch?: Partial<GaleriaFoto>
  ) => {
    const key = `${albumId}:${foto.id}`;
    setBusyId(key);
    try {
      const updated = await updateAlbumPhoto(pin, albumId, foto.id, {
        url: foto.url,
        legenda: foto.legenda || '',
        hidden: Boolean(foto.hidden),
        ...patch,
      });
      onAlbumsChange(
        albums.map((a) =>
          a.id === albumId
            ? {
                ...a,
                fotos: a.fotos.map((f) => (f.id === foto.id ? updated : f)),
              }
            : a
        )
      );
      setDirtyFotos((prev) => ({ ...prev, [key]: false }));
      onToast('Foto atualizada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao atualizar foto.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteFoto = async (albumId: string, fotoId: string) => {
    setBusyId(`${albumId}:${fotoId}`);
    try {
      await deleteAlbumPhoto(pin, albumId, fotoId);
      onAlbumsChange(
        albums.map((a) =>
          a.id === albumId
            ? { ...a, fotos: a.fotos.filter((f) => f.id !== fotoId) }
            : a
        )
      );
      onToast('Foto removida do álbum.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao remover foto.', true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <ImageIcon size={20} className="text-[#C8102E]" />
            Galeria & Fotos da Paróquia
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Gerencie álbuns, envie fotos locais, escolha imagens do acervo `/parish-photos` ou oculte fotos individuais.
          </p>
        </div>
        <button
          type="button"
          disabled={busyId === 'new-album'}
          onClick={handleCreateAlbum}
          className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
        >
          {busyId === 'new-album' ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Plus size={14} />
          )}
          Novo Álbum
        </button>
      </div>

      <div className="space-y-5">
        {albums.map((album) => {
          const hiddenAlbum = isHidden(album);
          const isDirty = Boolean(dirtyAlbums[album.id]);
          return (
            <div
              key={album.id}
              className={`rounded-3xl p-4 sm:p-5 space-y-4 ${
                hiddenAlbum ? 'admin-card-hidden' : 'admin-card'
              }`}
            >
              {/* Album Header & Metadata */}
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="w-full lg:w-44 shrink-0 space-y-2">
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#FAF4EB] border border-[#C8102E]/20">
                    {album.capa ? (
                      <img
                        src={album.capa}
                        alt={album.titulo}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#6E625E]">
                        Sem capa
                      </div>
                    )}
                    <span
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-black ${
                        hiddenAlbum
                          ? 'bg-slate-800 text-white'
                          : 'bg-[#C8102E] text-white'
                      }`}
                    >
                      {hiddenAlbum ? 'Álbum Oculto' : `${album.fotos.length} fotos`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickerTarget({ kind: 'cover', albumId: album.id })}
                    className="admin-btn-secondary w-full py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1"
                  >
                    <FolderOpen size={12} /> Alterar Capa
                  </button>
                </div>

                <div className="flex-1 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-6">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        Título do Álbum
                      </label>
                      <input
                        type="text"
                        value={album.titulo}
                        onChange={(e) =>
                          updateLocalAlbum(album.id, { titulo: e.target.value })
                        }
                        className="admin-input w-full px-3 py-2 text-xs font-bold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        Ano
                      </label>
                      <input
                        type="text"
                        value={album.ano}
                        onChange={(e) =>
                          updateLocalAlbum(album.id, { ano: e.target.value })
                        }
                        className="admin-input w-full px-3 py-2 text-xs font-bold"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                        URL da Capa
                      </label>
                      <input
                        type="text"
                        value={album.capa}
                        onChange={(e) =>
                          updateLocalAlbum(album.id, { capa: e.target.value })
                        }
                        className="admin-input w-full px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                      Descrição do Álbum
                    </label>
                    <textarea
                      rows={2}
                      value={album.descricao || ''}
                      onChange={(e) =>
                        updateLocalAlbum(album.id, { descricao: e.target.value })
                      }
                      placeholder="Breve descrição sobre os registros deste álbum..."
                      className="admin-input w-full px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === album.id}
                        onClick={() => persistAlbum(album)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                          isDirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                        }`}
                      >
                        <Save size={13} /> {isDirty ? 'Salvar Álbum' : 'Salvar'}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === album.id}
                        onClick={() =>
                          persistAlbum(album, {
                            ativo: hiddenAlbum,
                            hidden: !hiddenAlbum,
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                          hiddenAlbum
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-amber-50 border-amber-300 text-amber-900'
                        }`}
                      >
                        {hiddenAlbum ? <Eye size={13} /> : <EyeOff size={13} />}
                        {hiddenAlbum ? 'Mostrar Álbum' : 'Ocultar Álbum'}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === album.id}
                      onClick={() => handleDeleteAlbum(album)}
                      className="admin-btn-danger px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <Trash2 size={13} /> Excluir Álbum
                    </button>
                  </div>
                </div>
              </div>

              {/* Add Photo Toolbar */}
              <div className="admin-gold-banner rounded-2xl p-3 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <div className="flex-1 flex gap-2">
                  <div className="relative flex-1">
                    <Link2
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A081A]/60"
                    />
                    <input
                      type="text"
                      value={urlInputs[album.id] || ''}
                      onChange={(e) =>
                        setUrlInputs((prev) => ({ ...prev, [album.id]: e.target.value }))
                      }
                      placeholder="Cole URL da foto ou /parish-photos/..."
                      className="admin-input w-full pl-8 pr-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!urlInputs[album.id]?.trim() || busyId === `add-${album.id}`}
                    onClick={() => handleAddPhotoUrl(album, urlInputs[album.id] || '')}
                    className="admin-btn-gold px-3 py-2 rounded-xl text-xs font-black disabled:opacity-50"
                  >
                    Adicionar URL
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerTarget({ kind: 'addFoto', albumId: album.id })}
                    className="admin-btn-secondary px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                  >
                    <FolderOpen size={13} /> Acervo Local
                  </button>
                  <label className="admin-btn-primary px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer flex items-center gap-1.5">
                    {busyId === `upload-${album.id}` ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Upload size={13} />
                    )}
                    Enviar Foto
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadPhoto(album, f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Photos Grid */}
              {album.fotos.length === 0 ? (
                <p className="text-xs text-[#6E625E] italic text-center py-4 bg-[#FAF4EB] rounded-2xl border border-dashed border-[#C8102E]/20">
                  Nenhuma foto neste álbum ainda. Envie ou selecione do acervo local acima.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {album.fotos.map((foto) => {
                    const isCover = album.capa === foto.url;
                    const fotoKey = `${album.id}:${foto.id}`;
                    const fotoDirty = Boolean(dirtyFotos[fotoKey]);
                    return (
                      <div
                        key={foto.id}
                        className={`rounded-2xl overflow-hidden border p-2.5 space-y-2 ${
                          foto.hidden
                            ? 'bg-slate-100 border-dashed border-slate-400 opacity-75'
                            : 'bg-white border-[#C8102E]/15'
                        }`}
                      >
                        <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#FAF4EB]">
                          <img
                            src={foto.url}
                            alt={foto.legenda || album.titulo}
                            className="w-full h-full object-cover"
                          />
                          {isCover && (
                            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#D4A034] text-[#560512] text-[10px] font-black flex items-center gap-1 shadow">
                              <Star size={10} /> Capa
                            </span>
                          )}
                          {foto.hidden && (
                            <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-slate-800 text-white text-[10px] font-black">
                              Oculta
                            </span>
                          )}
                        </div>

                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={foto.legenda || ''}
                            onChange={(e) =>
                              updateLocalFoto(album.id, foto.id, {
                                legenda: e.target.value,
                              })
                            }
                            placeholder="Legenda da foto..."
                            className="admin-input flex-1 px-2.5 py-1.5 text-[11px] font-semibold"
                          />
                          <button
                            type="button"
                            disabled={busyId === fotoKey}
                            onClick={() => persistFoto(album.id, foto)}
                            title="Salvar legenda"
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black ${
                              fotoDirty ? 'admin-btn-primary' : 'admin-btn-secondary'
                            }`}
                          >
                            <Save size={12} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-1.5">
                          <button
                            type="button"
                            disabled={isCover || busyId === album.id}
                            onClick={() => persistAlbum(album, { capa: foto.url })}
                            className="admin-btn-secondary px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 disabled:opacity-50"
                          >
                            <Star size={11} /> {isCover ? 'Capa atual' : 'Definir capa'}
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyId === fotoKey}
                              onClick={() =>
                                persistFoto(album.id, foto, { hidden: !foto.hidden })
                              }
                              title={foto.hidden ? 'Mostrar foto' : 'Ocultar foto'}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border ${
                                foto.hidden
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                  : 'bg-amber-50 border-amber-300 text-amber-900'
                              }`}
                            >
                              {foto.hidden ? <Eye size={11} /> : <EyeOff size={11} />}
                              {foto.hidden ? 'Mostrar' : 'Ocultar'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === fotoKey}
                              onClick={() => handleDeleteFoto(album.id, foto.id)}
                              title="Excluir foto"
                              className="admin-btn-danger p-1.5 rounded-lg"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <PhotoPickerModal
        open={pickerTarget !== null}
        pin={pin}
        title={
          pickerTarget?.kind === 'cover'
            ? 'Escolher Capa do Álbum'
            : 'Adicionar Foto ao Álbum'
        }
        currentUrl={
          pickerTarget?.kind === 'cover'
            ? albums.find((a) => a.id === pickerTarget.albumId)?.capa
            : undefined
        }
        onClose={() => setPickerTarget(null)}
        onError={(msg) => onToast(msg, true)}
        onSelect={(url) => {
          if (!pickerTarget) return;
          const album = albums.find((a) => a.id === pickerTarget.albumId);
          if (!album) return;
          if (pickerTarget.kind === 'cover') {
            persistAlbum(album, { capa: url });
          } else {
            handleAddPhotoUrl(album, url);
          }
        }}
      />
    </div>
  );
}
