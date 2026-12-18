export interface UserProfile {
  name: string;
  gender: 'Homem' | 'Mulher' | '';
  birthDate: string;
  photo?: string;
  onboardingComplete?: boolean;
}

export interface AppState {
  profile: UserProfile;
  stats: {
    missas: number;
    eventos: number;
    doacoes: number;
  };
}

export type Tab = 'inicio' | 'sermoes' | 'terco' | 'avisos' | 'perfil' | 'missas' | 'eventos' | 'doacoes' | 'galeria' | 'catequese';

export interface EventItem {
  id: string;
  title: string;
  date: string;
  location: string;
  type: 'missa' | 'festa' | 'grupo' | 'outro';
}

export interface NoticeItem {
  id: string;
  title: string;
  date: string;
  content: string;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  thumbnail: string;
  link: string;
  pubDate: string;
}
