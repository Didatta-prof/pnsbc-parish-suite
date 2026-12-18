import React, { useEffect, useState } from 'react';
import { X, User, Phone, CheckCircle2, Loader2, ClipboardList, MessageSquare } from 'lucide-react';
import { InscricaoItem } from '@shared/types';
import { submitInscricao } from '../lib/api';
import { useAppContext } from '../context/AppContext';

export interface RegistrationTarget {
  origem: InscricaoItem['origem'];
  referenciaId?: string;
  referenciaTitulo: string;
  subtitle?: string;
}

interface RegistrationModalProps {
  target: RegistrationTarget | null;
  onClose: () => void;
}

function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function RegistrationModal({ target, onClose }: RegistrationModalProps) {
  const { profile } = useAppContext();
  const [nome, setNome] = useState('');
  const [sobrenome, setSobrenome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [observacao, setObservacao] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!target) return;
    setError('');
    setSubmitted(false);
    setObservacao('');
    const rawName = (profile.name || '').trim();
    if (rawName && !/^fiel/i.test(rawName)) {
      const parts = rawName.split(/\s+/);
      setNome(parts[0] || '');
      setSobrenome(parts.slice(1).join(' '));
    } else {
      setNome('');
      setSobrenome('');
    }
  }, [target, profile.name]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNome = nome.trim();
    const cleanSobrenome = sobrenome.trim();
    const cleanTelefone = telefone.trim();
    const phoneDigits = cleanTelefone.replace(/\D/g, '');

    if (!cleanNome) {
      setError('Por favor, informe o seu nome.');
      return;
    }
    if (!cleanSobrenome) {
      setError('Por favor, informe o seu sobrenome.');
      return;
    }
    if (phoneDigits.length < 10) {
      setError('Informe um telefone/WhatsApp válido com DDD.');
      return;
    }

    setError('');
    setSubmitting(true);
    const res = await submitInscricao({
      nome: cleanNome,
      sobrenome: cleanSobrenome,
      telefone: cleanTelefone,
      origem: target.origem,
      referenciaId: target.referenciaId,
      referenciaTitulo: target.referenciaTitulo,
      observacao: observacao.trim() || undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Não foi possível enviar a inscrição.');
      return;
    }

    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-surface rounded-t-[28px] sm:rounded-[28px] border border-gold/30 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="parish-card-crimson text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-gold-bright">
              <ClipboardList size={12} /> Inscrição • {target.origem}
            </span>
            <h2 className="font-editorial text-xl font-bold leading-tight mt-0.5 line-clamp-2">
              {target.referenciaTitulo}
            </h2>
            {target.subtitle && (
              <p className="text-xs text-white/80 mt-0.5 line-clamp-1">{target.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          >
            <X size={17} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {submitted ? (
            <div className="py-4 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 size={30} />
              </div>
              <h3 className="font-editorial text-2xl font-bold text-stone-900">
                Pré-inscrição enviada!
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Recebemos os dados de{' '}
                <strong className="text-stone-900">
                  {nome.trim()} {sobrenome.trim()}
                </strong>
                . A secretaria paroquial entrará em contato pelo telefone{' '}
                <strong className="text-primary">{telefone}</strong> para concluir a inscrição.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-2xl parish-btn-primary font-bold text-sm mt-2"
              >
                Concluir
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <p className="text-xs text-stone-600 leading-relaxed">
                Preencha seus dados obrigatórios para que nossa equipe entre em contato e conclua sua inscrição.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-stone-600 mb-1">
                    Nome <span className="text-primary">*</span>
                  </label>
                  <div className="relative">
                    <User
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-primary/60"
                    />
                    <input
                      type="text"
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Ex: Maria"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-primary/20 text-sm font-medium text-stone-900 focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-stone-600 mb-1">
                    Sobrenome <span className="text-primary">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={sobrenome}
                    onChange={(e) => setSobrenome(e.target.value)}
                    placeholder="Ex: Silva"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-primary/20 text-sm font-medium text-stone-900 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-stone-600 mb-1">
                  Telefone / WhatsApp <span className="text-primary">*</span>
                </label>
                <div className="relative">
                  <Phone
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-primary/60"
                  />
                  <input
                    type="tel"
                    required
                    inputMode="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(formatPhoneMask(e.target.value))}
                    placeholder="(83) 99999-9999"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-primary/20 text-sm font-medium text-stone-900 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-stone-600 mb-1">
                  Observação (opcional)
                </label>
                <div className="relative">
                  <MessageSquare
                    size={15}
                    className="absolute left-3 top-3 text-primary/60"
                  />
                  <textarea
                    rows={2}
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    placeholder="Idade, turma de interesse ou melhor horário para contato..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-primary/20 text-sm font-medium text-stone-900 focus:outline-none focus:border-primary resize-none"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-2xl parish-btn-primary font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Enviando...
                  </>
                ) : (
                  'Confirmar Inscrição'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
