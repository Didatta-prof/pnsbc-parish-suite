import React from 'react';

interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/** Ícone autoral do Rosário em traço único monocromático */
export function IconRosary({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 3.2C8.1 3.2 5.2 6.1 5.2 9.7c0 2.6 1.6 4.7 4 5.9l2.8 1.5 2.8-1.5c2.4-1.2 4-3.3 4-5.9 0-3.6-2.9-6.5-6.8-6.5Z" />
      <circle cx="12" cy="3.2" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="7.4" cy="5.2" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="16.6" cy="5.2" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="5.3" cy="9.5" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="18.7" cy="9.5" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="7.6" cy="13.8" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="16.4" cy="13.8" r="0.85" fill="currentColor" stroke="none" />
      <path d="M12 17.1v4.7" />
      <path d="M10.1 19.3h3.8" />
    </svg>
  );
}

/** Ícone autoral de Transmissão ao Vivo */
export function IconLiveStream({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="5.5" width="18" height="13" rx="3.5" />
      <path d="M10.2 9.4l4.6 2.6-4.6 2.6V9.4z" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Ícone autoral da Igreja Matriz de Princesa Isabel (torre do relógio + cruz) */
export function IconParishChurch({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 2.2v3.1M10.5 3.7h3" />
      <path d="M8.4 9L12 5.4 15.6 9v11.5H8.4V9z" />
      <circle cx="12" cy="10.2" r="1.25" />
      <path d="M3.6 13.8l4.8-2.2v8.9H3.6v-6.7z" />
      <path d="M20.4 13.8l-4.8-2.2v8.9h4.8v-6.7z" />
      <path d="M10.6 20.5v-4.2a1.4 1.4 0 0 1 2.8 0v4.2" />
    </svg>
  );
}

/** Ícone autoral de Agenda Litúrgica / Eventos */
export function IconLiturgicalCalendar({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M8 3v4M16 3v4M3.5 9.5h17" />
      <path d="M12 12.2v5M10 14.3h4" />
    </svg>
  );
}

/** Ícone autoral de Dízimo e Partilha */
export function IconOffering({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 18.2s-6.2-3.9-6.2-8.4A3.6 3.6 0 0 1 12 7.4a3.6 3.6 0 0 1 6.2 2.4c0 4.5-6.2 8.4-6.2 8.4z" />
      <path d="M12 9.4v4M10.3 11.1h3.4" />
    </svg>
  );
}

/** Ícone autoral de Sino Paroquial (Avisos) */
export function IconParishBell({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M6.5 16.5h11l-1.3-2.2V10a4.2 4.2 0 1 0-8.4 0v4.3l-1.3 2.2z" />
      <path d="M10.2 18.8a1.8 1.8 0 0 0 3.6 0" />
      <path d="M12 3.2v1.6" />
    </svg>
  );
}

/** Ícone autoral de Galeria de Memórias */
export function IconParishGallery({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <circle cx="9" cy="9.5" r="1.4" />
      <path d="M4.5 17l4.7-4.5a1.2 1.2 0 0 1 1.7 0l2.6 2.6 2.1-2a1.2 1.2 0 0 1 1.7 0L20 16" />
    </svg>
  );
}

/** Ícone autoral de Catequese (Missal / Bíblia) */
export function IconCatequeseBook({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16.5H6.5A2.5 2.5 0 0 0 4 21V5.5z" />
      <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16.5h5.5A2.5 2.5 0 0 1 20 21V5.5z" />
      <path d="M8 8v3.2M6.7 9.3h2.6" />
    </svg>
  );
}

/** Ícone autoral de Vela de Oração (Intenções) */
export function IconPrayerCandle({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 3.2c1.4 1.6 2 2.9 2 4a2 2 0 1 1-4 0c0-1.1.6-2.4 2-4z" />
      <rect x="8.8" y="10.8" width="6.4" height="9.4" rx="1.5" />
      <path d="M7 20.2h10" />
    </svg>
  );
}

/** Ícone autoral de Comunidade e Pastorais */
export function IconCommunity({ size = 22, strokeWidth = 1.65, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="7.5" r="2.6" />
      <path d="M7.5 18.5v-1.2a4.5 4.5 0 0 1 9 0v1.2" />
      <circle cx="5.8" cy="10.2" r="1.8" />
      <path d="M3 18.5v-.8a3.2 3.2 0 0 1 3.4-3.2" />
      <circle cx="18.2" cy="10.2" r="1.8" />
      <path d="M21 18.5v-.8a3.2 3.2 0 0 0-3.4-3.2" />
    </svg>
  );
}
