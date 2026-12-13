import type { AppSettings, Project, UserProfile } from '../types'

const STORAGE_KEYS = {
  USER: 'folio_user_v1',
  PROJECTS: 'folio_projects_v1',
  SETTINGS: 'folio_settings_v1',
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  language: 'pt-BR',
  googleClientId: '',
  autoSyncDrive: true,
  showSceneNumbers: true,
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function formatEpisodeCode(seasonNum: number, episodeNum: number): string {
  const s = String(seasonNum).padStart(2, '0')
  const e = String(episodeNum).padStart(2, '0')
  return `T${s}E${e}`
}

export function loadStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER)
    return raw ? (JSON.parse(raw) as UserProfile) : null
  } catch {
    return null
  }
}

export function saveStoredUser(user: UserProfile | null): void {
  if (!user) {
    localStorage.removeItem(STORAGE_KEYS.USER)
    return
  }
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user))
}

export function loadStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS)
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) }
    }
  } catch {
    // fallback below
  }
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  return { ...DEFAULT_SETTINGS, theme: prefersDark ? 'dark' : 'light' }
}

export function saveStoredSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
}

export function loadStoredProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS)
    if (raw) {
      const parsed = JSON.parse(raw) as Project[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Fallback to seed data
  }
  const seeded = createSeedProjects()
  saveStoredProjects(seeded)
  return seeded
}

export function saveStoredProjects(projects: Project[]): void {
  localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects))
}

export function createSeedProjects(): Project[] {
  const now = new Date().toISOString()
  const yesterday = new Date(Date.now() - 86400000).toISOString()

  const charClaraId = 'char_clara'
  const charArthurId = 'char_arthur'
  const charHelenaId = 'char_helena'

  const cinemaProject: Project = {
    id: 'proj_cinema_ultimo_trem',
    title: 'O Último Trem para Santos',
    synopsis:
      'Uma arquivista descobre uma fita cassete gravada em 1978 dentro de uma estação desativada e precisa reconstruir o desaparecimento do próprio avô antes que o prédio seja demolido.',
    type: 'cinema',
    isFavorite: true,
    createdAt: yesterday,
    updatedAt: now,
    screenplay: {
      id: 'script_ultimo_trem',
      title: 'O Último Trem para Santos',
      author: 'Roteiro Original',
      updatedAt: now,
      blocks: [
        { id: 'b1', type: 'scene_heading', text: 'INT. ESTAÇÃO FERROVIÁRIA ANTIGA - NOITE' },
        {
          id: 'b2',
          type: 'action',
          text: 'Chuva fina escorre pelos vitrais quebrados. O feixe de uma lanterna corta a poeira suspensa sobre fileiras de arquivos metálicos enferrujados.',
        },
        {
          id: 'b3',
          type: 'action',
          text: 'CLARA (34), casaco impermeável encharcado, força uma gaveta emperrada. Dentro, entre mapas amarelados, repousa uma fita cassete com etiqueta escrita à mão: "14/09/78".',
        },
        { id: 'b4', type: 'character', text: 'ARTHUR (FORA DE CENA)' },
        { id: 'b5', type: 'dialogue', text: 'A equipe de demolição chega às seis da manhã, Clara. Você não pode ficar aqui.' },
        {
          id: 'b6',
          type: 'action',
          text: 'Clara gira devagar. ARTHUR (62), vigia noturno, segura um guarda-chuva pingando na soleira da sala.',
        },
        { id: 'b7', type: 'character', text: 'CLARA' },
        { id: 'b8', type: 'parenthetical', text: '(erguendo a fita)' },
        { id: 'b9', type: 'dialogue', text: 'Meu avô nunca saiu desta estação naquela noite. E alguém guardou a prova no lugar mais óbvio.' },
        { id: 'b10', type: 'transition', text: 'CORTA PARA:' },
        { id: 'b11', type: 'scene_heading', text: 'INT. CAFETERIA 24 HORAS - MADRUGADA' },
        {
          id: 'b12',
          type: 'action',
          text: 'Luz fluorescente zumbindo. Clara conecta um gravador portátil antigo a fones de ouvido gastos. Ela pressiona PLAY.',
        },
      ],
    },
    documents: [
      {
        id: 'doc_escaleta_1',
        title: 'Escaleta — Ato I',
        category: 'escaleta',
        updatedAt: now,
        contentHtml:
          '<h1>Ato I — A Descoberta</h1><p>Estabelecer o ritmo contemplativo da estação abandonada e a urgência da demolição marcada para o amanhecer.</p><h2>Sequência de Abertura</h2><ul><li><strong>Cena 1:</strong> Clara invade o arquivo morto sob tempestade.</li><li><strong>Cena 2:</strong> O encontro com Arthur revela que ele conheceu o avô de Clara.</li><li><strong>Cena 3:</strong> Primeira audição da fita na cafeteria 24 horas.</li></ul><blockquote>"Toda estação guarda o eco de quem nunca embarcou."</blockquote>',
      },
      {
        id: 'doc_pesquisa_1',
        title: 'Pesquisa Histórica — Ferrovia 1978',
        category: 'pesquisa',
        updatedAt: yesterday,
        contentHtml:
          '<h2>Referências de Época</h2><p>Mapas ferroviários da década de 1970, protocolos de despacho noturno e gravadores cassete portáteis utilizados por repórteres da época.</p>',
      },
    ],
    whiteboards: [
      {
        id: 'wb_estrutura',
        title: 'Quadro de Estrutura — 3 Atos',
        updatedAt: now,
        items: [
          {
            id: 'wbi_1',
            kind: 'sticky',
            x: 80,
            y: 90,
            width: 220,
            height: 140,
            text: 'ATO I: Descoberta da fita 14/09/78 na estação prestes a ser demolida.',
            color: '#FEF3C7',
          },
          {
            id: 'wbi_2',
            kind: 'sticky',
            x: 370,
            y: 90,
            width: 220,
            height: 140,
            text: 'PONTO DE VIRADA: A voz na fita menciona o nome de Arthur.',
            color: '#DBEAFE',
          },
          {
            id: 'wbi_3',
            kind: 'sticky',
            x: 660,
            y: 90,
            width: 220,
            height: 140,
            text: 'ATO III: Confronto na plataforma 4 antes da primeira escavadeira entrar.',
            color: '#FCE7F3',
          },
        ],
        connectors: [
          { id: 'wbc_1', fromId: 'wbi_1', toId: 'wbi_2', label: 'Incidente' },
          { id: 'wbc_2', fromId: 'wbi_2', toId: 'wbi_3', label: 'Clímax' },
        ],
      },
    ],
    characters: [
      {
        id: charClaraId,
        name: 'Clara Mendes',
        role: 'Protagonista',
        age: '34 anos',
        avatarUrl: '',
        psychologicalProfile: 'Metódica, obstinada e reservada. Prefere documentos a pessoas porque papéis não omitem o passado.',
        dramaticArc: 'Deixa de buscar apenas provas materiais e aprende a lidar com a verdade emocional sobre sua família.',
        motivations: 'Descobrir o que aconteceu com seu avô em setembro de 1978.',
        conflicts: 'Falta de tempo até a demolição e desconfiança em relação a Arthur.',
        customFields: [
          { id: 'cf_1', label: 'Profissão', value: 'Arquivista Histórica' },
          { id: 'cf_2', label: 'Objeto-chave', value: 'Gravador cassete portátil' },
        ],
        updatedAt: now,
      },
      {
        id: charArthurId,
        name: 'Arthur Nogueira',
        role: 'Aliado Ambíguo',
        age: '62 anos',
        avatarUrl: '',
        psychologicalProfile: 'Calmo, protetor e marcado pela culpa de ter se calado quando era jovem.',
        dramaticArc: 'Rompe décadas de silêncio para ajudar Clara a encerrar o mistério.',
        motivations: 'Proteger a memória da estação e reparar uma omissão antiga.',
        conflicts: 'Medo de destruir a imagem que Clara tem do próprio avô.',
        customFields: [{ id: 'cf_3', label: 'Profissão', value: 'Vigia noturno e ex-telegrafista' }],
        updatedAt: now,
      },
      {
        id: charHelenaId,
        name: 'Helena Mendes',
        role: 'Mãe de Clara',
        age: '59 anos',
        avatarUrl: '',
        psychologicalProfile: 'Pragmática e avessa a revisitar traumas familiares.',
        dramaticArc: 'Aceita ouvir a gravação junto com a filha no desfecho.',
        motivations: 'Manter a estabilidade da família.',
        conflicts: 'Acredita que o passado deve permanecer enterrado.',
        customFields: [],
        updatedAt: yesterday,
      },
    ],
    familyTrees: [
      {
        id: 'ft_mendes',
        title: 'Família Mendes & Vínculos',
        updatedAt: now,
        nodes: [
          {
            id: 'fn_avo',
            type: 'personNode',
            position: { x: 260, y: 40 },
            data: { label: 'Vicente Mendes', role: 'Avô desaparecido', relationTag: 'Patriarca', birthYear: '1932' },
          },
          {
            id: 'fn_helena',
            type: 'personNode',
            position: { x: 120, y: 210 },
            data: {
              label: 'Helena Mendes',
              role: 'Mãe de Clara',
              relationTag: 'Filha',
              characterId: charHelenaId,
            },
          },
          {
            id: 'fn_arthur',
            type: 'personNode',
            position: { x: 430, y: 210 },
            data: {
              label: 'Arthur Nogueira',
              role: 'Ex-aprendiz',
              relationTag: 'Testemunha',
              characterId: charArthurId,
            },
          },
          {
            id: 'fn_clara',
            type: 'personNode',
            position: { x: 120, y: 380 },
            data: {
              label: 'Clara Mendes',
              role: 'Protagonista',
              relationTag: 'Neta',
              characterId: charClaraId,
            },
          },
        ],
        edges: [
          { id: 'fe_1', source: 'fn_avo', target: 'fn_helena', label: 'Pai / Filha' },
          { id: 'fe_2', source: 'fn_avo', target: 'fn_arthur', label: 'Mentor' },
          { id: 'fe_3', source: 'fn_helena', target: 'fn_clara', label: 'Mãe / Filha' },
        ],
      },
    ],
    mindMaps: [
      {
        id: 'mm_temas',
        title: 'Temas e Subtramas',
        updatedAt: now,
        nodes: [
          { id: 'mm_root', type: 'mindNode', position: { x: 320, y: 180 }, data: { label: 'Memória vs. Apagamento', level: 0 } },
          { id: 'mm_1', type: 'mindNode', position: { x: 40, y: 70 }, data: { label: 'Demolição da Estação', level: 1 } },
          { id: 'mm_2', type: 'mindNode', position: { x: 40, y: 280 }, data: { label: 'Fita Cassete 1978', level: 1 } },
          { id: 'mm_3', type: 'mindNode', position: { x: 610, y: 100 }, data: { label: 'Silêncio Familiar', level: 1 } },
          { id: 'mm_4', type: 'mindNode', position: { x: 610, y: 270 }, data: { label: 'Redenção de Arthur', level: 1 } },
        ],
        edges: [
          { id: 'mme_1', source: 'mm_root', target: 'mm_1' },
          { id: 'mme_2', source: 'mm_root', target: 'mm_2' },
          { id: 'mme_3', source: 'mm_root', target: 'mm_3' },
          { id: 'mme_4', source: 'mm_root', target: 'mm_4' },
        ],
      },
    ],
  }

  const tvProject: Project = {
    id: 'proj_tv_frequencia_zero',
    title: 'Frequência Zero',
    synopsis:
      'Em uma cidade costeira isolada por tempestades magnéticas, uma operadora de rádio comunitária começa a captar transmissões vindas de seis horas no futuro.',
    type: 'tv',
    isFavorite: false,
    createdAt: yesterday,
    updatedAt: yesterday,
    seasons: [
      {
        id: 'season_1',
        number: 1,
        title: 'Temporada 1',
        episodes: [
          {
            id: 'ep_1_1',
            number: 1,
            code: 'T01E01',
            title: 'Piloto — O Sinal',
            status: 'em_revisao',
            updatedAt: yesterday,
            script: {
              id: 'script_ep_1_1',
              title: 'T01E01 — Piloto: O Sinal',
              updatedAt: yesterday,
              blocks: [
                { id: 'tv_b1', type: 'scene_heading', text: 'EXT. TORRE DE RÁDIO - NOITE' },
                {
                  id: 'tv_b2',
                  type: 'action',
                  text: 'Relâmpagos silenciosos cortam o horizonte sobre o mar. A antena metálica vibra sob o vento constante.',
                },
                { id: 'tv_b3', type: 'scene_heading', text: 'INT. CABINE DE TRANSMISSÃO - CONTÍNUO' },
                {
                  id: 'tv_b4',
                  type: 'action',
                  text: 'NINA (29) ajusta o dial analógico. A estática cessa abruptamente. Uma voz idêntica à sua ecoa nos monitores.',
                },
                { id: 'tv_b5', type: 'character', text: 'VOZ NO RÁDIO' },
                { id: 'tv_b6', type: 'dialogue', text: 'Não abra a comporta do cais às quatro da manhã. Repito: não abra.' },
              ],
            },
          },
          {
            id: 'ep_1_2',
            number: 2,
            code: 'T01E02',
            title: 'Eco de Maré',
            status: 'rascunho',
            updatedAt: yesterday,
            script: {
              id: 'script_ep_1_2',
              title: 'T01E02 — Eco de Maré',
              updatedAt: yesterday,
              blocks: [
                { id: 'tv2_b1', type: 'scene_heading', text: 'EXT. CAIS MUNICIPAL - AMANHECER' },
                { id: 'tv2_b2', type: 'action', text: 'Neblina densa cobre os barcos atracados. Nina chega sem fôlego.' },
              ],
            },
          },
        ],
      },
    ],
    documents: [
      {
        id: 'doc_biblia_tv',
        title: 'Bíblia da Série — Visão Geral',
        category: 'argumento',
        updatedAt: yesterday,
        contentHtml:
          '<h1>Frequência Zero — Bíblia de Série</h1><p>Drama de mistério em 8 episódios de 50 minutos. Cada episódio cobre uma janela de 6 horas entre o recebimento da transmissão e o evento anunciado.</p>',
      },
    ],
    whiteboards: [],
    characters: [
      {
        id: 'char_nina',
        name: 'Nina Prado',
        role: 'Protagonista',
        age: '29 anos',
        avatarUrl: '',
        psychologicalProfile: 'Curiosa, intuitiva e técnica de som autodidata.',
        dramaticArc: 'De observadora solitária na torre de rádio a líder improvisada da comunidade.',
        motivations: 'Entender a origem do sinal antes que alguém se fira.',
        conflicts: 'Ninguém acredita nas gravações até o primeiro evento se confirmar.',
        customFields: [{ id: 'cf_tv_1', label: 'Frequência', value: '98.7 FM' }],
        updatedAt: yesterday,
      },
    ],
    familyTrees: [],
    mindMaps: [],
  }

  return [cinemaProject, tvProject]
}
