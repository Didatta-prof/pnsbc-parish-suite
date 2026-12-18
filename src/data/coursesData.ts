export type CourseCategory = 'Sacramentos' | 'Matrimônio' | 'Liturgia';

export interface EpisodeQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface CourseEpisode {
  id: string;
  title: string;
  durationMin: number;
  youtubeId?: string;
  videoUrl?: string;
  questions: EpisodeQuestion[];
}

export interface CourseChapter {
  id: string;
  order: number;
  title: string;
  episodes: CourseEpisode[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  category: CourseCategory;
  estimatedHours: string;
  chapters: CourseChapter[];
}

export const INITIAL_COURSES: Course[] = [
  {
    id: 'curso-catequese',
    slug: 'catequese',
    title: 'Catequese',
    category: 'Sacramentos',
    estimatedHours: '6h 30min',
    chapters: [
      {
        id: 'cat-cap-1',
        order: 1,
        title: 'O Chamado de Deus e a Fé',
        episodes: [
          {
            id: 'cat-1-1',
            title: 'Deus vem ao nosso encontro',
            durationMin: 12,
            questions: [
              {
                id: 'cat-1-1-q1',
                question: 'Quem toma a primeira iniciativa no encontro da fé?',
                options: [
                  'Sempre Deus, ao se revelar ao ser humano',
                  'Apenas o próprio esforço humano',
                  'Somente os líderes da comunidade',
                ],
                correctIndex: 0,
              },
              {
                id: 'cat-1-1-q2',
                question: 'Onde a fé cristã amadurece e é vivida?',
                options: [
                  'Isoladamente, sem participação na Igreja',
                  'Em comunhão com a Igreja e a comunidade',
                  'Apenas em datas comemorativas',
                ],
                correctIndex: 1,
              },
            ],
          },
          {
            id: 'cat-1-2',
            title: 'O Credo: O que cremos',
            durationMin: 15,
            questions: [
              {
                id: 'cat-1-2-q1',
                question: 'O Símbolo dos Apóstolos (Creio) professa a fé em:',
                options: [
                  'Pai, Filho e Espírito Santo',
                  'Apenas normas morais antigas',
                  'Somente os anjos e santos',
                ],
                correctIndex: 0,
              },
            ],
          },
        ],
      },
      {
        id: 'cat-cap-2',
        order: 2,
        title: 'Os Mandamentos e a Vida Cristã',
        episodes: [
          {
            id: 'cat-2-1',
            title: 'Os Dez Mandamentos',
            durationMin: 14,
            questions: [
              {
                id: 'cat-2-1-q1',
                question: 'Como Jesus resume toda a Lei e os Mandamentos?',
                options: [
                  'Cumprir ritos externos sem caridade',
                  'Amar a Deus sobre todas as coisas e ao próximo',
                  'Seguir apenas tradições humanas',
                ],
                correctIndex: 1,
              },
            ],
          },
          {
            id: 'cat-2-2',
            title: 'As Bem-Aventuranças',
            durationMin: 11,
            questions: [
              {
                id: 'cat-2-2-q1',
                question: 'Em qual Evangelho Jesus proclama o Sermão da Montanha?',
                options: ['Mateus', 'Apocalipse', 'Atos dos Apóstolos'],
                correctIndex: 0,
              },
            ],
          },
        ],
      },
      {
        id: 'cat-cap-3',
        order: 3,
        title: 'Os Sacramentos da Iniciação',
        episodes: [
          {
            id: 'cat-3-1',
            title: 'Batismo e Crisma',
            durationMin: 16,
            questions: [
              {
                id: 'cat-3-1-q1',
                question: 'Qual sacramento é a porta de entrada da vida cristã?',
                options: ['Batismo', 'Matrimônio', 'Unção dos Enfermos'],
                correctIndex: 0,
              },
              {
                id: 'cat-3-1-q2',
                question: 'Na Crisma, recebemos a plenitude dos dons de quem?',
                options: ['Do Espírito Santo', 'Dos Apóstolos apenas', 'Da comunidade civil'],
                correctIndex: 0,
              },
            ],
          },
          {
            id: 'cat-3-2',
            title: 'Eucaristia: Fonte e Ápice',
            durationMin: 18,
            questions: [
              {
                id: 'cat-3-2-q1',
                question: 'O que acontece na consagração da Santa Missa?',
                options: [
                  'O pão e o vinho permanecem apenas símbolos',
                  'Tornam-se realmente o Corpo e o Sangue de Cristo',
                  'São apenas abençoados para a refeição',
                ],
                correctIndex: 1,
              },
            ],
          },
        ],
      },
      {
        id: 'cat-cap-4',
        order: 4,
        title: 'Oração e Vida Paroquial',
        episodes: [
          {
            id: 'cat-4-1',
            title: 'O Pai Nosso e a Missa Dominical',
            durationMin: 13,
            questions: [
              {
                id: 'cat-4-1-q1',
                question: 'Quem nos ensinou a oração do Pai Nosso?',
                options: ['São Pedro', 'Jesus Cristo', 'São Paulo'],
                correctIndex: 1,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'curso-noivado',
    slug: 'noivado',
    title: 'Curso de Noivado',
    category: 'Matrimônio',
    estimatedHours: '5h 40min',
    chapters: [
      {
        id: 'noiv-cap-1',
        order: 1,
        title: 'Vocação ao Amor',
        episodes: [
          {
            id: 'noiv-1-1',
            title: 'O plano de Deus para o casal',
            durationMin: 15,
            questions: [
              {
                id: 'noiv-1-1-q1',
                question: 'Quais são as propriedades essenciais do Matrimônio cristão?',
                options: [
                  'Unidade e indissolubilidade',
                  'Contrato temporário e opcional',
                  'Apenas cerimônia social',
                ],
                correctIndex: 0,
              },
            ],
          },
          {
            id: 'noiv-1-2',
            title: 'Projeto de vida a dois',
            durationMin: 12,
            questions: [
              {
                id: 'noiv-1-2-q1',
                question: 'O que ajuda a evitar conflitos após o casamento?',
                options: [
                  'Evitar falar sobre finanças e família',
                  'Diálogo transparente antes do altar',
                  'Deixar decisões importantes para depois',
                ],
                correctIndex: 1,
              },
            ],
          },
        ],
      },
      {
        id: 'noiv-cap-2',
        order: 2,
        title: 'Diálogo, Afetividade e Perdão',
        episodes: [
          {
            id: 'noiv-2-1',
            title: 'Comunicação e reconciliação',
            durationMin: 16,
            questions: [
              {
                id: 'noiv-2-1-q1',
                question: 'Qual postura fortalece o diálogo conjugal nos momentos difíceis?',
                options: [
                  'Escutar com empatia e perdoar',
                  'Guardar mágoas em silêncio',
                  'Usar acusações absolutas',
                ],
                correctIndex: 0,
              },
            ],
          },
        ],
      },
      {
        id: 'noiv-cap-3',
        order: 3,
        title: 'O Sacramento do Matrimônio',
        episodes: [
          {
            id: 'noiv-3-1',
            title: 'Os ministros do sacramento',
            durationMin: 14,
            questions: [
              {
                id: 'noiv-3-1-q1',
                question: 'Na Igreja Católica, quem são os ministros do Matrimônio?',
                options: [
                  'Apenas os padrinhos',
                  'Os próprios noivos, diante do sacerdote ou diácono',
                  'Somente o celebrante',
                ],
                correctIndex: 1,
              },
            ],
          },
        ],
      },
      {
        id: 'noiv-cap-4',
        order: 4,
        title: 'Celebração e Documentação',
        episodes: [
          {
            id: 'noiv-4-1',
            title: 'Rito e documentos na paróquia',
            durationMin: 11,
            questions: [
              {
                id: 'noiv-4-1-q1',
                question: 'Qual documento eclesiástico precisa estar atualizado (menos de 6 meses)?',
                options: [
                  'Certidão de Batismo para fins matrimoniais',
                  'Comprovante escolar',
                  'Carteira de trabalho',
                ],
                correctIndex: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'curso-coroinhas',
    slug: 'coroinhas',
    title: 'Curso para Coroinhas',
    category: 'Liturgia',
    estimatedHours: '4h 15min',
    chapters: [
      {
        id: 'cor-cap-1',
        order: 1,
        title: 'O Serviço do Altar',
        episodes: [
          {
            id: 'cor-1-1',
            title: 'Quem é o coroinha?',
            durationMin: 10,
            questions: [
              {
                id: 'cor-1-1-q1',
                question: 'Com quanto tempo de antecedência o coroinha deve chegar à Missa?',
                options: ['Na hora exata de começar', 'Pelo menos 20 minutos antes', 'Após a primeira leitura'],
                correctIndex: 1,
              },
            ],
          },
          {
            id: 'cor-1-2',
            title: 'As cores litúrgicas',
            durationMin: 9,
            questions: [
              {
                id: 'cor-1-2-q1',
                question: 'Qual cor litúrgica é usada no Advento e na Quaresma?',
                options: ['Verde', 'Roxo', 'Branco'],
                correctIndex: 1,
              },
            ],
          },
        ],
      },
      {
        id: 'cor-cap-2',
        order: 2,
        title: 'Objetos Litúrgicos e Vestes',
        episodes: [
          {
            id: 'cor-2-1',
            title: 'Vasos sagrados e alfaias',
            durationMin: 14,
            questions: [
              {
                id: 'cor-2-1-q1',
                question: 'Qual tecido é estendido sobre o altar para receber o cálice e a patena?',
                options: ['Corporal', 'Manustérgio', 'Cíngulo'],
                correctIndex: 0,
              },
              {
                id: 'cor-2-1-q2',
                question: 'O que levam as galhetas apresentadas no ofertório?',
                options: ['Azeite e sal', 'Vinho e água', 'Incenso e carvão'],
                correctIndex: 1,
              },
            ],
          },
        ],
      },
      {
        id: 'cor-cap-3',
        order: 3,
        title: 'As Partes da Santa Missa',
        episodes: [
          {
            id: 'cor-3-1',
            title: 'Ritos Iniciais, Palavra e Eucaristia',
            durationMin: 15,
            questions: [
              {
                id: 'cor-3-1-q1',
                question: 'Qual a postura do coroinha durante a Consagração?',
                options: [
                  'De joelhos, em silêncio e adoração',
                  'Caminhando pelo presbitério',
                  'Sentado no banco lateral',
                ],
                correctIndex: 0,
              },
            ],
          },
        ],
      },
      {
        id: 'cor-cap-4',
        order: 4,
        title: 'Postura e Reverência',
        episodes: [
          {
            id: 'cor-4-1',
            title: 'Genuflexão e inclinação',
            durationMin: 8,
            questions: [
              {
                id: 'cor-4-1-q1',
                question: 'O que fazemos ao passar diante do Sacrário com o Santíssimo Sacramento?',
                options: [
                  'Genuflexão (joelho direito ao chão)',
                  'Apenas acenar com a mão',
                  'Passar direto sem reverência',
                ],
                correctIndex: 0,
              },
            ],
          },
        ],
      },
    ],
  },
];
