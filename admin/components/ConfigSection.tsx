import React, { useState } from 'react';
import {
  Settings,
  Save,
  RotateCcw,
  FolderOpen,
  Upload,
  Sparkles,
  Loader2,
} from 'lucide-react';
import type { ParishDatabase, ParishSettings, DailyWord } from '@shared/types';
import { saveAdminParish, resetAdminParish, uploadAdminImage } from './api';
import { PhotoPickerModal } from './PhotoPickerModal';

interface ConfigSectionProps {
  pin: string;
  db: ParishDatabase;
  onDbChange: (next: ParishDatabase) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export function ConfigSection({
  pin,
  db,
  onDbChange,
  onToast,
}: ConfigSectionProps) {
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const updateSettings = (patch: Partial<ParishSettings>) => {
    onDbChange({
      ...db,
      settings: { ...db.settings, ...patch },
    });
  };

  const updateDailyWord = (patch: Partial<DailyWord>) => {
    onDbChange({
      ...db,
      dailyWord: { ...db.dailyWord, ...patch },
    });
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const saved = await saveAdminParish(pin, {
        settings: db.settings,
        dailyWord: db.dailyWord,
      });
      onDbChange(saved);
      onToast('Configurações, Palavra do Dia e PIX salvos e publicados!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao salvar configurações.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (
      !window.confirm(
        'Tem certeza que deseja restaurar todos os dados da paróquia para o padrão inicial?'
      )
    ) {
      return;
    }
    setResetting(true);
    try {
      const restored = await resetAdminParish(pin);
      onDbChange(restored);
      onToast('Dados restaurados para o padrão inicial.');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao restaurar padrões.', true);
    } finally {
      setResetting(false);
    }
  };

  const handleHeroUpload = async (file: File) => {
    setUploadingHero(true);
    try {
      const url = await uploadAdminImage(pin, file);
      updateSettings({ heroImageUrl: url });
      const saved = await saveAdminParish(pin, {
        settings: { ...db.settings, heroImageUrl: url },
      });
      onDbChange(saved);
      onToast('Foto de capa da Matriz atualizada!');
    } catch (err) {
      onToast((err as Error).message || 'Erro ao enviar foto de capa.', true);
    } finally {
      setUploadingHero(false);
    }
  };

  const settingsFields: [keyof ParishSettings, string, string?][] = [
    ['parishName', 'Nome da Paróquia'],
    ['cityState', 'Cidade / Estado'],
    ['diocese', 'Diocese'],
    ['pastorName', 'Pároco / Responsável'],
    ['welcomeMessage', 'Mensagem de Boas-vindas (Tela Inicial)'],
    ['address', 'Endereço da Matriz'],
    ['officeHours', 'Horário da Secretaria'],
    ['whatsapp', 'WhatsApp (somente números, com 55)'],
    ['phone', 'Telefone'],
    ['email', 'E-mail'],
    ['instagram', 'Instagram'],
    ['youtubeChannelId', 'ID do Canal do YouTube'],
    [
      'liveVideoUrl',
      'Link da Live Atual (opcional — vazio = detecção automática)',
      'https://www.youtube.com/watch?v=...',
    ],
    ['pixKey', 'Chave PIX'],
    ['pixKeyType', 'Tipo da Chave PIX'],
    ['pixHolder', 'Favorecido / Titular'],
    ['bankName', 'Banco'],
    ['bankAgency', 'Agência'],
    ['bankAccount', 'Conta'],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#7A081A] flex items-center gap-2">
            <Settings size={20} className="text-[#C8102E]" />
            Configurações, Palavra do Dia & PIX
          </h2>
          <p className="text-xs text-[#6E625E] mt-0.5">
            Edite informações institucionais, imagem de capa da Matriz, versículo diário e dados para doações.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={resetting}
            onClick={handleReset}
            className="admin-btn-danger px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw size={14} /> {resetting ? 'Restaurando...' : 'Restaurar Padrões'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveConfig}
            className="admin-btn-primary px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>
      </div>

      {/* Palavra do Dia */}
      <div className="admin-gold-banner rounded-3xl p-4 sm:p-5 space-y-3">
        <h3 className="text-xs font-black text-[#7A081A] uppercase tracking-wide flex items-center gap-1.5">
          <Sparkles size={14} className="text-[#A97718]" /> Palavra do Dia (Tela Inicial)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-extrabold text-[#7A081A] uppercase mb-1">
              Referência Bíblica
            </label>
            <input
              type="text"
              value={db.dailyWord.referencia}
              onChange={(e) => updateDailyWord({ referencia: e.target.value })}
              placeholder="Ex: Lucas 1, 38"
              className="admin-input w-full px-3 py-2 text-xs font-bold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-extrabold text-[#7A081A] uppercase mb-1">
              Versículo / Texto Bíblico
            </label>
            <input
              type="text"
              value={db.dailyWord.texto}
              onChange={(e) => updateDailyWord({ texto: e.target.value })}
              placeholder="Versículo do dia..."
              className="admin-input w-full px-3 py-2 text-xs font-semibold"
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-extrabold text-[#7A081A] uppercase mb-1">
            Breve Reflexão Pastoral
          </label>
          <textarea
            rows={2}
            value={db.dailyWord.reflexao}
            onChange={(e) => updateDailyWord({ reflexao: e.target.value })}
            placeholder="Reflexão breve exibida no card inicial..."
            className="admin-input w-full px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* Hero Image Selector */}
      <div className="admin-card rounded-3xl p-4 sm:p-5 space-y-3">
        <h3 className="text-xs font-black text-[#7A081A] uppercase tracking-wide">
          Foto Principal da Igreja Matriz (Banner da Tela Inicial)
        </h3>
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="w-full sm:w-56 aspect-[16/10] rounded-2xl overflow-hidden bg-[#FAF4EB] border border-[#C8102E]/20 shrink-0">
            <img
              src={db.settings.heroImageUrl || '/parish-photos/matriz-fachada-noite.jpg'}
              alt="Banner da Igreja Matriz"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 w-full space-y-2.5">
            <div>
              <label className="block text-[10px] font-extrabold text-[#6E625E] uppercase mb-1">
                Caminho ou URL da Imagem (`heroImageUrl`)
              </label>
              <input
                type="text"
                value={db.settings.heroImageUrl || ''}
                onChange={(e) => updateSettings({ heroImageUrl: e.target.value })}
                placeholder="/parish-photos/matriz-fachada-noite.jpg"
                className="admin-input w-full px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="admin-btn-secondary px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <FolderOpen size={14} /> Escolher do Acervo Local
              </button>
              <label className="admin-btn-primary px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer flex items-center gap-1.5">
                {uploadingHero ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Upload size={14} />
                )}
                {uploadingHero ? 'Enviando...' : 'Enviar Nova Foto'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleHeroUpload(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Institutional & PIX Fields */}
      <div className="admin-card rounded-3xl p-4 sm:p-5 space-y-4">
        <h3 className="text-xs font-black text-[#7A081A] uppercase tracking-wide">
          Dados Gerais, Contatos & Doações (PIX / Banco)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {settingsFields.map(([key, label, placeholder]) => (
            <div key={key} className={key === 'welcomeMessage' || key === 'address' ? 'md:col-span-2' : ''}>
              <label className="block text-[11px] font-bold text-[#6E625E] mb-1">
                {label}
              </label>
              <input
                type="text"
                value={(db.settings[key] as string) || ''}
                placeholder={placeholder}
                onChange={(e) => updateSettings({ [key]: e.target.value })}
                className="admin-input w-full px-3 py-2 text-xs font-semibold"
              />
            </div>
          ))}
        </div>

        <label className="mt-2 flex items-center gap-3 p-3.5 rounded-2xl bg-[#FFF6F7] border border-[#C8102E]/15 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(db.settings.requireIntentionApproval)}
            onChange={(e) => updateSettings({ requireIntentionApproval: e.target.checked })}
            className="w-4 h-4 accent-[#C8102E]"
          />
          <div className="text-xs">
            <p className="font-extrabold text-[#7A081A]">
              Exigir aprovação da secretaria antes de publicar Intenções de Oração
            </p>
            <p className="text-[#6E625E]">
              Quando ativado, pedidos enviados pelo app ficam ocultos até serem aprovados na aba Intenções.
            </p>
          </div>
        </label>
      </div>

      <PhotoPickerModal
        open={pickerOpen}
        pin={pin}
        title="Escolher Foto da Capa Inicial (Matriz)"
        currentUrl={db.settings.heroImageUrl}
        onClose={() => setPickerOpen(false)}
        onError={(msg) => onToast(msg, true)}
        onSelect={async (url) => {
          updateSettings({ heroImageUrl: url });
          try {
            const saved = await saveAdminParish(pin, {
              settings: { ...db.settings, heroImageUrl: url },
            });
            onDbChange(saved);
            onToast('Capa principal atualizada e publicada!');
          } catch (err) {
            onToast((err as Error).message || 'Erro ao salvar capa.', true);
          }
        }}
      />
    </div>
  );
}
