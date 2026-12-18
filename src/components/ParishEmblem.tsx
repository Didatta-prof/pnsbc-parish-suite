import React from 'react';
import nossaSenhoraImg from '../assets/nossa-senhora-bom-conselho-emblem.jpg';
import { cn } from '../lib/utils';

interface ParishEmblemProps {
  className?: string;
  size?: number;
}

export function ParishEmblem({ className = 'w-10 h-10', size }: ParishEmblemProps) {
  return (
    <div
      style={size ? { width: size, height: size } : undefined}
      className={cn(
        'rounded-full overflow-hidden border-2 border-gold-bright bg-primary-dark shadow-md flex items-center justify-center',
        className
      )}
    >
      <img
        src={nossaSenhoraImg}
        alt="Ícone de Nossa Senhora do Bom Conselho"
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
}
