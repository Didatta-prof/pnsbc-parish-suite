import React, { useState } from 'react';
import {
  Edit2,
  Check,
  MapPin,
  Phone,
  Mail,
  Instagram,
  MessageCircle,
  Heart,
  Users,
  Clock,
  Server,
  ChevronRight,
} from 'lucide-react';
import { Tab } from '@shared/types';
import { PageHeader } from '../components/PageHeader';
import { ParishEmblem } from '../components/ParishEmblem';
import { useAppContext } from '../context/AppContext';
import { getApiBaseUrl, setCustomApiBaseUrl } from '../lib/api';
import { isPlaceholderPhone } from '../lib/schedule';
import { buildChurchDirectionsUrl } from '../lib/maps';

interface ProfileProps {
  onBack?: () => void;
  onNavigate?: (tab: Tab) => void;
}

export function Profile({ onBack, onNavigate }: ProfileProps) {
  const { parish, profile, updateProfile, refreshData } = useAppContext();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(profile);
  const [serverUrl, setServerUrl] = useState(() => getApiBaseUrl());
  const [savedServer, setSavedServer] = useState(false);
  const [showTechConfig, setShowTechConfig] = useState(false);

  const saveProfile = () => {
    updateProfile(form);
    setEditing(false);
  };

  const saveServer = async () => {
    setCustomApiBaseUrl(serverUrl);
    await refreshData();
    setSavedServer(true);
    setTimeout(() => setSavedServer(false), 2500);
  };

  const hasValidWhatsapp = !isPlaceholderPhone(parish.settings.whatsapp);
  const hasValidPhone = !isPlaceholderPhone(parish.settings.phone);
  const whatsappUrl = `https://wa.me/${parish.settings.whatsapp.replace(/\D/g, '')}`;
  const mapsUrl = buildChurchDirectionsUrl(parish.settings);
  const instagramHandle = parish.settings.instagram.replace(/^@/, '').trim();
  const instagramUrl = instagramHandle ? `https://instagram.com/${instagramHandle}` : '';

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader title="Perfil e Paróquia" subtitle={parish.settings.cityState} onBack={onBack} />

      <main className="max-w-7xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Coluna Esquerda: Card do Fiel + Atalhos */}
          <div className="lg:col-span-5 space-y-4">
            <div className="parish-card-crimson rounded-[26px] p-5 text-white">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <ParishEmblem className="w-14 h-14 flex-shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-lg font-extrabold leading-tight truncate">
                      {profile.name}
                    </h2>
                    <p className="text-xs text-gold-bright font-semibold mt-0.5 truncate">
                      {profile.community}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => (editing ? saveProfile() : setEditing(true))}
                  aria-label="Editar perfil"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center border border-white/25 shrink-0"
                >
                  {editing ? <Check size={17} /> : <Edit2 size={16} />}
                </button>
              </div>

              {editing && (
                <div className="mt-4 pt-4 border-t border-white/20 space-y-2.5">
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Seu nome"
                    className="w-full bg-white/15 border border-white/25 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white placeholder-white/60 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={form.community}
                    onChange={(e) => setForm({ ...form, community: e.target.value })}
                    placeholder="Sua comunidade ou pastoral"
                    className="w-full bg-white/15 border border-white/25 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white placeholder-white/60 focus:outline-none"
                  />
                  <button
                    onClick={saveProfile}
                    className="parish-btn-gold w-full py-2.5 rounded-xl font-bold text-xs"
                  >
                    Salvar Meus Dados
                  </button>
                </div>
              )}
            </div>

            {onNavigate && (
              <div className="parish-card rounded-[22px] overflow-hidden divide-y divide-primary/10">
                <button
                  onClick={() => onNavigate('intencoes')}
                  className="w-full p-4 flex items-center justify-between hover:bg-primary-soft/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[14px] parish-icon-medallion text-primary flex items-center justify-center">
                      <Heart size={18} strokeWidth={1.8} />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-sm text-stone-900">Intenções de Oração</p>
                      <p className="text-xs text-stone-500">Enviar ou ver pedidos da semana</p>
                    </div>
                  </div>
                  <ChevronRight size={17} className="text-primary/60" />
                </button>
                <button
                  onClick={() => onNavigate('pastorais')}
                  className="w-full p-4 flex items-center justify-between hover:bg-primary-soft/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[14px] parish-icon-medallion text-primary flex items-center justify-center">
                      <Users size={18} strokeWidth={1.8} />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-sm text-stone-900">Pastorais e Movimentos</p>
                      <p className="text-xs text-stone-500">EJC, GPC, Terço dos Homens, PASCOM</p>
                    </div>
                  </div>
                  <ChevronRight size={17} className="text-primary/60" />
                </button>
              </div>
            )}
          </div>

          {/* Coluna Direita: Contato Secretaria + Servidor de Atualização */}
          <div className="lg:col-span-7 space-y-4">
            <div className="parish-card rounded-[24px] p-5 space-y-3.5">
              <h3 className="font-extrabold text-xs text-primary uppercase tracking-[0.14em]">
                Contato e Secretaria Paroquial
              </h3>
              <div className="space-y-3 text-xs md:text-sm text-stone-700 font-medium">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-2.5 hover:text-primary transition-colors"
                >
                  <MapPin size={16} strokeWidth={2} className="text-primary flex-shrink-0 mt-0.5" />
                  <span className="underline-offset-2 hover:underline">{parish.settings.address}</span>
                </a>
                <p className="flex items-start gap-2.5">
                  <Clock size={16} strokeWidth={2} className="text-primary flex-shrink-0 mt-0.5" />
                  <span>{parish.settings.officeHours}</span>
                </p>
                {hasValidPhone && (
                  <a
                    href={`tel:${parish.settings.phone.replace(/\D/g, '')}`}
                    className="flex items-center gap-2.5 hover:text-primary transition-colors"
                  >
                    <Phone size={16} strokeWidth={2} className="text-primary flex-shrink-0" />
                    <span>{parish.settings.phone}</span>
                  </a>
                )}
                {parish.settings.email && (
                  <a
                    href={`mailto:${parish.settings.email}`}
                    className="flex items-center gap-2.5 hover:text-primary transition-colors"
                  >
                    <Mail size={16} strokeWidth={2} className="text-primary flex-shrink-0" />
                    <span>{parish.settings.email}</span>
                  </a>
                )}
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2.5 hover:text-primary transition-colors"
                  >
                    <Instagram size={16} strokeWidth={2} className="text-primary flex-shrink-0" />
                    <span>{parish.settings.instagram}</span>
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {hasValidWhatsapp ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3.5 px-4 rounded-2xl parish-btn-primary font-bold text-xs md:text-sm flex items-center justify-center gap-2"
                  >
                    <MessageCircle size={16} strokeWidth={2} /> WhatsApp da Paróquia
                  </a>
                ) : (
                  <a
                    href={`mailto:${parish.settings.email}`}
                    className="w-full py-3.5 px-4 rounded-2xl parish-btn-primary font-bold text-xs md:text-sm flex items-center justify-center gap-2"
                  >
                    <Mail size={16} strokeWidth={2} /> Enviar E-mail à Secretaria
                  </a>
                )}
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3.5 px-4 rounded-2xl bg-primary-soft text-primary border border-primary/20 font-bold text-xs md:text-sm flex items-center justify-center gap-2 hover:bg-primary/10 transition-colors"
                >
                  <MapPin size={16} strokeWidth={2} /> Como Chegar (Mapa)
                </a>
              </div>
            </div>

            <div className="px-2">
              <button
                type="button"
                onClick={() => setShowTechConfig((v) => !v)}
                className="w-full flex items-center justify-between text-[11px] font-semibold text-stone-400 hover:text-primary transition-colors py-1"
              >
                <span className="flex items-center gap-1.5">
                  <Server size={12} strokeWidth={1.8} />
                  App Paroquial v2.0 • Sincronização (Equipe)
                </span>
                <span>{showTechConfig ? 'Ocultar' : 'Configurar'}</span>
              </button>

              {showTechConfig && (
                <div className="mt-2 parish-card rounded-[20px] p-4 space-y-2.5">
                  <p className="text-xs text-stone-600">
                    Endereço do servidor da paróquia para sincronizar avisos, missas, fotos e agenda em tempo real.
                  </p>
                  <div className="flex gap-2.5">
                    <input
                      type="url"
                      value={serverUrl}
                      onChange={(e) => setServerUrl(e.target.value)}
                      placeholder="Ex: http://192.168.1.154:3000"
                      className="flex-1 bg-white border border-primary/15 rounded-xl px-3.5 py-2.5 text-xs md:text-sm font-medium text-stone-800 focus:outline-none focus:border-primary"
                    />
                    <button
                      onClick={saveServer}
                      className="px-5 py-2.5 rounded-xl parish-btn-primary text-xs font-bold"
                    >
                      {savedServer ? 'OK!' : 'Salvar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
