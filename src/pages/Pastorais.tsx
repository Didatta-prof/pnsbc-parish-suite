import React, { useState } from 'react';
import { Users, Clock, MapPin, User, Phone, ChevronRight, Navigation, ClipboardList } from 'lucide-react';
import { PastoralItem } from '@shared/types';
import { PageHeader } from '../components/PageHeader';
import { DetailSheet } from '../components/DetailSheet';
import { RegistrationModal, RegistrationTarget } from '../components/RegistrationModal';
import { useAppContext } from '../context/AppContext';
import { buildChurchDirectionsUrl, openChurchDirections } from '../lib/maps';

export function Pastorais({ onBack }: { onBack?: () => void }) {
  const { parish } = useAppContext();
  const [selectedPastoral, setSelectedPastoral] = useState<PastoralItem | null>(null);
  const [regTarget, setRegTarget] = useState<RegistrationTarget | null>(null);

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader title="Pastorais e Grupos" subtitle="Comunidade em Ação" onBack={onBack} />

      <main className="max-w-7xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {parish.pastorais.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPastoral(p)}
              className="parish-card text-left rounded-[22px] p-5 flex flex-col justify-between gap-3.5 hover:border-primary/35 active:scale-[0.988] transition-all group"
            >
              <div className="space-y-2.5 w-full">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-[15px] parish-btn-primary font-extrabold text-xs flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                    {p.sigla || <Users size={18} strokeWidth={1.8} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-stone-900 text-[15px] leading-snug line-clamp-1 group-hover:text-primary transition-colors">
                      {p.nome}
                    </h3>
                    <p className="text-xs text-stone-500 font-semibold flex items-center gap-1 mt-0.5 truncate">
                      <User size={12} strokeWidth={2} className="text-primary shrink-0" />
                      <span className="truncate">{p.coordenador}</span>
                    </p>
                  </div>
                </div>
                {p.descricao && (
                  <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                    {p.descricao}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-gold/15 flex items-center justify-between gap-2 text-xs w-full">
                <span className="flex items-center gap-1.5 text-stone-600 font-medium truncate">
                  <Clock size={13} strokeWidth={2} className="text-primary shrink-0" />
                  <span className="truncate">{p.diaHorario}</span>
                </span>
                <span className="font-bold text-primary inline-flex items-center gap-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform">
                  Detalhes <ChevronRight size={14} />
                </span>
              </div>
            </button>
          ))}
        </div>
      </main>

      <DetailSheet
        open={Boolean(selectedPastoral)}
        onClose={() => setSelectedPastoral(null)}
        title={selectedPastoral?.nome || ''}
        subtitle={
          selectedPastoral ? `Coordenação: ${selectedPastoral.coordenador}` : undefined
        }
        badge={
          selectedPastoral?.sigla ? (
            <span className="bg-primary-soft text-primary border border-primary/15 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
              {selectedPastoral.sigla}
            </span>
          ) : undefined
        }
        meta={
          selectedPastoral && (
            <>
              <p className="flex items-center gap-2">
                <Clock size={14} strokeWidth={2} className="text-primary shrink-0" />
                <span>{selectedPastoral.diaHorario}</span>
              </p>
              <a
                href={buildChurchDirectionsUrl(parish.settings, selectedPastoral.local)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-primary font-semibold hover:underline underline-offset-2"
              >
                <MapPin size={14} strokeWidth={2} className="shrink-0" />
                <span>{selectedPastoral.local} — Traçar rota</span>
              </a>
              {selectedPastoral.contato && (
                <p className="flex items-center gap-2">
                  <Phone size={14} strokeWidth={2} className="text-primary shrink-0" />
                  <span>{selectedPastoral.contato}</span>
                </p>
              )}
            </>
          )
        }
        footer={
          selectedPastoral && (
            <>
              <button
                type="button"
                onClick={() => {
                  const target: RegistrationTarget = {
                    origem: 'Pastoral',
                    referenciaId: selectedPastoral.id,
                    referenciaTitulo: selectedPastoral.nome,
                    subtitle: selectedPastoral.diaHorario,
                  };
                  setSelectedPastoral(null);
                  setRegTarget(target);
                }}
                className="parish-btn-gold px-3.5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <ClipboardList size={14} strokeWidth={2} />
                Inscrever-se
              </button>
              <button
                type="button"
                onClick={() => openChurchDirections(parish.settings, selectedPastoral.local)}
                className="px-4 py-3 rounded-2xl bg-primary-soft text-primary border border-primary/20 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-primary/10 transition-colors"
              >
                <Navigation size={14} strokeWidth={2} />
                Ver Local
              </button>
              <button
                type="button"
                onClick={() => setSelectedPastoral(null)}
                className="flex-1 py-3 rounded-2xl parish-btn-primary font-bold text-sm"
              >
                Fechar
              </button>
            </>
          )
        }
      >
        {selectedPastoral?.descricao || 'Grupo pastoral da Paróquia Nossa Senhora do Bom Conselho.'}
      </DetailSheet>

      <RegistrationModal target={regTarget} onClose={() => setRegTarget(null)} />
    </div>
  );
}
