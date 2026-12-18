import React, { useState, useMemo } from 'react';
import {
  RefreshCw,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  X,
} from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { PageHeader } from '../components/PageHeader';
import { ParishMessageModal } from '../components/ParishMessageModal';
import { TextAudioPlayer } from '../components/TextAudioPlayer';
import { cn } from '../lib/utils';
import {
  buildOrganicRosaryGeometry,
  buildPrayedChainPath,
  getRosaryStepInfo,
  getStepForDecade,
  getStepForLoopBead,
  getStepForTailBead,
  INITIAL_ROSARY_STEPS,
  RosaryPrayerType,
  TOTAL_ROSARY_STEPS,
} from '../lib/rosaryGeometry';
import nossaSenhoraAltarImg from '../assets/nossa-senhora-altar.jpg';

type Mystery = 'Gozosos' | 'Dolorosos' | 'Gloriosos' | 'Luminosos';

const mysteriesList: Record<Mystery, { title: string; text: string }[]> = {
  Gozosos: [
    { title: '1º Mistério Gozoso', text: 'A Anunciação do Anjo Gabriel a Maria.' },
    { title: '2º Mistério Gozoso', text: 'A Visitação de Maria a sua prima Santa Isabel.' },
    { title: '3º Mistério Gozoso', text: 'O Nascimento de Jesus em Belém.' },
    { title: '4º Mistério Gozoso', text: 'A Apresentação do Menino Jesus no Templo.' },
    { title: '5º Mistério Gozoso', text: 'A Perda e o Encontro de Jesus no Templo.' },
  ],
  Dolorosos: [
    { title: '1º Mistério Doloroso', text: 'A Agonia de Jesus no Horto das Oliveiras.' },
    { title: '2º Mistério Doloroso', text: 'A Flagelação de Jesus atado à coluna.' },
    { title: '3º Mistério Doloroso', text: 'A Coroação de Espinhos.' },
    { title: '4º Mistério Doloroso', text: 'Jesus carregando a Cruz até o Calvário.' },
    { title: '5º Mistério Doloroso', text: 'A Crucifixão e Morte de Nosso Senhor Jesus Cristo.' },
  ],
  Gloriosos: [
    { title: '1º Mistério Glorioso', text: 'A Ressurreição de Nosso Senhor Jesus Cristo.' },
    { title: '2º Mistério Glorioso', text: 'A Ascensão de Jesus ao Céu.' },
    { title: '3º Mistério Glorioso', text: 'A Vinda do Espírito Santo sobre Maria e os Apóstolos.' },
    { title: '4º Mistério Glorioso', text: 'A Assunção de Nossa Senhora ao Céu.' },
    { title: '5º Mistério Glorioso', text: 'A Coroação de Maria como Rainha do Céu e da Terra.' },
  ],
  Luminosos: [
    { title: '1º Mistério Luminoso', text: 'O Batismo de Jesus no Rio Jordão.' },
    { title: '2º Mistério Luminoso', text: 'A autorrevelação de Jesus nas Bodas de Caná.' },
    { title: '3º Mistério Luminoso', text: 'O Anúncio do Reino de Deus e o convite à conversão.' },
    { title: '4º Mistério Luminoso', text: 'A Transfiguração de Jesus no Monte Tabor.' },
    { title: '5º Mistério Luminoso', text: 'A Instituição da Eucaristia.' },
  ],
};

const SINAL_DA_CRUZ_TEXT =
  'Pelo sinal da Santa Cruz, livrai-nos, Deus, Nosso Senhor, dos nossos inimigos. Em nome do Pai, e do Filho e do Espírito Santo. Amém.';

const OFERECIMENTO_TEXT =
  'Divino Jesus, nós Vos oferecemos este Terço que vamos rezar, meditando nos mistérios da nossa Redenção. Concedei-nos, por intercessão da Virgem Maria, Mãe de Deus e nossa Mãe, as virtudes que nos são necessárias para bem rezá-lo e a graça de ganharmos as indulgências desta santa devoção.';

const CREIO_TEXT =
  'Creio em Deus Pai todo-poderoso, criador do céu e da terra; e em Jesus Cristo, seu único Filho, nosso Senhor; que foi concebido pelo poder do Espírito Santo; nasceu da Virgem Maria, padeceu sob Pôncio Pilatos, foi crucificado, morto e sepultado. Desceu à mansão dos mortos; ressuscitou ao terceiro dia; subiu aos céus, está sentado à direita de Deus Pai todo-poderoso, donde há de vir a julgar os vivos e os mortos. Creio no Espírito Santo, na santa Igreja Católica, na comunhão dos santos, na remissão dos pecados, na ressurreição da carne, na vida eterna. Amém.';

const PAI_NOSSO_TEXT =
  'Pai nosso que estais nos céus, santificado seja o vosso nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu. O pão nosso de cada dia nos dai hoje; perdoai-nos as nossas ofensas, assim como nós perdoamos a quem nos tem ofendido; e não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.';

const AVE_MARIA_TEXT =
  'Ave Maria, cheia de graça, o Senhor é convosco, bendita sois vós entre as mulheres e bendito é o fruto do vosso ventre, Jesus. Santa Maria, Mãe de Deus, rogai por nós pecadores, agora e na hora de nossa morte. Amém.';

const GLORIA_TEXT =
  'Glória ao Pai, e ao Filho e ao Espírito Santo. Como era no princípio, agora e sempre. Amém.';

const SALVE_RAINHA_TEXT =
  'Salve, Rainha, Mãe de misericórdia, vida, doçura e esperança nossa, salve! A vós bradamos, os degredados filhos de Eva; a vós suspiramos, gemendo e chorando neste vale de lágrimas. Eia, pois, advogada nossa, esses vossos olhos misericordiosos a nós volvei; e depois deste desterro mostrai-nos Jesus, bendito fruto do vosso ventre, ó clemente, ó piedosa, ó doce sempre Virgem Maria. Rogai por nós, Santa Mãe de Deus, para que sejamos dignos das promessas de Cristo. Amém.';

const PRAYER_TEXTS: Record<RosaryPrayerType, string> = {
  sinal_cruz: SINAL_DA_CRUZ_TEXT,
  oferecimento: OFERECIMENTO_TEXT,
  creio: CREIO_TEXT,
  pai_nosso: PAI_NOSSO_TEXT,
  ave_maria: AVE_MARIA_TEXT,
  gloria: GLORIA_TEXT,
  salve_rainha: SALVE_RAINHA_TEXT,
};

function getMysteryOfToday(): Mystery {
  const day = new Date().getDay();
  if (day === 1 || day === 6) return 'Gozosos';
  if (day === 2 || day === 5) return 'Dolorosos';
  if (day === 4) return 'Luminosos';
  return 'Gloriosos';
}

export function Rosary({ onBack }: { onBack?: () => void }) {
  const [activeMystery, setActiveMystery] = useState<Mystery>(() => getMysteryOfToday());
  const [step, setStep] = useState(0); // 0..2: Crucifixo, 3..6: Cauda, 7: Glória da Cauda, 8..67: 5 dezenas (Pai Nosso + 10 Ave Marias + Glória), 68: Salve Rainha
  const [completedToast, setCompletedToast] = useState(false);
  const [showPrayers, setShowPrayers] = useState(false);
  const [showCurrentPrayerSheet, setShowCurrentPrayerSheet] = useState(false);

  const {
    beads,
    chainPathD,
    tailPathD,
    tailBeads,
    tailSamples,
    entremeio,
    crucifix,
    samples,
    startSampleIndex,
  } = useMemo(() => buildOrganicRosaryGeometry(), []);

  const stepInfo = useMemo(() => getRosaryStepInfo(step), [step]);

  const prayedTailPathD = useMemo(() => {
    if (stepInfo.phase === 'crucifix') return '';
    if (stepInfo.tailBeadIndex !== null) {
      const endIdx = tailBeads[stepInfo.tailBeadIndex]?.sampleIndex ?? 0;
      return buildPrayedChainPath(tailSamples, 0, endIdx);
    }
    return buildPrayedChainPath(tailSamples, 0, tailSamples.length - 1);
  }, [stepInfo.phase, stepInfo.tailBeadIndex, tailBeads, tailSamples]);

  const prayedChainPathD = useMemo(() => {
    if (stepInfo.phase === 'closing') {
      return buildPrayedChainPath(samples, startSampleIndex, samples.length - 1);
    }
    if (stepInfo.loopBeadIndex !== null) {
      return buildPrayedChainPath(
        samples,
        startSampleIndex,
        beads[stepInfo.loopBeadIndex]?.sampleIndex ?? startSampleIndex
      );
    }
    if (stepInfo.prayedLoopBeadCount > 0) {
      return buildPrayedChainPath(
        samples,
        startSampleIndex,
        beads[stepInfo.prayedLoopBeadCount - 1]?.sampleIndex ?? startSampleIndex
      );
    }
    return '';
  }, [samples, startSampleIndex, beads, stepInfo.phase, stepInfo.loopBeadIndex, stepInfo.prayedLoopBeadCount]);

  const vibrate = async (heavy = false) => {
    try {
      await Haptics.impact({ style: heavy ? ImpactStyle.Medium : ImpactStyle.Light });
    } catch {
      // Web fallback
    }
  };

  const handleNextBead = () => {
    const isEndOfSection =
      step === INITIAL_ROSARY_STEPS - 1 ||
      stepInfo.beadInDecade === 11 ||
      step === TOTAL_ROSARY_STEPS - 1;
    vibrate(isEndOfSection);
    if (step < TOTAL_ROSARY_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      setCompletedToast(true);
      setStep(0);
    }
  };

  const handlePrevBead = () => {
    vibrate();
    if (step > 0) setStep((s) => s - 1);
  };

  const handleReset = () => {
    vibrate();
    setStep(0);
    setCompletedToast(false);
  };

  const currentMysteryInfo =
    stepInfo.decade !== null ? mysteriesList[activeMystery][stepInfo.decade] : null;
  const isPaiNosso = stepInfo.isPaiNosso;
  const currentPrayerLabel = stepInfo.prayerLabel;
  const currentPrayerText = PRAYER_TEXTS[stepInfo.prayerType];
  const isCrucifixActive = stepInfo.phase === 'crucifix';
  const isEntremeioActive = stepInfo.phase === 'tail_gloria' || stepInfo.phase === 'closing';
  const prayerBadgeClass = isPaiNosso
    ? 'bg-[#FFF3C4] text-[#8A5404] border border-[#E6B840]'
    : stepInfo.prayerType === 'creio' ||
        stepInfo.prayerType === 'sinal_cruz' ||
        stepInfo.prayerType === 'oferecimento'
      ? 'bg-stone-800 text-[#FFE885] border border-[#D48810]'
      : stepInfo.prayerType === 'gloria' || stepInfo.prayerType === 'salve_rainha'
        ? 'bg-[#FFF3C4] text-[#8A5404] border border-[#D48810]'
        : 'bg-primary text-white';

  return (
    <div className="pb-24 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader
        title="Santo Terço"
        subtitle={`Mistérios ${activeMystery} • N. Sra. do Bom Conselho`}
        onBack={onBack}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPrayers(true)}
              className="parish-btn-gold px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5"
            >
              <BookOpen size={14} strokeWidth={2} /> Orações
            </button>
            <button
              onClick={handleReset}
              aria-label="Reiniciar terço"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center border border-white/25 active:scale-95 transition-all"
            >
              <RefreshCw size={15} strokeWidth={2} />
            </button>
          </div>
        }
      />

      <main className="flex-1 max-w-6xl mx-auto w-full px-3.5 sm:px-6 lg:px-8 pt-2.5 pb-4 flex flex-col justify-between gap-2 lg:gap-6">
        <ParishMessageModal
          open={completedToast}
          onClose={() => setCompletedToast(false)}
          eyebrow="Santo Terço"
          title="Terço Concluído"
          message="Que Nossa Senhora do Bom Conselho interceda por você, por sua família e por toda a nossa comunidade."
          actionLabel="Amém"
        />

        {/* Barra Compacta Superior (Mobile/Tablet): Mistérios + Dezena atual */}
        <div className="lg:hidden space-y-2">
          <div className="parish-card rounded-2xl p-1 grid grid-cols-4 gap-1">
            {(['Gozosos', 'Dolorosos', 'Gloriosos', 'Luminosos'] as Mystery[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setActiveMystery(m);
                  handleReset();
                }}
                className={cn(
                  'py-1.5 rounded-xl text-[11px] font-bold transition-all',
                  activeMystery === m
                    ? 'parish-btn-primary shadow-xs'
                    : 'text-stone-700 hover:bg-primary-soft hover:text-primary'
                )}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="parish-card rounded-2xl px-3.5 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles size={12} className="text-gold flex-shrink-0" />
                <span className="text-xs font-extrabold text-primary truncate">
                  {currentMysteryInfo ? currentMysteryInfo.title : stepInfo.initialTitle}
                </span>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      vibrate();
                      setStep(getStepForDecade(idx));
                    }}
                    aria-label={`Ir para o ${idx + 1}º mistério`}
                    className={cn(
                      'w-6 h-6 rounded-full text-[10px] font-extrabold transition-all flex items-center justify-center',
                      stepInfo.decade !== null && idx === stepInfo.decade
                        ? 'bg-primary text-white shadow-xs scale-105'
                        : stepInfo.phase === 'closing' || (stepInfo.decade !== null && idx < stepInfo.decade)
                          ? 'bg-gold text-white'
                          : 'bg-stone-200/90 text-stone-600'
                    )}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[11.5px] text-stone-700 font-medium leading-snug text-justify hyphens-auto">
              {currentMysteryInfo ? currentMysteryInfo.text : stepInfo.initialDescription}
            </p>
            <TextAudioPlayer
              text={`${currentMysteryInfo ? `${currentMysteryInfo.title}. ${currentMysteryInfo.text}` : `${stepInfo.initialTitle}. ${stepInfo.initialDescription}`}. ${currentPrayerLabel}. ${currentPrayerText}`}
              title="Ouvir mistério e oração"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-8 items-center flex-1">
          {/* Rosário Interativo Livre na Mesa (SEM quadrado delimitador) */}
          <div className="lg:col-span-6 flex items-center justify-center select-none">
            <svg
              viewBox="0 0 460 510"
              className="w-full max-w-[390px] sm:max-w-[440px] lg:max-w-[500px] max-h-[45vh] sm:max-h-[52vh] lg:max-h-[calc(100vh-150px)] overflow-visible"
              role="img"
              aria-label="Rosário vermelho e dourado celestial interativo com imagem de Nossa Senhora do Bom Conselho"
            >
              <defs>
                {/* Máscara elíptica suave que zera 100% antes das bordas da foto (zero quadrado delimitador) */}
                <radialGradient id="artRadialFeather" cx="50%" cy="48%" r="50%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                  <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.96" />
                  <stop offset="76%" stopColor="#FFFFFF" stopOpacity="0.48" />
                  <stop offset="92%" stopColor="#FFFFFF" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>

                <mask id="rosaryArtMask" maskUnits="userSpaceOnUse" x="0" y="0" width="460" height="510">
                  <rect x="0" y="0" width="460" height="510" fill="#000000" />
                  <ellipse cx="222" cy="186" rx="145" ry="140" fill="url(#artRadialFeather)" />
                </mask>

                {/* Halo celestial suave atrás da imagem */}
                <radialGradient id="artSoftHalo" cx="50%" cy="40%" r="46%">
                  <stop offset="0%" stopColor="#FFFBE6" stopOpacity="0.72" />
                  <stop offset="55%" stopColor="#FFD970" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#FFD970" stopOpacity="0" />
                </radialGradient>

                {/* Corrente Ouro Celestial 24k */}
                <linearGradient id="rosaryGoldChain" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFDF5" />
                  <stop offset="18%" stopColor="#FFE169" />
                  <stop offset="38%" stopColor="#B8730A" />
                  <stop offset="56%" stopColor="#FFF8D2" />
                  <stop offset="74%" stopColor="#DF9716" />
                  <stop offset="100%" stopColor="#F9D45C" />
                </linearGradient>

                {/* Ouro trabalhado para entremeio, tulipas e crucifixo */}
                <linearGradient id="rosaryGoldBright" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="20%" stopColor="#FFE98A" />
                  <stop offset="50%" stopColor="#D48810" />
                  <stop offset="76%" stopColor="#FFF4B8" />
                  <stop offset="100%" stopColor="#8E5306" />
                </linearGradient>

                {/* Aro de ouro celestial nas contas já rezadas */}
                <linearGradient id="sunGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFDF0" />
                  <stop offset="32%" stopColor="#FFE066" />
                  <stop offset="68%" stopColor="#C87508" />
                  <stop offset="100%" stopColor="#FFF3B0" />
                </linearGradient>

                {/* Aura individual delicada (não funde contas vizinhas) */}
                <radialGradient id="sunBeadAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFF8CC" stopOpacity="0.82" />
                  <stop offset="55%" stopColor="#FFC933" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#FFA800" stopOpacity="0" />
                </radialGradient>

                {/* Halo radiante celestial da conta atual */}
                <radialGradient id="sunBeadActiveAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                  <stop offset="38%" stopColor="#FFE46B" stopOpacity="0.72" />
                  <stop offset="72%" stopColor="#FFA812" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#FF9800" stopOpacity="0" />
                </radialGradient>

                {/* Contas ainda não rezadas: vermelho oficial do altar */}
                <radialGradient id="beadUnlit" cx="32%" cy="28%" r="70%">
                  <stop offset="0%" stopColor="#E32630" />
                  <stop offset="48%" stopColor="#A60D16" />
                  <stop offset="100%" stopColor="#5E0408" />
                </radialGradient>

                {/* Conta já rezada: Dourado Celestial Vivo e Reluzente (alto contraste no pergaminho) */}
                <radialGradient id="beadPrayedSun" cx="30%" cy="26%" r="72%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="18%" stopColor="#FFF7C2" />
                  <stop offset="48%" stopColor="#FFD23F" />
                  <stop offset="80%" stopColor="#E08E0B" />
                  <stop offset="100%" stopColor="#9E5B04" />
                </radialGradient>

                <radialGradient id="beadActive" cx="28%" cy="24%" r="72%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="22%" stopColor="#FFFBE0" />
                  <stop offset="52%" stopColor="#FFDB4D" />
                  <stop offset="82%" stopColor="#EA960E" />
                  <stop offset="100%" stopColor="#A86204" />
                </radialGradient>

                <radialGradient id="beadPaiNossoActive" cx="28%" cy="24%" r="72%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="24%" stopColor="#FFFBE6" />
                  <stop offset="54%" stopColor="#FFDE59" />
                  <stop offset="84%" stopColor="#E6910C" />
                  <stop offset="100%" stopColor="#A35D04" />
                </radialGradient>

                {/* Brilho especular de cristal/ouro polido */}
                <radialGradient id="beadSpecular" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                  <stop offset="48%" stopColor="#FFFDF2" stopOpacity="0.56" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>

                <filter id="beadDropShadow" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0.8" dy="1.7" stdDeviation="1.2" floodColor="#5C280C" floodOpacity="0.32" />
                </filter>

                <filter id="activeGlow" x="-90%" y="-90%" width="280%" height="280%">
                  <feGaussianBlur stdDeviation="2.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                <filter id="goldGleam" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="0" dy="1.3" stdDeviation="1.4" floodColor="#6E3F04" floodOpacity="0.32" />
                </filter>
              </defs>

              {/* Halo suave celestial atrás da imagem */}
              <circle cx="222" cy="186" r="168" fill="url(#artSoftHalo)" />

              {/* Foto 4 da Seção Altar dissipada suavemente sem qualquer borda retangular */}
              <image
                href={nossaSenhoraAltarImg}
                x="52"
                y="18"
                width="340"
                height="340"
                preserveAspectRatio="xMidYMid slice"
                mask="url(#rosaryArtMask)"
                opacity="0.93"
              />

              {/* Corrente metálica dourada */}
              <path
                d={chainPathD}
                fill="none"
                stroke="#7D4906"
                strokeWidth="3.3"
                strokeOpacity="0.34"
              />
              <path
                d={chainPathD}
                fill="none"
                stroke="url(#rosaryGoldChain)"
                strokeWidth="2.2"
                strokeOpacity="0.96"
              />
              <path
                d={chainPathD}
                fill="none"
                stroke="#FFFDF5"
                strokeWidth="0.75"
                strokeOpacity="0.86"
              />

              {/* Trilha celestial delicada ao longo da corrente já rezada (fina para não unir contas) */}
              {prayedChainPathD && (
                <>
                  <path
                    d={prayedChainPathD}
                    fill="none"
                    stroke="#FFC833"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeOpacity="0.72"
                  />
                  <path
                    d={prayedChainPathD}
                    fill="none"
                    stroke="#FFFDF5"
                    strokeWidth="0.8"
                    strokeLinecap="round"
                    strokeOpacity="0.96"
                  />
                </>
              )}

              {/* Cauda curva convencional pousada na mesa */}
              <path
                d={tailPathD}
                fill="none"
                stroke="#7D4906"
                strokeWidth="3.3"
                strokeOpacity="0.34"
              />
              <path
                d={tailPathD}
                fill="none"
                stroke="url(#rosaryGoldChain)"
                strokeWidth="2.2"
                strokeOpacity="0.96"
              />
              <path
                d={tailPathD}
                fill="none"
                stroke="#FFFDF5"
                strokeWidth="0.75"
                strokeOpacity="0.86"
              />

              {/* Trilha celestial na cauda conforme as orações iniciais avançam */}
              {prayedTailPathD && (
                <>
                  <path
                    d={prayedTailPathD}
                    fill="none"
                    stroke="#FFC833"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeOpacity="0.72"
                  />
                  <path
                    d={prayedTailPathD}
                    fill="none"
                    stroke="#FFFDF5"
                    strokeWidth="0.8"
                    strokeLinecap="round"
                    strokeOpacity="0.96"
                  />
                </>
              )}

              {/* Entremeio Barroco Trabalhado com 3 argolas, moldura esculpida e monograma mariano */}
              <g
                transform={`translate(${entremeio.x}, ${entremeio.y}) rotate(${entremeio.angleDeg})`}
                filter={isEntremeioActive ? 'url(#activeGlow)' : 'url(#goldGleam)'}
              >
                {isEntremeioActive && (
                  <>
                    <circle
                      cx="0"
                      cy="0"
                      r="25"
                      fill="url(#sunBeadActiveAura)"
                      className="animate-pulse"
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r="20.5"
                      fill="none"
                      stroke="#FFE885"
                      strokeWidth="1.2"
                      strokeOpacity="0.88"
                    />
                  </>
                )}
                {/* 3 argolas de conexão (esquerda/direita do terço + inferior da cauda) */}
                <circle cx="-12.5" cy="-14.5" r="2.8" fill="none" stroke="url(#rosaryGoldBright)" strokeWidth="1.65" />
                <circle cx="12.5" cy="-14.5" r="2.8" fill="none" stroke="url(#rosaryGoldBright)" strokeWidth="1.65" />
                <circle cx="0" cy="20.5" r="2.8" fill="none" stroke="url(#rosaryGoldBright)" strokeWidth="1.65" />

                {/* Moldura barroca trilobada esculpida em ouro com borda perlada */}
                <path
                  d="M0 -18.5 C5.4 -18.5 9.2 -15.4 12.6 -12.4 C16.2 -9.4 17.2 -4.2 15.0 1.8 C13.0 7.2 8.2 13.8 0 18.5 C-8.2 13.8 -13.0 7.2 -15.0 1.8 C-17.2 -4.2 -16.2 -9.4 -12.6 -12.4 C-9.2 -15.4 -5.4 -18.5 0 -18.5 Z"
                  fill="url(#rosaryGoldBright)"
                  stroke="#6E3F04"
                  strokeWidth="1.15"
                />
                {/* Borda perlada barroca */}
                <path
                  d="M0 -16.2 C4.6 -16.2 7.8 -13.5 10.8 -10.8 C13.8 -8.2 14.6 -3.8 12.8 1.5 C11.1 6.2 7.0 11.8 0 16.0 C-7.0 11.8 -11.1 6.2 -12.8 1.5 C-14.6 -3.8 -13.8 -8.2 -10.8 -10.8 C-7.8 -13.5 -4.6 -16.2 0 -16.2 Z"
                  fill="none"
                  stroke="#FFF7CC"
                  strokeWidth="1.1"
                  strokeDasharray="1.4 1.6"
                  strokeLinecap="round"
                />
                {/* Filigrana interna em relevo */}
                <path
                  d="M0 -13.6 C3.8 -13.6 6.6 -11.4 9.0 -9.2 C11.4 -7.0 12.0 -3.2 10.6 1.2 C9.2 5.2 5.8 9.8 0 13.4 C-5.8 9.8 -9.2 5.2 -10.6 1.2 C-12.0 -3.2 -11.4 -7.0 -9.0 -9.2 C-6.6 -11.4 -3.8 -13.6 0 -13.6 Z"
                  fill="none"
                  stroke="#8E5306"
                  strokeWidth="0.7"
                  strokeOpacity="0.65"
                />
                {/* Medalhão central esmaltado em carmesim com Cruz, M mariano e 3 estrelas */}
                <ellipse cx="0" cy="-0.4" rx="7.6" ry="9.2" fill="#7D0B0E" stroke="#FFE98A" strokeWidth="1.25" />
                <ellipse cx="0" cy="-0.4" rx="6.3" ry="7.8" fill="none" stroke="#D48810" strokeWidth="0.55" strokeOpacity="0.75" />
                {/* 3 estrelas marianas no topo */}
                <circle cx="0" cy="-6.8" r="0.7" fill="#FFF7CC" />
                <circle cx="-3.0" cy="-5.8" r="0.55" fill="#FFF7CC" />
                <circle cx="3.0" cy="-5.8" r="0.55" fill="#FFF7CC" />
                {/* Cruz + M mariano */}
                <path
                  d="M 0 -5.2 L 0 4.6 M -3.4 -1.6 L 3.4 -1.6"
                  stroke="#FFF7C8"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                <path
                  d="M -3.8 4.0 L -2.4 0.2 L 0 2.6 L 2.4 0.2 L 3.8 4.0"
                  fill="none"
                  stroke="#FFE066"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Reflexo vítreo */}
                <ellipse cx="-2.2" cy="-3.2" rx="2.0" ry="1.1" transform="rotate(-25 -2.2 -3.2)" fill="#FFFFFF" fillOpacity="0.28" />
              </g>

              {/* Contas da cauda convencional (Crucifixo -> 1 Pai Nosso -> 3 Ave Marias -> Entremeio) */}
              {tailBeads.map((tb, idx) => {
                const tailStep = getStepForTailBead(idx); // 3: Pai Nosso, 4..6: Ave Marias
                const isCurrent = step === tailStep;
                const isPast = step > tailStep;
                const r = tb.isPaiNosso ? (isCurrent ? 7.8 : 6.8) : isCurrent ? 5.5 : 4.5;

                return (
                  <g
                    key={`tail-bead-${idx}`}
                    onClick={() => {
                      vibrate();
                      setStep(tailStep);
                    }}
                    className="cursor-pointer"
                  >
                    <circle cx={tb.x} cy={tb.y} r={10} fill="transparent" />
                    {isPast && (
                      <circle
                        cx={tb.x}
                        cy={tb.y}
                        r={r + 1.8}
                        fill="url(#sunBeadAura)"
                      />
                    )}
                    {isCurrent && (
                      <>
                        <circle
                          cx={tb.x}
                          cy={tb.y}
                          r={r + 7.5}
                          fill="url(#sunBeadActiveAura)"
                          className="animate-pulse"
                        />
                        <path
                          d={`M ${tb.x} ${tb.y - (r + 9.2)} L ${tb.x + 1.1} ${tb.y - 1.1} L ${tb.x + (r + 9.2)} ${tb.y} L ${tb.x + 1.1} ${tb.y + 1.1} L ${tb.x} ${tb.y + (r + 9.2)} L ${tb.x - 1.1} ${tb.y + 1.1} L ${tb.x - (r + 9.2)} ${tb.y} L ${tb.x - 1.1} ${tb.y - 1.1} Z`}
                          fill="#FFF9D6"
                          fillOpacity="0.92"
                        />
                        <circle
                          cx={tb.x}
                          cy={tb.y}
                          r={r + 2.1}
                          fill="none"
                          stroke="#FFE885"
                          strokeWidth="1.25"
                          strokeOpacity="0.95"
                        />
                      </>
                    )}
                    <circle
                      cx={tb.x}
                      cy={tb.y}
                      r={r}
                      filter={isCurrent ? 'url(#activeGlow)' : 'url(#beadDropShadow)'}
                      fill={
                        isCurrent
                          ? tb.isPaiNosso
                            ? 'url(#beadPaiNossoActive)'
                            : 'url(#beadActive)'
                          : isPast
                            ? 'url(#beadPrayedSun)'
                            : 'url(#beadUnlit)'
                      }
                      stroke={
                        isPast || isCurrent
                          ? 'url(#sunGoldRim)'
                          : 'rgba(94, 4, 8, 0.38)'
                      }
                      strokeWidth={isCurrent ? 1.15 : isPast ? 0.95 : 0.55}
                    />
                    {tb.isPaiNosso && (
                      <g transform={`translate(${tb.x}, ${tb.y}) rotate(${tb.angleDeg})`}>
                        <path
                          d={`M ${-(r * 0.72)} -3.6 Q ${-(r * 0.45)} 0 ${-(r * 0.72)} 3.6 L ${-(r + 1.9)} 1.9 Q ${-(r + 2.6)} 0 ${-(r + 1.9)} -1.9 Z`}
                          fill="url(#rosaryGoldBright)"
                          stroke="#7A4808"
                          strokeWidth="0.55"
                        />
                        <path
                          d={`M ${r * 0.72} -3.6 Q ${r * 0.45} 0 ${r * 0.72} 3.6 L ${r + 1.9} 1.9 Q ${r + 2.6} 0 ${r + 1.9} -1.9 Z`}
                          fill="url(#rosaryGoldBright)"
                          stroke="#7A4808"
                          strokeWidth="0.55"
                        />
                      </g>
                    )}
                    <ellipse
                      cx={tb.x - r * 0.32}
                      cy={tb.y - r * 0.32}
                      rx={r * 0.32}
                      ry={r * 0.2}
                      transform={`rotate(-35 ${tb.x - r * 0.32} ${tb.y - r * 0.32})`}
                      fill="url(#beadSpecular)"
                      fillOpacity={isCurrent ? 1 : isPast ? 0.95 : 0.74}
                    />
                  </g>
                );
              })}

              {/* Crucifixo Barroco Trilobado Trabalhado em Ouro (Início do Terço) */}
              <g
                transform={`translate(${crucifix.x}, ${crucifix.y}) rotate(${crucifix.angleDeg})`}
                filter={isCrucifixActive ? 'url(#activeGlow)' : 'url(#goldGleam)'}
                onClick={() => {
                  vibrate();
                  setStep(0);
                }}
                className="cursor-pointer"
              >
                <rect x="-20" y="-4" width="40" height="48" fill="transparent" />
                {isCrucifixActive && (
                  <>
                    <circle
                      cx="0"
                      cy="17"
                      r="24"
                      fill="url(#sunBeadActiveAura)"
                      className="animate-pulse"
                    />
                    <circle
                      cx="0"
                      cy="17"
                      r="19.5"
                      fill="none"
                      stroke="#FFE885"
                      strokeWidth="1.2"
                      strokeOpacity="0.88"
                    />
                  </>
                )}
                {/* Argola superior de ligação */}
                <circle cx="0" cy="-1.5" r="2.6" fill="none" stroke="url(#rosaryGoldBright)" strokeWidth="1.55" />
                {/* Corpo da Cruz com pontas trilobadas */}
                <path
                  d="M -2.9 1 L 2.9 1 L 2.9 9.2 L 12.4 9.2 C 15.0 9.2 16.4 10.8 16.4 12.4 C 16.4 14.0 15.0 15.6 12.4 15.6 L 2.9 15.6 L 2.9 35.5 C 2.9 38.2 1.6 39.8 0 39.8 C -1.6 39.8 -2.9 38.2 -2.9 35.5 L -2.9 15.6 L -12.4 15.6 C -15.0 15.6 -16.4 14.0 -16.4 12.4 C -16.4 10.8 -15.0 9.2 -12.4 9.2 L -2.9 9.2 Z"
                  fill="url(#rosaryGoldBright)"
                  stroke="#6E3F04"
                  strokeWidth="1.0"
                  strokeLinejoin="round"
                />
                {/* Pontas trilobadas */}
                <circle cx="0" cy="2" r="3.5" fill="url(#rosaryGoldBright)" stroke="#6E3F04" strokeWidth="0.8" />
                <circle cx="-13.8" cy="12.4" r="3.3" fill="url(#rosaryGoldBright)" stroke="#6E3F04" strokeWidth="0.8" />
                <circle cx="13.8" cy="12.4" r="3.3" fill="url(#rosaryGoldBright)" stroke="#6E3F04" strokeWidth="0.8" />
                <circle cx="0" cy="36.8" r="3.5" fill="url(#rosaryGoldBright)" stroke="#6E3F04" strokeWidth="0.8" />
                {/* Filetes internos */}
                <line x1="0" y1="3.6" x2="0" y2="35.2" stroke="#FFFDF5" strokeWidth="0.85" strokeOpacity="0.85" />
                <line x1="-11.6" y1="12.4" x2="11.6" y2="12.4" stroke="#FFFDF5" strokeWidth="0.85" strokeOpacity="0.85" />
                {/* Placa INRI e centro esmaltado + Corpus Christi esculpido */}
                <rect x="-3.5" y="4.2" width="7.0" height="2.6" rx="0.8" fill="#FFF7C8" stroke="#8E5306" strokeWidth="0.55" />
                <circle cx="0" cy="12.4" r="2.8" fill="#7D0B0E" stroke="#FFF7C8" strokeWidth="0.8" />
                {/* Silhueta sutil do Cristo em ouro claro */}
                <path
                  d="M -7.5 11.4 L 0 12.6 L 7.5 11.4 M 0 10.6 L 0 23.2 M -0.8 23.2 L -0.4 28.0 M 0.8 23.2 L 0.4 28.0"
                  fill="none"
                  stroke="#FFFDF2"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="0" cy="10.2" r="1.25" fill="#FFFDF2" stroke="#8E5306" strokeWidth="0.4" />
              </g>

              {/* 55 Contas Interativas Bem Separadas */}
              {beads.map((b) => {
                const isCurrent = stepInfo.loopBeadIndex === b.index;
                const isPast = b.index < stepInfo.prayedLoopBeadCount;
                const r = b.isPaiNosso ? (isCurrent ? 7.8 : 6.8) : isCurrent ? 5.5 : 4.5;

                return (
                  <g
                    key={b.index}
                    onClick={() => {
                      vibrate();
                      setStep(getStepForLoopBead(b.index));
                    }}
                    className="cursor-pointer"
                  >
                    <circle cx={b.x} cy={b.y} r={8.5} fill="transparent" />
                    {/* Aura individual celestial nas contas já rezadas (nunca toca a vizinha) */}
                    {isPast && (
                      <circle
                        cx={b.x}
                        cy={b.y}
                        r={r + 1.8}
                        fill="url(#sunBeadAura)"
                      />
                    )}

                    {/* Brilho celestial + raios de luz na conta atual */}
                    {isCurrent && (
                      <>
                        <circle
                          cx={b.x}
                          cy={b.y}
                          r={r + 7.5}
                          fill="url(#sunBeadActiveAura)"
                          className="animate-pulse"
                        />
                        {/* Estrela celestial de 8 pontas (4 principais + 4 diagonais) */}
                        <path
                          d={`M ${b.x} ${b.y - (r + 9.2)} L ${b.x + 1.1} ${b.y - 1.1} L ${b.x + (r + 9.2)} ${b.y} L ${b.x + 1.1} ${b.y + 1.1} L ${b.x} ${b.y + (r + 9.2)} L ${b.x - 1.1} ${b.y + 1.1} L ${b.x - (r + 9.2)} ${b.y} L ${b.x - 1.1} ${b.y - 1.1} Z`}
                          fill="#FFF9D6"
                          fillOpacity="0.92"
                        />
                        <circle
                          cx={b.x}
                          cy={b.y}
                          r={r + 2.1}
                          fill="none"
                          stroke="#FFE885"
                          strokeWidth="1.25"
                          strokeOpacity="0.95"
                        />
                      </>
                    )}

                    {/* Conta 3D */}
                    <circle
                      cx={b.x}
                      cy={b.y}
                      r={r}
                      filter={isCurrent ? 'url(#activeGlow)' : 'url(#beadDropShadow)'}
                      fill={
                        isCurrent
                          ? b.isPaiNosso
                            ? 'url(#beadPaiNossoActive)'
                            : 'url(#beadActive)'
                          : isPast
                            ? 'url(#beadPrayedSun)'
                            : 'url(#beadUnlit)'
                      }
                      stroke={
                        isPast || isCurrent
                          ? 'url(#sunGoldRim)'
                          : 'rgba(94, 4, 8, 0.35)'
                      }
                      strokeWidth={isCurrent ? 1.15 : isPast ? 0.95 : 0.48}
                    />

                    {/* Tulipas douradas nos polos das contas de Pai Nosso */}
                    {b.isPaiNosso && (
                      <g transform={`translate(${b.x}, ${b.y}) rotate(${b.angleDeg})`}>
                        <path
                          d={`M ${-(r * 0.72)} -4.0 Q ${-(r * 0.44)} 0 ${-(r * 0.72)} 4.0 L ${-(r + 2.1)} 2.1 Q ${-(r + 2.8)} 0 ${-(r + 2.1)} -2.1 Z`}
                          fill="url(#rosaryGoldBright)"
                          stroke="#7A4808"
                          strokeWidth="0.55"
                        />
                        <path
                          d={`M ${r * 0.72} -4.0 Q ${r * 0.44} 0 ${r * 0.72} 4.0 L ${r + 2.1} 2.1 Q ${r + 2.8} 0 ${r + 2.1} -2.1 Z`}
                          fill="url(#rosaryGoldBright)"
                          stroke="#7A4808"
                          strokeWidth="0.55"
                        />
                      </g>
                    )}

                    {/* Brilho especular */}
                    <ellipse
                      cx={b.x - r * 0.32}
                      cy={b.y - r * 0.32}
                      rx={r * 0.33}
                      ry={r * 0.21}
                      transform={`rotate(-35 ${b.x - r * 0.32} ${b.y - r * 0.32})`}
                      fill="url(#beadSpecular)"
                      fillOpacity={isCurrent ? 1 : isPast ? 0.95 : 0.74}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Coluna Direita (Desktop) / Dock Compacto (Mobile) */}
          <div className="lg:col-span-6 space-y-3 lg:space-y-4">
            {/* Seletor + Mistério (visível em Desktop; em Mobile já está compacto no topo) */}
            <div className="hidden lg:block space-y-4">
              <div className="parish-card rounded-2xl p-2 grid grid-cols-4 gap-1.5">
                {(['Gozosos', 'Dolorosos', 'Gloriosos', 'Luminosos'] as Mystery[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setActiveMystery(m);
                      handleReset();
                    }}
                    className={cn(
                      'py-2.5 rounded-xl text-xs font-bold transition-all',
                      activeMystery === m
                        ? 'parish-btn-primary shadow-sm'
                        : 'bg-stone-100/90 text-stone-700 hover:bg-primary-soft hover:text-primary'
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="parish-card rounded-[24px] p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                    <Sparkles size={13} className="text-gold" />
                    Mistério em Meditação
                  </span>
                  <span className="text-xs font-bold text-stone-500">
                    {stepInfo.decade !== null
                      ? `Dezena ${stepInfo.decade + 1} de 5`
                      : stepInfo.phase === 'closing'
                        ? 'Encerramento'
                        : 'Orações Iniciais'}
                  </span>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setStep(getStepForDecade(idx))}
                      aria-label={`Ir para o ${idx + 1}º mistério`}
                      className={cn(
                        'h-2.5 rounded-full transition-all flex-1',
                        stepInfo.decade !== null && idx === stepInfo.decade
                          ? 'bg-primary shadow-xs'
                          : stepInfo.phase === 'closing' || (stepInfo.decade !== null && idx < stepInfo.decade)
                            ? 'bg-gold'
                            : 'bg-stone-200 hover:bg-stone-300'
                      )}
                    />
                  ))}
                </div>

                <h2 className="text-lg font-extrabold text-primary text-center">
                  {currentMysteryInfo ? currentMysteryInfo.title : stepInfo.initialTitle}
                </h2>
                <p className="text-[15px] font-semibold text-stone-800 mt-1 leading-relaxed text-justify hyphens-auto">
                  {currentMysteryInfo ? currentMysteryInfo.text : stepInfo.initialDescription}
                </p>
              </div>
            </div>

            {/* Dock Único de Oração & Controles (limpo, sem rolagem e sem excesso de informação) */}
            <div className="parish-card rounded-[22px] p-3 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide',
                      prayerBadgeClass
                    )}
                  >
                    {currentPrayerLabel}
                  </span>
                  <span className="text-xs font-bold text-stone-500">
                    {step + 1}/{TOTAL_ROSARY_STEPS}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCurrentPrayerSheet(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft text-primary text-[11px] font-bold border border-primary/15 active:scale-95 transition-transform"
                >
                  <BookOpen size={12} />
                  <span>{stepInfo.readButtonLabel}</span>
                </button>
              </div>

              {/* Texto da oração: sempre visível em Desktop */}
              <div className="hidden lg:block parish-card-crimson rounded-2xl p-3.5 text-white space-y-2.5">
                <p className="text-xs md:text-sm text-white/95 leading-relaxed text-justify hyphens-auto">
                  {currentPrayerText}
                </p>
                <TextAudioPlayer
                  text={`${currentMysteryInfo ? `${currentMysteryInfo.title}. ${currentMysteryInfo.text}. ` : ''}${currentPrayerLabel}. ${currentPrayerText}`}
                  title="Ouvir oração"
                  variant="crimson"
                />
              </div>

              {/* Controles Táteis */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePrevBead}
                  disabled={step === 0}
                  aria-label="Conta anterior"
                  className="w-12 h-11 rounded-2xl bg-stone-100 hover:bg-stone-200/80 text-primary border border-stone-200 flex items-center justify-center disabled:opacity-35 active:scale-95 transition-all"
                >
                  <ChevronLeft size={21} strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={handleNextBead}
                  className="flex-1 h-11 parish-btn-primary font-bold text-sm rounded-2xl flex items-center justify-center gap-2"
                >
                  <span>{step === TOTAL_ROSARY_STEPS - 1 ? 'Concluir Terço' : 'Avançar'}</span>
                  <ChevronRight size={18} strokeWidth={2.2} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Folha Flutuante da Oração Atual (Mobile: leitura imediata sem rolar a página) */}
      {showCurrentPrayerSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowCurrentPrayerSheet(false)}
        >
          <div
            className="parish-card w-full max-w-md rounded-[26px] p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide',
                  prayerBadgeClass
                )}
              >
                {currentPrayerLabel}
              </span>
              <button
                type="button"
                onClick={() => setShowCurrentPrayerSheet(false)}
                aria-label="Fechar oração"
                className="w-8 h-8 rounded-full bg-primary-soft text-primary flex items-center justify-center border border-primary/15"
              >
                <X size={16} />
              </button>
            </div>
            <div className="parish-card-crimson rounded-2xl p-4 text-white space-y-3">
              <p className="text-sm text-white/95 leading-relaxed text-justify hyphens-auto">
                {currentPrayerText}
              </p>
              <TextAudioPlayer
                text={`${currentPrayerLabel}. ${currentPrayerText}`}
                title="Ouvir oração"
                variant="crimson"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                handleNextBead();
                setShowCurrentPrayerSheet(false);
              }}
              className="w-full h-11 parish-btn-primary font-bold text-sm rounded-2xl flex items-center justify-center gap-2"
            >
              <span>{step === TOTAL_ROSARY_STEPS - 1 ? 'Amém • Concluir Terço' : 'Amém • Avançar conta'}</span>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {showPrayers && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="parish-card w-full max-w-lg max-h-[84vh] rounded-[28px] p-6 overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-primary">Orações do Santo Terço</h2>
              <button
                onClick={() => setShowPrayers(false)}
                className="px-3.5 py-1.5 rounded-full bg-primary-soft text-xs font-bold text-primary border border-primary/15"
              >
                Fechar
              </button>
            </div>
            <div className="space-y-3 text-xs md:text-sm text-stone-700 leading-relaxed">
              <div className="bg-white p-4 rounded-2xl border border-primary/10">
                <p className="font-bold text-primary mb-1">Sinal da Cruz</p>
                <p>{SINAL_DA_CRUZ_TEXT}</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-primary/10">
                <p className="font-bold text-primary mb-1">Oferecimento do Terço</p>
                <p>{OFERECIMENTO_TEXT}</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-primary/10">
                <p className="font-bold text-primary mb-1">Creio (Símbolo dos Apóstolos)</p>
                <p>{CREIO_TEXT}</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-primary/10">
                <p className="font-bold text-primary mb-1">Pai Nosso</p>
                <p>{PAI_NOSSO_TEXT}</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-primary/10">
                <p className="font-bold text-primary mb-1">Ave Maria</p>
                <p>{AVE_MARIA_TEXT}</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-primary/10">
                <p className="font-bold text-primary mb-1">Glória ao Pai</p>
                <p>{GLORIA_TEXT}</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-primary/10">
                <p className="font-bold text-primary mb-1">Salve Rainha</p>
                <p>{SALVE_RAINHA_TEXT}</p>
              </div>
              <div className="bg-primary-soft p-4 rounded-2xl border border-primary/20">
                <p className="font-bold text-primary mb-1">Jaculatória da Padroeira</p>
                <p className="font-semibold text-primary-dark">
                  Nossa Senhora do Bom Conselho, rogai por nós e iluminai as nossas decisões!
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
