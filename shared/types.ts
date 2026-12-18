export interface ParishSettings {
  parishName: string;
  cityState: string;
  diocese: string;
  pastorName: string;
  welcomeMessage: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  youtubeChannelId: string;
  liveVideoUrl?: string;
  heroImageUrl?: string;
  pixKey: string;
  pixKeyType: string;
  pixHolder: string;
  bankName: string;
  bankAgency: string;
  bankAccount: string;
  officeHours: string;
  requireIntentionApproval?: boolean;
}

export interface MissaItem {
  id: string;
  titulo: string;
  diaSemana: string;
  data?: string;
  horario: string;
  local: string;
  celebrante: string;
  observacao?: string;
  tipo: 'Missa' | 'Confissão' | 'Adoração';
  ativo: boolean;
  hidden?: boolean;
  ordem?: number;
}

export interface EventoItem {
  id: string;
  titulo: string;
  categoria: string;
  data: string;
  horario: string;
  local: string;
  descricao: string;
  imagem?: string;
  destaque: boolean;
  ativo?: boolean;
  hidden?: boolean;
}

export interface AvisoItem {
  id: string;
  titulo: string;
  categoria: string;
  descricao: string;
  inicio: string;
  fim: string;
  destaque: boolean;
  ativo: boolean;
  hidden?: boolean;
}

export interface IntencaoItem {
  id: string;
  texto: string;
  tipo: 'Ação de Graças' | 'Saúde' | 'Falecimento' | 'Família' | 'Geral';
  solicitante?: string;
  anonimo?: boolean;
  duracaoDias?: number;
  origem?: 'app' | 'admin';
  inicio: string;
  fim: string;
  aprovado: boolean;
  hidden?: boolean;
}

export interface GaleriaFoto {
  id: string;
  url: string;
  legenda?: string;
  hidden?: boolean;
}

export interface GaleriaAlbum {
  id: string;
  titulo: string;
  ano: string;
  capa: string;
  descricao?: string;
  fotos: GaleriaFoto[];
  ativo?: boolean;
  hidden?: boolean;
}

export interface CatequeseItem {
  id: string;
  turma: string;
  diaHorario: string;
  local: string;
  catequista: string;
  idadePublico: string;
  inscricoesAbertas: boolean;
  descricao: string;
  ativo?: boolean;
  hidden?: boolean;
}

export interface PastoralItem {
  id: string;
  nome: string;
  sigla: string;
  coordenador: string;
  diaHorario: string;
  local: string;
  descricao: string;
  contato?: string;
  ativo?: boolean;
  hidden?: boolean;
}

export interface LiturgyReading {
  referencia: string;
  titulo?: string;
  refrao?: string;
  texto: string;
}

export interface DailyWord {
  referencia: string;
  texto: string;
  reflexao: string;
  liturgia?: string;
  cor?: string;
  primeiraLeitura?: LiturgyReading;
  salmo?: LiturgyReading;
  segundaLeitura?: LiturgyReading;
  evangelho?: LiturgyReading;
}

export type StreamStatus = 'live' | 'upcoming' | 'past';
export type StreamStatusOverride = 'auto' | StreamStatus;

export interface StreamItem {
  id: string;
  videoId: string;
  title: string;
  description?: string;
  thumbnail: string;
  link: string;
  pubDate: string;
  status: StreamStatus;
  statusOverride?: StreamStatusOverride;
  scheduledDate?: string;
  scheduledTime?: string;
  isLive?: boolean;
  isUpcoming?: boolean;
  hidden?: boolean;
  manual?: boolean;
  source?: 'youtube' | 'manual';
}

export interface InscricaoItem {
  id: string;
  nome: string;
  sobrenome: string;
  telefone: string;
  origem: 'Catequese' | 'Curso' | 'Aviso' | 'Evento' | 'Pastoral' | 'Outro';
  referenciaId?: string;
  referenciaTitulo: string;
  observacao?: string;
  status?: 'pendente' | 'contatado' | 'concluida';
  criadoEm: string;
}

export type YouTubeVideo = Omit<StreamItem, 'videoId' | 'status'> & {
  videoId?: string;
  status?: StreamStatus;
};

export interface BingoState {
  active: boolean;
  title: string;
  prize?: string;
  calledNumbers: number[];
  lastNumber: number | null;
  startedAt?: string;
  updatedAt: string;
}

export interface ParishDatabase {
  settings: ParishSettings;
  dailyWord: DailyWord;
  missas: MissaItem[];
  eventos: EventoItem[];
  avisos: AvisoItem[];
  intencoes: IntencaoItem[];
  galeria: GaleriaAlbum[];
  catequese: CatequeseItem[];
  pastorais: PastoralItem[];
  streams?: StreamItem[];
  inscricoes?: InscricaoItem[];
  bingo?: BingoState;
  updatedAt: string;
}

export type Tab =
  | 'inicio'
  | 'sermoes'
  | 'terco'
  | 'calendario'
  | 'avisos'
  | 'perfil'
  | 'missas'
  | 'eventos'
  | 'doacoes'
  | 'galeria'
  | 'catequese'
  | 'intencoes'
  | 'pastorais';

export interface UserProfile {
  name: string;
  gender: 'Homem' | 'Mulher' | '';
  community: string;
  birthDate: string;
  photo?: string;
}
