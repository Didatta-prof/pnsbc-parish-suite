import React, { useMemo, useState } from 'react';
import {
  Heart,
  HeartPulse,
  Home,
  Sparkles,
  Cross,
  Flame,
  Send,
  CheckCircle2,
  Calendar,
  UserCheck,
  EyeOff,
  Minus,
  Plus,
} from 'lucide-react';
import { format, addDays } from 'date-fns';
import { IntencaoItem } from '@shared/types';
import { PageHeader } from '../components/PageHeader';
import { ParishMessageModal } from '../components/ParishMessageModal';
import { DetailSheet } from '../components/DetailSheet';
import { RealisticCandle } from '../components/RealisticCandle';
import { useAppContext } from '../context/AppContext';

const CATEGORY_OPTIONS: Array<{
  value: IntencaoItem['tipo'];
  label: string;
  starter: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}> = [
  {
    value: 'Ação de Graças',
    label: 'Graças',
    starter: 'Em ação de graças pelas bênçãos recebidas e pela vida de ',
    Icon: Sparkles,
  },
  {
    value: 'Saúde',
    label: 'Saúde',
    starter: 'Pela saúde, força e recuperação de ',
    Icon: HeartPulse,
  },
  {
    value: 'Família',
    label: 'Família',
    starter: 'Pela paz, união e proteção da minha família.',
    Icon: Home,
  },
  {
    value: 'Falecimento',
    label: 'Falecido',
    starter: 'Pelo descanso eterno e consolo dos familiares de ',
    Icon: Cross,
  },
  {
    value: 'Geral',
    label: 'Geral',
    starter: 'Pedindo luz, paz e amparo de Deus para ',
    Icon: Heart,
  },
];

const DURATION_PRESETS = [1, 7, 15, 30] as const;

const POST_SUBMIT_ENCOURAGEMENTS: Record<IntencaoItem['tipo'], string[]> = {
  'Ação de Graças': [
    'Sua vela foi acesa! Que a gratidão multiplique as bênçãos em sua vida.',
    'Oração acolhida! Toda a paróquia se une ao seu agradecimento a Deus.',
  ],
  Saúde: [
    'Sua vela foi acesa! Rezamos juntos pela cura, alívio e fortaleza.',
    'Pedido confiado às orações da igreja! Que Nossa Senhora cubra com seu manto.',
  ],
  Família: [
    'Sua vela foi acesa! Que a Sagrada Família guarde o seu lar em paz.',
    'Oração acolhida! Nossa comunidade reza pela união e proteção da sua família.',
  ],
  Falecimento: [
    'Sua vela foi acesa em esperança! Rezamos pelo descanso eterno e consolo.',
    'Unimo-nos em oração pela alma querida, confiando-a à misericórdia de Deus.',
  ],
  Geral: [
    'Sua vela foi acesa! "Pedi e recebereis" (Mt 7,7). Você não ora sozinho.',
    'Intenção acolhida! A luz desta vela permanece acesa em oração por você.',
  ],
};

function getTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function Intentions({ onBack }: { onBack?: () => void }) {
  const { parish, addIntention, profile } = useAppContext();
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<IntencaoItem['tipo']>('Ação de Graças');
  const [mostrarNome, setMostrarNome] = useState(true);
  const [solicitante, setSolicitante] = useState(
    profile.name === 'Fiel da Paróquia' ? '' : profile.name
  );
  const [duracaoDias, setDuracaoDias] = useState<number>(7);
  const [sending, setSending] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [igniteKey, setIgniteKey] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedIntention, setSelectedIntention] = useState<IntencaoItem | null>(null);

  const todayYmd = getTodayYmd();

  const activeIntentions = useMemo(() => {
    return parish.intencoes.filter((item) => !item.fim || item.fim >= todayYmd);
  }, [parish.intencoes, todayYmd]);

  const candleLit = activeIntentions.length > 0;

  const endDatePreview = useMemo(() => {
    return format(addDays(new Date(), duracaoDias), 'dd/MM/yyyy');
  }, [duracaoDias]);

  const stepDuration = (delta: number) => {
    setDuracaoDias((prev) => Math.min(30, Math.max(1, prev + delta)));
  };

  const handleSelectCategory = (opt: (typeof CATEGORY_OPTIONS)[number], fillStarter = false) => {
    setTipo(opt.value);
    if (fillStarter) {
      setTexto((prev) => (prev.trim() ? prev : opt.starter));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!texto.trim() || sending) return;
    setSending(true);
    try {
      const chosenType = tipo;
      await addIntention(
        texto.trim(),
        chosenType,
        mostrarNome ? solicitante.trim() : 'Anônimo',
        {
          anonimo: !mostrarNome,
          duracaoDias,
        }
      );
      setTexto('');
      setIgniteKey((k) => k + 1);
      const messages = POST_SUBMIT_ENCOURAGEMENTS[chosenType] || POST_SUBMIT_ENCOURAGEMENTS.Geral;
      const picked = messages[Math.floor(Math.random() * messages.length)];
      setSentMessage(
        parish.settings.requireIntentionApproval
          ? `${picked} (Aguardando liberação da secretaria.)`
          : picked
      );
      setShowCreate(false);
      setTimeout(() => setSentMessage(null), 7000);
    } finally {
      setSending(false);
    }
  };

  const formatShort = (dateStr: string) => {
    try {
      const d = new Date(`${dateStr}T12:00:00`);
      return isNaN(d.getTime()) ? dateStr : format(d, 'dd/MM');
    } catch {
      return dateStr;
    }
  };

  if (showCreate) {
    return (
      <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
        <PageHeader title="Nova Intenção" onBack={() => setShowCreate(false)} />

        <main className="max-w-xl mx-auto w-full flex-1 px-4 pt-3 pb-6 md:px-6 space-y-4">
            <form
              onSubmit={handleSubmit}
              className="parish-card parish-frame-gold rounded-[26px] p-4 sm:p-5 space-y-4"
            >
              {/* Botões grandes com ícones de categoria */}
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-2">
                {CATEGORY_OPTIONS.map((opt) => {
                  const active = tipo === opt.value;
                  const Icon = opt.Icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectCategory(opt, false)}
                      className={`min-h-[64px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 border transition-all ${
                        active
                          ? 'parish-btn-primary border-transparent shadow-md'
                          : 'bg-white text-stone-800 border-primary/20 hover:border-primary/45'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          active ? 'bg-white/20 text-white' : 'parish-icon-medallion text-primary'
                        }`}
                      >
                        <Icon size={18} strokeWidth={2.2} />
                      </div>
                      <span className="text-xs font-extrabold leading-none">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Botões pré-prontos de incentivo rápido */}
              <button
                type="button"
                onClick={() => {
                  const current =
                    CATEGORY_OPTIONS.find((c) => c.value === tipo) || CATEGORY_OPTIONS[0];
                  setTexto(current.starter);
                }}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100/80 border border-gold/45 text-stone-800 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles size={18} className="text-gold-deep flex-shrink-0" />
                Usar frase de incentivo ({CATEGORY_OPTIONS.find((c) => c.value === tipo)?.label})
              </button>

              {/* Campo grande e legível para digitar a intenção */}
              <textarea
                rows={4}
                placeholder="Escreva aqui o seu pedido de oração..."
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                className="w-full bg-white border-2 border-primary/20 rounded-2xl p-3.5 text-base font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-primary resize-none"
              />

              {/* Dois botões grandes: Mostrar meu nome ou Deixar anônimo */}
              <div
                className="grid grid-cols-2 gap-2.5"
                role="group"
                aria-label="Escolha de exibição do nome"
              >
                <button
                  type="button"
                  aria-pressed={mostrarNome}
                  onClick={() => setMostrarNome(true)}
                  className={`min-h-[54px] px-3 py-2.5 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 border transition-all ${
                    mostrarNome
                      ? 'parish-btn-primary border-transparent shadow-sm'
                      : 'bg-white text-stone-800 border-primary/20 hover:border-primary/45'
                  }`}
                >
                  <UserCheck size={20} strokeWidth={2.2} />
                  Mostrar nome
                </button>
                <button
                  type="button"
                  aria-pressed={!mostrarNome}
                  onClick={() => setMostrarNome(false)}
                  className={`min-h-[54px] px-3 py-2.5 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 border transition-all ${
                    !mostrarNome
                      ? 'parish-btn-primary border-transparent shadow-sm'
                      : 'bg-white text-stone-800 border-primary/20 hover:border-primary/45'
                  }`}
                >
                  <EyeOff size={20} strokeWidth={2.2} />
                  Anônimo
                </button>
              </div>

              {mostrarNome && (
                <input
                  type="text"
                  placeholder="Digite seu nome"
                  value={solicitante}
                  onChange={(e) => setSolicitante(e.target.value)}
                  className="w-full min-h-[50px] bg-white border-2 border-primary/20 rounded-2xl px-4 py-2.5 text-base font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-primary"
                />
              )}

              {/* Duração até 30 dias com botões grandes e stepper - / + */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-4 gap-2">
                  {DURATION_PRESETS.map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDuracaoDias(days)}
                      className={`min-h-[48px] rounded-2xl text-sm font-extrabold border transition-all ${
                        duracaoDias === days
                          ? 'bg-primary text-white border-primary shadow-sm'
                          : 'bg-white text-stone-800 border-primary/20 hover:border-primary/45'
                      }`}
                    >
                      {days}d
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 bg-white border border-primary/20 rounded-2xl p-1.5">
                  <button
                    type="button"
                    onClick={() => stepDuration(-1)}
                    disabled={duracaoDias <= 1}
                    aria-label="Diminuir dias"
                    className="w-12 h-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
                  >
                    <Minus size={22} strokeWidth={2.5} />
                  </button>
                  <div className="text-center">
                    <span className="block text-base font-extrabold text-stone-900">
                      {duracaoDias} {duracaoDias === 1 ? 'dia' : 'dias'}
                    </span>
                    <span className="block text-xs font-semibold text-stone-500">
                      Até {endDatePreview}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => stepDuration(1)}
                    disabled={duracaoDias >= 30}
                    aria-label="Aumentar dias"
                    className="w-12 h-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
                  >
                    <Plus size={22} strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={!texto.trim() || sending}
                className="w-full min-h-[58px] py-3.5 rounded-2xl parish-btn-primary font-extrabold text-base flex items-center justify-center gap-2.5 disabled:opacity-50"
              >
                {sending ? <Flame size={20} className="animate-pulse" /> : <Send size={20} />}
                {sending ? 'Acendendo...' : 'Acender Vela e Enviar'}
              </button>
            </form>
        </main>
        <ParishMessageModal
          open={Boolean(sentMessage)}
          onClose={() => setSentMessage(null)}
          eyebrow="Intenção de Oração"
          title="Vela Acesa em Oração"
          message={sentMessage || ''}
          actionLabel="Amém"
        />
      </div>
    );
  }

  const selectedCat = selectedIntention
    ? CATEGORY_OPTIONS.find((c) => c.value === selectedIntention.tipo)
    : undefined;
  const SelectedCatIcon = selectedCat?.Icon || Heart;
  const selectedAuthor =
    selectedIntention && (selectedIntention.anonimo || !selectedIntention.solicitante)
      ? 'Anônimo'
      : selectedIntention?.solicitante;

  return (
    <div className="h-[100dvh] overflow-hidden bg-transparent flex flex-col">
      <PageHeader
        title="Intenções"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 border border-white/25 transition-all"
          >
            <Plus size={15} strokeWidth={2.5} />
            Nova
          </button>
        }
      />

      <main className="max-w-5xl mx-auto w-full flex-1 min-h-0 flex flex-col px-4 pt-2 md:px-6 lg:px-8 gap-3 overflow-hidden">
        <div className="flex-shrink-0 space-y-2.5">
          <RealisticCandle
            lit={candleLit}
            activeCount={activeIntentions.length}
            igniteKey={igniteKey}
          />

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl parish-btn-primary font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
          >
            <Flame size={18} />
            Criar minha intenção
          </button>
        </div>

        <ParishMessageModal
          open={Boolean(sentMessage)}
          onClose={() => setSentMessage(null)}
          eyebrow="Intenção de Oração"
          title="Vela Acesa em Oração"
          message={sentMessage || ''}
          actionLabel="Amém"
        />

        <div className="flex-1 min-h-0 overflow-y-auto pb-28 md:pb-8">
          {activeIntentions.length === 0 ? (
            <div className="parish-card rounded-[24px] p-8 text-center">
              <Flame size={30} className="mx-auto text-primary/40 mb-2" />
              <p className="text-sm font-semibold text-stone-700">
                Nenhuma intenção ativa no momento
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeIntentions.map((item) => {
                const cat = CATEGORY_OPTIONS.find((c) => c.value === item.tipo);
                const CatIcon = cat?.Icon || Heart;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedIntention(item)}
                    className="parish-card rounded-[20px] p-4 flex flex-col items-center text-center gap-2 hover:border-primary/40 active:scale-[0.99] transition-all w-full"
                  >
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary-soft text-primary">
                      <CatIcon size={12} strokeWidth={2.2} />
                      {item.tipo}
                    </span>
                    <p className="text-[13px] font-normal text-stone-700 leading-relaxed text-justify [text-align-last:center] line-clamp-2 break-words w-full">
                      {item.texto}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <DetailSheet
        open={Boolean(selectedIntention)}
        onClose={() => setSelectedIntention(null)}
        title="Intenção de Oração"
        badge={
          selectedIntention && (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-primary-soft text-primary">
              <SelectedCatIcon size={13} strokeWidth={2.2} />
              {selectedIntention.tipo}
            </span>
          )
        }
        meta={
          selectedIntention && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-stone-500">
              <span>Por: {selectedAuthor}</span>
              <span className="inline-flex items-center gap-1">
                <Calendar size={13} className="text-primary/75" />
                {formatShort(selectedIntention.inicio)} – {formatShort(selectedIntention.fim)}
              </span>
            </div>
          )
        }
      >
        {selectedIntention && (
          <p className="text-sm sm:text-base text-stone-800 leading-relaxed text-justify">
            {selectedIntention.texto}
          </p>
        )}
      </DetailSheet>
    </div>
  );
}
