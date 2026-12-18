import React, { useState, useEffect, useRef } from 'react';
import {
  Church,
  Radio,
  Calendar,
  Bell,
  Heart,
  Image as ImageIcon,
  BookOpen,
  Users,
  Settings,
  Save,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ExternalLink,
  Loader2,
  ClipboardList,
  CircleDot,
} from 'lucide-react';
import type { ParishDatabase } from '@shared/types';
import { ParishEmblem } from '../src/components/ParishEmblem';
import { isPlaceholderBank, isPlaceholderPhone } from '../src/lib/schedule';
import { fetchAdminParish, loginAdmin, saveAdminParish } from './components/api';
import { TransmissoesSection } from './components/TransmissoesSection';
import { GaleriaSection } from './components/GaleriaSection';
import { ConfigSection } from './components/ConfigSection';
import { InscricoesSection } from './components/InscricoesSection';
import { BingoSection } from './components/BingoSection';
import {
  MissasSection,
  AvisosSection,
  EventosSection,
  IntencoesSection,
  CatequeseSection,
  PastoraisSection,
} from './components/ParishCollections';

type Section =
  | 'missas'
  | 'transmissoes'
  | 'avisos'
  | 'eventos'
  | 'intencoes'
  | 'galeria'
  | 'catequese'
  | 'pastorais'
  | 'inscricoes'
  | 'bingo'
  | 'config';

const PIN_STORAGE_KEY = 'pnsbc_admin_pin';

export function AdminApp() {
  const [pin, setPin] = useState<string>(() => localStorage.getItem(PIN_STORAGE_KEY) || '');
  const [pinInput, setPinInput] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [db, setDb] = useState<ParishDatabase | null>(null);
  const [section, setSection] = useState<Section>('missas');
  const [savingAll, setSavingAll] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string, isError = false) => {
    setToast({ msg, isError });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  };

  const loadAdminDb = async (adminPin: string) => {
    try {
      const data = await fetchAdminParish(adminPin);
      setDb(data);
      setAuthenticated(true);
      localStorage.setItem(PIN_STORAGE_KEY, adminPin);
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    if (pin) {
      loadAdminDb(pin);
    }
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = pinInput.trim();
    if (!candidate) {
      setAuthError('Informe a senha administrativa.');
      return;
    }
    setLoggingIn(true);
    setAuthError('');
    try {
      const valid = await loginAdmin(candidate);
      if (!valid) {
        setAuthError('Senha incorreta. Tente novamente.');
        return;
      }
      const ok = await loadAdminDb(candidate);
      if (ok) {
        setPin(candidate);
      } else {
        setAuthError('Não foi possível carregar os dados da paróquia.');
      }
    } catch {
      setAuthError('Erro de conexão com o servidor.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(PIN_STORAGE_KEY);
    setPin('');
    setAuthenticated(false);
    setDb(null);
  };

  const saveAll = async (nextDb: ParishDatabase) => {
    setSavingAll(true);
    try {
      // Omit streams from bulk payload so server-persisted overrides/manual streams are never overwritten
      const { streams: _streams, ...bulkPayload } = nextDb;
      const saved = await saveAdminParish(pin, bulkPayload);
      setDb(saved);
      showToast('Todas as alterações foram salvas e publicadas no app!');
    } catch (err) {
      showToast((err as Error).message || 'Erro ao salvar alterações.', true);
    } finally {
      setSavingAll(false);
    }
  };

  if (!authenticated || !db) {
    return (
      <div className="min-h-screen admin-login-bg flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="admin-panel w-full max-w-sm rounded-[30px] p-8 text-center space-y-5"
        >
          <div className="w-20 h-20 rounded-full mx-auto bg-gradient-to-br from-[#C8102E] to-[#7A081A] p-2 shadow-lg ring-2 ring-[#D4A034]/60 flex items-center justify-center">
            <ParishEmblem className="w-16 h-16" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#7A081A]">Painel da Paróquia</h1>
            <p className="text-xs text-[#6E625E] mt-1 font-medium">
              Paróquia Nossa Senhora do Bom Conselho • Princesa Isabel - PB
            </p>
          </div>
          <div className="text-left">
            <label className="text-xs font-extrabold text-[#7A081A] flex items-center gap-1.5 mb-1.5">
              <Lock size={13} /> Senha de Acesso Administrativo
            </label>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Digite a senha (padrão: pnsbc2026)"
              className="admin-input w-full px-4 py-3 text-sm font-semibold"
              autoFocus
            />
            {authError && (
              <p className="text-xs text-[#C8102E] font-bold mt-2">{authError}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={loggingIn}
            className="admin-btn-primary w-full py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2"
          >
            {loggingIn && <Loader2 size={16} className="animate-spin" />}
            {loggingIn ? 'Verificando...' : 'Entrar no Painel'}
          </button>
        </form>
      </div>
    );
  }

  const navItems: {
    id: Section;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
    count?: number;
  }[] = [
    { id: 'missas', label: 'Missas', icon: Church, count: db.missas.length },
    { id: 'transmissoes', label: 'Lives & Agenda YT', icon: Radio },
    { id: 'avisos', label: 'Avisos', icon: Bell, count: db.avisos.length },
    { id: 'eventos', label: 'Eventos', icon: Calendar, count: db.eventos.length },
    { id: 'intencoes', label: 'Intenções', icon: Heart, count: db.intencoes.length },
    { id: 'galeria', label: 'Galeria & Fotos', icon: ImageIcon, count: db.galeria.length },
    { id: 'catequese', label: 'Catequese', icon: BookOpen, count: db.catequese.length },
    { id: 'pastorais', label: 'Pastorais', icon: Users, count: db.pastorais.length },
    {
      id: 'inscricoes',
      label: 'Inscrições',
      icon: ClipboardList,
      count: (db.inscricoes || []).length,
    },
    {
      id: 'bingo',
      label: 'Bingo ao Vivo',
      icon: CircleDot,
      count: db.bingo?.active ? db.bingo.calledNumbers.length : undefined,
    },
    { id: 'config', label: 'Dados, Capa & PIX', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="admin-topbar text-white px-4 sm:px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ParishEmblem className="w-10 h-10 shrink-0" />
            <div>
              <h1 className="font-black text-sm sm:text-base leading-tight tracking-tight">
                Painel Administrativo • PNSBC
              </h1>
              <p className="text-[11px] text-[#FBE9BC] font-medium">
                Alterações persistidas em tempo real no aplicativo da Paróquia
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink size={14} /> Ver App
            </a>
            <button
              type="button"
              onClick={() => saveAll(db)}
              disabled={savingAll}
              className="admin-btn-gold px-4 py-2 rounded-xl font-black text-xs flex items-center gap-1.5"
            >
              {savingAll ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              {savingAll ? 'Salvando...' : 'Salvar Tudo'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Sair do painel"
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-black border ${
            toast.isError
              ? 'bg-[#7A081A] text-white border-[#F4CC6A]/50'
              : 'bg-emerald-700 text-white border-emerald-400/50'
          }`}
        >
          {toast.isError ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          {toast.msg}
        </div>
      )}

      {/* Workspace */}
      <div className="max-w-7xl w-full mx-auto flex-1 p-4 sm:p-6 flex flex-col lg:flex-row gap-6">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0">
          <div className="admin-sidebar rounded-3xl p-2.5 flex lg:flex-col gap-1.5 overflow-x-auto lg:sticky lg:top-24">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`admin-nav-btn flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold whitespace-nowrap ${
                    active ? 'admin-nav-btn-active' : 'text-[#560512]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={16} />
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-[#C8102E]/10 text-[#7A081A]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Editor */}
        <main className="flex-1 min-w-0 admin-panel rounded-3xl p-4 sm:p-6">
          {(() => {
            const pending: string[] = [];
            if (!db.settings.pastorName || db.settings.pastorName.includes('Pe. Pároco')) {
              pending.push('Nome do Pároco');
            }
            if (isPlaceholderPhone(db.settings.whatsapp)) {
              pending.push('WhatsApp da Secretaria');
            }
            if (!db.settings.pixKey?.trim()) {
              pending.push('Chave PIX');
            }
            if (isPlaceholderBank(db.settings.bankAgency, db.settings.bankAccount)) {
              pending.push('Agência e Conta Bancária (opcional)');
            }
            if (pending.length === 0) return null;
            return (
              <div className="mb-5 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-amber-950">
                  <p className="font-black uppercase tracking-wide text-[11px] text-amber-900">
                    Checklist antes de apresentar ao Padre
                  </p>
                  <p className="mt-0.5 font-medium">
                    Ainda há dados de exemplo em: <strong>{pending.join(', ')}</strong>.
                  </p>
                </div>
                {section !== 'config' && (
                  <button
                    type="button"
                    onClick={() => setSection('config')}
                    className="px-3.5 py-2 rounded-xl bg-amber-900 text-white text-xs font-bold hover:bg-amber-800 transition-colors"
                  >
                    Preencher agora →
                  </button>
                )}
              </div>
            );
          })()}

          {section === 'missas' && (
            <MissasSection
              pin={pin}
              items={db.missas}
              onChange={(missas) => setDb({ ...db, missas })}
              onToast={showToast}
            />
          )}

          {section === 'transmissoes' && (
            <TransmissoesSection
              pin={pin}
              youtubeChannelId={db.settings.youtubeChannelId}
              dbStreams={db.streams || []}
              onStreamsChange={(streams) =>
                setDb((prev) => (prev ? { ...prev, streams } : prev))
              }
              onToast={showToast}
            />
          )}

          {section === 'avisos' && (
            <AvisosSection
              pin={pin}
              items={db.avisos}
              onChange={(avisos) => setDb({ ...db, avisos })}
              onToast={showToast}
            />
          )}

          {section === 'eventos' && (
            <EventosSection
              pin={pin}
              items={db.eventos}
              onChange={(eventos) => setDb({ ...db, eventos })}
              onToast={showToast}
            />
          )}

          {section === 'intencoes' && (
            <IntencoesSection
              pin={pin}
              items={db.intencoes}
              settings={db.settings}
              onChange={(intencoes) => setDb({ ...db, intencoes })}
              onToast={showToast}
            />
          )}

          {section === 'galeria' && (
            <GaleriaSection
              pin={pin}
              albums={db.galeria}
              onAlbumsChange={(galeria) => setDb({ ...db, galeria })}
              onToast={showToast}
            />
          )}

          {section === 'catequese' && (
            <CatequeseSection
              pin={pin}
              items={db.catequese}
              onChange={(catequese) => setDb({ ...db, catequese })}
              onToast={showToast}
            />
          )}

          {section === 'pastorais' && (
            <PastoraisSection
              pin={pin}
              items={db.pastorais}
              onChange={(pastorais) => setDb({ ...db, pastorais })}
              onToast={showToast}
            />
          )}

          {section === 'bingo' && (
            <BingoSection
              pin={pin}
              bingo={db.bingo}
              onChange={(bingo) => setDb((prev) => (prev ? { ...prev, bingo } : prev))}
              onToast={showToast}
            />
          )}

          {section === 'inscricoes' && (
            <InscricoesSection
              pin={pin}
              items={db.inscricoes || []}
              settings={db.settings}
              onChange={(inscricoes) => setDb({ ...db, inscricoes })}
              onToast={showToast}
            />
          )}

          {section === 'config' && (
            <ConfigSection
              pin={pin}
              db={db}
              onDbChange={(next) => setDb(next)}
              onToast={showToast}
            />
          )}
        </main>
      </div>
    </div>
  );
}
