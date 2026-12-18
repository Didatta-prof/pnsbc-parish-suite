import React from 'react';
import { HeartHandshake, Copy, ChevronLeft, QrCode } from 'lucide-react';
import { motion } from 'framer-motion';

interface DonationsProps {
  onBack?: () => void;
}

export function Donations({ onBack }: DonationsProps) {
  const pixKey = "paroquiapnsbc@gmail.com";

  const copyPix = () => {
    navigator.clipboard.writeText(pixKey);
    alert('Chave PIX copiada!');
  };

  return (
    <div className="pb-32 min-h-screen bg-background flex flex-col">
      <header className="pt-12 pb-4 px-6 bg-white sticky top-0 z-10 shadow-sm flex-shrink-0">
        <div className="relative flex items-center justify-center h-10 w-full">
          {onBack && (
            <button onClick={onBack} className="absolute left-0 flex items-center gap-1 pl-2 pr-4 py-2 rounded-full text-white bg-primary hover:bg-primary-dark active:scale-95 transition-transform shadow-md z-10">
              <ChevronLeft size={20} />
              <span className="font-bold text-sm">Voltar</span>
            </button>
          )}
          <h1 className="text-2xl font-black text-gray-900 text-center w-full">Doações</h1>
        </div>
      </header>
      
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-[32px] p-8 text-white text-center shadow-lg">
          <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm border border-white/30">
            <HeartHandshake size={40} className="text-white" />
          </div>
          <h3 className="text-2xl font-black mb-2">Ajude nossa Paróquia</h3>
          <p className="text-emerald-50 text-sm font-medium leading-relaxed">
            Sua contribuição ajuda a manter nossas atividades pastorais e a igreja. Deus abençoe sua generosidade.
          </p>
        </div>

        <div className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-500">
              <QrCode size={24} />
            </div>
            <h4 className="font-bold text-gray-900">Doar via PIX</h4>
          </div>
          
          <div className="bg-gray-50 rounded-2xl p-4 flex flex-col items-center border border-gray-100">
            <p className="text-sm text-gray-500 font-medium mb-1">Chave E-mail</p>
            <p className="text-lg font-black text-gray-900 mb-4">{pixKey}</p>
            <button 
              onClick={copyPix}
              className="w-full bg-emerald-500 text-white font-black py-3 px-6 rounded-xl flex items-center justify-center gap-2 hover:bg-emerald-600 active:scale-95 transition-all shadow-md"
            >
              <Copy size={20} />
              COPIAR CHAVE
            </button>
          </div>
        </div>

        <div className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100">
           <h4 className="font-bold text-gray-900 mb-4">Transferência Bancária</h4>
           <div className="space-y-3 text-sm text-gray-600 font-medium bg-gray-50 p-4 rounded-2xl border border-gray-100">
             <div className="flex justify-between border-b border-gray-200 pb-2">
               <span className="text-gray-400">Banco:</span>
               <span className="text-gray-900 font-bold text-right">001 - Banco do Brasil</span>
             </div>
             <div className="flex justify-between border-b border-gray-200 pb-2">
               <span className="text-gray-400">Agência:</span>
               <span className="text-gray-900 font-bold text-right">1234-5</span>
             </div>
             <div className="flex justify-between border-b border-gray-200 pb-2">
               <span className="text-gray-400">Conta:</span>
               <span className="text-gray-900 font-bold text-right">54321-0</span>
             </div>
             <div className="flex justify-between">
               <span className="text-gray-400">Favorecido:</span>
               <span className="text-gray-900 font-bold text-right">Paróquia N. S. do Bom Conselho</span>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}
