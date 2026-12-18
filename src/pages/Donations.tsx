import React, { useMemo, useState } from 'react';
import { HeartHandshake, Copy, Check, QrCode, Landmark } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { PageHeader } from '../components/PageHeader';
import { useAppContext } from '../context/AppContext';
import { buildPixBrCode } from '../lib/pix';
import { isPlaceholderBank } from '../lib/schedule';

export function Donations({ onBack }: { onBack?: () => void }) {
  const { parish } = useAppContext();
  const [copiedMode, setCopiedMode] = useState<'brcode' | 'key' | null>(null);

  const pixBrCode = useMemo(
    () =>
      buildPixBrCode({
        pixKey: parish.settings.pixKey,
        merchantName: parish.settings.pixHolder || parish.settings.parishName,
        merchantCity: parish.settings.cityState,
      }),
    [parish.settings.pixKey, parish.settings.pixHolder, parish.settings.parishName, parish.settings.cityState]
  );

  const hasValidBank = !isPlaceholderBank(
    parish.settings.bankAgency,
    parish.settings.bankAccount
  );

  const copyText = async (value: string, mode: 'brcode' | 'key') => {
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      // ignore
    }
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // fallback
    }
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 2500);
  };

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader title="Dízimo e Doações" subtitle="Partilha e Evangelização" onBack={onBack} />

      <main className="max-w-7xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8 space-y-5">
        <div className="parish-card-crimson rounded-[26px] p-6 text-white text-center">
          <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-gold/40">
            <HeartHandshake size={28} strokeWidth={1.8} className="text-gold-bright" />
          </div>
          <h2 className="text-lg md:text-xl font-extrabold">Ajude nossa Paróquia</h2>
          <p className="text-xs md:text-sm text-white/90 mt-1.5 leading-relaxed max-w-xl mx-auto">
            Sua contribuição mantém as celebrações, a Igreja Matriz e as ações sociais em Princesa Isabel - PB.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* PIX Card */}
          <div className="lg:col-span-6 parish-card rounded-[24px] p-5 md:p-6 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-[14px] parish-icon-medallion text-primary flex items-center justify-center">
                <QrCode size={20} strokeWidth={1.8} />
              </div>
              <div>
                <h3 className="font-extrabold text-stone-900 text-base">Contribuir via PIX</h3>
                <p className="text-xs text-stone-500 font-medium">
                  Chave ({parish.settings.pixKeyType})
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 flex flex-col items-center border border-primary/12">
              <div className="bg-white p-3 rounded-2xl shadow-sm border border-gold/35 mb-4">
                <QRCodeSVG
                  value={pixBrCode || parish.settings.pixKey}
                  size={172}
                  fgColor="#981618"
                />
              </div>
              <p className="text-sm font-extrabold text-stone-900 break-all text-center">
                {parish.settings.pixKey}
              </p>
              <p className="text-xs text-stone-500 mt-1 mb-4 font-medium text-center">
                {parish.settings.pixHolder} • QR Code padrão Banco Central
              </p>
              <div className="w-full space-y-2.5">
                <button
                  onClick={() => copyText(pixBrCode || parish.settings.pixKey, 'brcode')}
                  className="w-full py-3.5 px-5 rounded-2xl parish-btn-primary font-bold text-sm flex items-center justify-center gap-2"
                >
                  {copiedMode === 'brcode' ? (
                    <Check size={18} strokeWidth={2.4} />
                  ) : (
                    <Copy size={18} strokeWidth={2} />
                  )}
                  {copiedMode === 'brcode'
                    ? 'PIX Copia e Cola copiado!'
                    : 'Copiar PIX (Copia e Cola)'}
                </button>
                <button
                  type="button"
                  onClick={() => copyText(parish.settings.pixKey, 'key')}
                  className="w-full py-2.5 px-4 rounded-xl bg-primary-soft text-primary border border-primary/15 font-bold text-xs flex items-center justify-center gap-2 hover:bg-primary/10 transition-colors"
                >
                  {copiedMode === 'key' ? <Check size={15} /> : <Copy size={15} />}
                  {copiedMode === 'key' ? 'Chave copiada!' : 'Copiar apenas a chave PIX'}
                </button>
              </div>
            </div>
          </div>

          {/* Transferência Bancária */}
          <div className="lg:col-span-6 parish-card rounded-[24px] p-5 md:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-[14px] parish-icon-medallion text-primary flex items-center justify-center">
                  <Landmark size={20} strokeWidth={1.8} />
                </div>
                <div>
                  <h3 className="font-extrabold text-stone-900 text-base">
                    Transferência Bancária
                  </h3>
                  <p className="text-xs text-stone-500 font-medium">
                    Conta oficial da Paróquia
                  </p>
                </div>
              </div>

              {hasValidBank ? (
                <div className="space-y-3 text-xs md:text-sm bg-white p-5 rounded-2xl border border-primary/12">
                  <div className="flex justify-between gap-4 border-b border-stone-200/70 pb-2.5">
                    <span className="text-stone-500 font-medium">Banco</span>
                    <span className="text-stone-900 font-bold text-right">
                      {parish.settings.bankName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-stone-200/70 pb-2.5">
                    <span className="text-stone-500 font-medium">Agência</span>
                    <span className="text-stone-900 font-bold text-right">
                      {parish.settings.bankAgency}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-stone-200/70 pb-2.5">
                    <span className="text-stone-500 font-medium">Conta</span>
                    <span className="text-stone-900 font-bold text-right">
                      {parish.settings.bankAccount}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-stone-500 font-medium">Favorecido</span>
                    <span className="text-stone-900 font-bold text-right">
                      {parish.settings.pixHolder}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="bg-primary-soft/60 p-5 rounded-2xl border border-primary/15 text-xs md:text-sm text-stone-700 leading-relaxed">
                  <p className="font-bold text-primary mb-1">
                    {parish.settings.bankName || 'Conta Bancária Paroquial'}
                  </p>
                  <p>
                    Para transferências via TED/DOC ou entrega do dízimo presencial, procure a
                    Secretaria Paroquial ({parish.settings.officeHours}) ou utilize o QR Code PIX ao
                    lado.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 p-4 rounded-2xl bg-primary-soft/80 border border-primary/15 text-xs text-primary-dark font-medium leading-relaxed">
              “Cada um contribua segundo propôs no seu coração; não com tristeza, nem por constrangimento, porque Deus ama ao que dá com alegria.” (2Cor 9, 7)
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
