export type SpeechAccent = 'en-CA' | 'en-US' | 'en-GB';

export interface BilingualText {
  pt: string;
  en: string;
}

export interface NarrativeTenseExample {
  en: string;
  pt: string;
  highlight: string;
  accent: SpeechAccent;
  context: BilingualText;
}

export interface NarrativeTense {
  id: 'past-simple' | 'past-continuous' | 'past-perfect';
  name: string;
  ptName: string;
  formula: string;
  role: BilingualText;
  explanation: BilingualText;
  signalWords: string[];
  examples: NarrativeTenseExample[];
}

export interface PhrasalVerbItem {
  verb: string;
  pt: string;
  meaningEn: string;
  exampleEn: string;
  examplePt: string;
  accent: SpeechAccent;
}

export interface RegionalComparisonItem {
  id: string;
  category: 'spelling' | 'vocabulary';
  concept: BilingualText;
  ca: string;
  us: string;
  uk: string;
  speakCa: string;
  speakUs: string;
  speakUk: string;
  note: BilingualText;
}

export interface GrammarReference {
  id: string;
  title: string;
  url: string;
  regionLabel: string;
  description: BilingualText;
}

export const NARRATIVE_TENSES: NarrativeTense[] = [
  {
    id: 'past-simple',
    name: 'Past Simple',
    ptName: 'Passado Simples',
    formula: 'Subject + verb-ed / irregular past',
    role: {
      pt: 'A espinha dorsal da narrativa: ações concluídas em sequência.',
      en: 'The backbone of storytelling: completed actions in sequence.',
    },
    explanation: {
      pt: 'Usado para narrar os eventos principais da história em ordem cronológica. Quando um fato acontece e termina no passado, o Past Simple move a narrativa para frente.',
      en: 'Used to recount the main events of a historical narrative in chronological order. Each completed action moves the story forward.',
    },
    signalWords: ['in 1867', 'yesterday', 'then', 'that autumn', 'afterward'],
    examples: [
      {
        en: 'In July 1867, four British colonies united and formed the Dominion of Canada.',
        pt: 'Em julho de 1867, quatro colônias britânicas se uniram e formaram o Domínio do Canadá.',
        highlight: 'united and formed',
        accent: 'en-CA',
        context: { pt: 'Canadá · Confederação', en: 'Canada · Confederation' },
      },
      {
        en: 'The delegates signed the treaty in London and sailed home before winter.',
        pt: 'Os delegados assinaram o tratado em Londres e velejaram de volta para casa antes do inverno.',
        highlight: 'signed ... sailed',
        accent: 'en-GB',
        context: { pt: 'Reino Unido · Diplomacia', en: 'United Kingdom · Diplomacy' },
      },
    ],
  },
  {
    id: 'past-continuous',
    name: 'Past Continuous',
    ptName: 'Passado Contínuo',
    formula: 'Subject + was / were + verb-ing',
    role: {
      pt: 'O cenário de fundo: ações em andamento quando algo acontece.',
      en: 'The background scenery: ongoing actions interrupted by a key event.',
    },
    explanation: {
      pt: 'Descreve o ambiente, o clima ou uma ação que estava acontecendo no momento em que um evento principal (no Past Simple) interrompeu a cena.',
      en: 'Sets the atmosphere or describes an activity already in progress when a decisive Past Simple event occurred.',
    },
    signalWords: ['while', 'as', 'at the time', 'all morning', 'when'],
    examples: [
      {
        en: 'Crowds were gathering outside Parliament while the bells began to ring.',
        pt: 'Multidões estavam se reunindo diante do Parlamento enquanto os sinos começaram a tocar.',
        highlight: 'were gathering',
        accent: 'en-GB',
        context: { pt: 'Reino Unido · Westminster', en: 'United Kingdom · Westminster' },
      },
      {
        en: 'Pioneers were crossing the prairie when an early blizzard struck the wagon train.',
        pt: 'Os pioneiros estavam atravessando a pradaria quando uma nevasca precoce atingiu a caravana.',
        highlight: 'were crossing',
        accent: 'en-US',
        context: { pt: 'EUA · Fronteira Oeste', en: 'USA · Western Frontier' },
      },
    ],
  },
  {
    id: 'past-perfect',
    name: 'Past Perfect',
    ptName: 'Passado Perfeito',
    formula: 'Subject + had + past participle',
    role: {
      pt: 'O passado antes do passado: causas e antecedentes de um marco.',
      en: 'The past before the past: earlier causes and prior context.',
    },
    explanation: {
      pt: 'Indica que um evento já havia ocorrido antes de outro momento no passado. É essencial em textos históricos para explicar origens, tratados anteriores ou decisões prévias.',
      en: 'Shows that one event happened before another past reference point. Historians rely on it to explain prior treaties, causes, or earlier journeys.',
    },
    signalWords: ['before', 'by the time', 'already', 'previously', 'until then'],
    examples: [
      {
        en: 'By the time the railway reached the Pacific, workers had laid thousands of kilometres of track.',
        pt: 'Quando a ferrovia chegou ao Pacífico, os trabalhadores já haviam assentado milhares de quilômetros de trilhos.',
        highlight: 'had laid',
        accent: 'en-CA',
        context: { pt: 'Canadá · Ferrovia Transcontinental', en: 'Canada · Transcontinental Railway' },
      },
      {
        en: 'She spoke with quiet confidence because she had studied constitutional law for years.',
        pt: 'Ela falou com serena confiança porque havia estudado direito constitucional por anos.',
        highlight: 'had studied',
        accent: 'en-US',
        context: { pt: 'EUA · Direitos Civis', en: 'USA · Civic Rights' },
      },
    ],
  },
];

export const PHRASAL_VERBS: PhrasalVerbItem[] = [
  {
    verb: 'set out',
    pt: 'partir em jornada / iniciar uma expedição',
    meaningEn: 'To begin a journey or an ambitious historical undertaking.',
    exampleEn: 'In May 1804, Lewis and Clark set out from St. Louis to map the western rivers.',
    examplePt: 'Em maio de 1804, Lewis e Clark partiram de St. Louis para mapear os rios do oeste.',
    accent: 'en-US',
  },
  {
    verb: 'break out',
    pt: 'eclodir / irromper repentinamente',
    meaningEn: 'To start suddenly, especially a war, fire, or widespread unrest.',
    exampleEn: 'When war broke out in August 1914, volunteers across the Commonwealth enlisted within days.',
    examplePt: 'Quando a guerra eclodiu em agosto de 1914, voluntários de toda a Commonwealth se alistaram em poucos dias.',
    accent: 'en-GB',
  },
  {
    verb: 'carry on',
    pt: 'continuar / prosseguir apesar das dificuldades',
    meaningEn: 'To continue doing something steadily despite hardship or interruption.',
    exampleEn: 'Even during the darkest nights of the Blitz, London librarians carried on lending books.',
    examplePt: 'Mesmo nas noites mais sombrias da Blitz, os bibliotecários de Londres continuaram emprestando livros.',
    accent: 'en-GB',
  },
  {
    verb: 'turn into',
    pt: 'transformar-se em / tornar-se',
    meaningEn: 'To change gradually or decisively into a different state or institution.',
    exampleEn: 'A small fur-trading post along the St. Lawrence turned into a bustling port city.',
    examplePt: 'Um pequeno posto de comércio de peles ao longo do rio São Lourenço transformou-se em uma cidade portuária movimentada.',
    accent: 'en-CA',
  },
  {
    verb: 'bring about',
    pt: 'provocar / resultar em / trazer à tona uma mudança',
    meaningEn: 'To cause a significant social, political, or economic change to happen.',
    exampleEn: 'Decades of peaceful petitions helped bring about voting reforms in Parliament.',
    examplePt: 'Décadas de petições pacíficas ajudaram a provocar reformas eleitorais no Parlamento.',
    accent: 'en-GB',
  },
  {
    verb: 'hold out',
    pt: 'resistir / aguentar firme',
    meaningEn: 'To endure under pressure or refuse to surrender during a difficult period.',
    exampleEn: 'The remote garrison held out through the harsh winter until supply ships arrived.',
    examplePt: 'A guarnição remota resistiu durante o inverno rigoroso até a chegada dos navios de suprimentos.',
    accent: 'en-CA',
  },
  {
    verb: 'pass down',
    pt: 'transmitir entre gerações / legar',
    meaningEn: 'To hand knowledge, stories, or traditions from one generation to the next.',
    exampleEn: 'Elders passed down oral histories of the northern lakes long before printed maps existed.',
    examplePt: 'Os anciãos transmitiram histórias orais dos lagos do norte muito antes de existirem mapas impressos.',
    accent: 'en-CA',
  },
  {
    verb: 'stand up for',
    pt: 'defender / lutar em favor de',
    meaningEn: 'To defend a principle, community, or right courageously in public.',
    exampleEn: 'Reformers stood up for free public schools so every child could learn to read.',
    examplePt: 'Os reformadores defenderam escolas públicas gratuitas para que toda criança pudesse aprender a ler.',
    accent: 'en-US',
  },
];

export const REGIONAL_COMPARISONS: RegionalComparisonItem[] = [
  // Spelling
  {
    id: 'colour-color',
    category: 'spelling',
    concept: { pt: 'Cor (sufixo -our vs -or)', en: 'Suffix -our vs -or' },
    ca: 'colour',
    us: 'color',
    uk: 'colour',
    speakCa: 'colour',
    speakUs: 'color',
    speakUk: 'colour',
    note: {
      pt: 'O inglês canadense segue a ortografia britânica em palavras terminadas em -our (honour, harbour, neighbour).',
      en: 'Canadian English follows British spelling for -our words (honour, harbour, neighbour).',
    },
  },
  {
    id: 'centre-center',
    category: 'spelling',
    concept: { pt: 'Centro (sufixo -re vs -er)', en: 'Suffix -re vs -er' },
    ca: 'centre',
    us: 'center',
    uk: 'centre',
    speakCa: 'centre',
    speakUs: 'center',
    speakUk: 'centre',
    note: {
      pt: 'O mesmo padrão vale para theatre, metre e kilometre no Canadá e no Reino Unido.',
      en: 'The same -re pattern appears in theatre, metre, and kilometre across Canada and the UK.',
    },
  },
  {
    id: 'labour-labor',
    category: 'spelling',
    concept: { pt: 'Trabalho / Movimento trabalhista', en: 'Work / Labour movement' },
    ca: 'labour',
    us: 'labor',
    uk: 'labour',
    speakCa: 'labour',
    speakUs: 'labor',
    speakUk: 'labour',
    note: {
      pt: 'Frequente em textos sobre história industrial, sindicatos e o feriado de Labour Day / Labor Day.',
      en: 'Common in industrial history, unions, and civic holidays (Labour Day vs. Labor Day).',
    },
  },
  {
    id: 'travelled-traveled',
    category: 'spelling',
    concept: { pt: 'Viajou (duplicação do -l)', en: 'Doubled -l in past tense' },
    ca: 'travelled',
    us: 'traveled',
    uk: 'travelled',
    speakCa: 'travelled',
    speakUs: 'traveled',
    speakUk: 'travelled',
    note: {
      pt: 'CA e UK dobram o "l" em verbos como travelled, cancelled e labelled; os EUA usam um único "l".',
      en: 'CA and UK double the final "l" in travelled, cancelled, and labelled; US uses a single "l".',
    },
  },
  {
    id: 'defence-defense',
    category: 'spelling',
    concept: { pt: 'Defesa (-ce vs -se)', en: 'Noun ending -ce vs -se' },
    ca: 'defence',
    us: 'defense',
    uk: 'defence',
    speakCa: 'defence',
    speakUs: 'defense',
    speakUk: 'defence',
    note: {
      pt: 'Também aparece em documentos oficiais: Department of National Defence (CA) vs. Department of Defense (US).',
      en: 'Visible in official titles: Department of National Defence (CA) vs. Department of Defense (US).',
    },
  },
  // Vocabulary
  {
    id: 'lift-elevator',
    category: 'vocabulary',
    concept: { pt: 'Elevador', en: 'Vertical cabin in a building' },
    ca: 'elevator',
    us: 'elevator',
    uk: 'lift',
    speakCa: 'elevator',
    speakUs: 'elevator',
    speakUk: 'lift',
    note: {
      pt: 'No vocabulário cotidiano, o Canadá costuma alinhar-se à América do Norte, mesmo mantendo ortografia britânica.',
      en: 'In everyday vocabulary, Canada often aligns with North American terms while keeping British spelling.',
    },
  },
  {
    id: 'loonie-buck-quid',
    category: 'vocabulary',
    concept: { pt: 'Unidade informal de moeda', en: 'Informal unit of currency' },
    ca: 'loonie / buck',
    us: 'buck',
    uk: 'quid',
    speakCa: 'loonie',
    speakUs: 'buck',
    speakUk: 'quid',
    note: {
      pt: '"Loonie" vem da ave aquática (loon) gravada na moeda canadense de 1 dólar desde 1987.',
      en: '"Loonie" comes from the common loon bird engraved on the Canadian one-dollar coin since 1987.',
    },
  },
  {
    id: 'flat-apartment',
    category: 'vocabulary',
    concept: { pt: 'Apartamento', en: 'Residential unit in a building' },
    ca: 'apartment',
    us: 'apartment',
    uk: 'flat',
    speakCa: 'apartment',
    speakUs: 'apartment',
    speakUk: 'flat',
    note: {
      pt: 'Em narrativas londrinas do século XIX e XX, "flat" é o termo padrão para moradia urbana.',
      en: 'In 19th- and 20th-century London narratives, "flat" is the standard term for an urban residence.',
    },
  },
  {
    id: 'autumn-fall',
    category: 'vocabulary',
    concept: { pt: 'Outono', en: 'Season between summer and winter' },
    ca: 'autumn / fall',
    us: 'fall',
    uk: 'autumn',
    speakCa: 'autumn',
    speakUs: 'fall',
    speakUk: 'autumn',
    note: {
      pt: 'No Canadá, ambas as formas são naturais; "autumn" tem tom mais literário e "fall" é comum na fala diária.',
      en: 'Both are natural in Canada; "autumn" feels more literary while "fall" is common in everyday speech.',
    },
  },
  {
    id: 'queue-lineup-line',
    category: 'vocabulary',
    concept: { pt: 'Fila de pessoas', en: 'People waiting in order' },
    ca: 'line-up / line',
    us: 'line',
    uk: 'queue',
    speakCa: 'line-up',
    speakUs: 'line',
    speakUk: 'queue',
    note: {
      pt: 'Canadenses frequentemente dizem "stand in a line-up"; britânicos usam "queue" tanto como substantivo quanto verbo.',
      en: 'Canadians often say "line-up"; British speakers use "queue" as both a noun and a verb.',
    },
  },
  {
    id: 'lorry-truck',
    category: 'vocabulary',
    concept: { pt: 'Caminhão', en: 'Heavy cargo vehicle' },
    ca: 'truck',
    us: 'truck',
    uk: 'lorry',
    speakCa: 'truck',
    speakUs: 'truck',
    speakUk: 'lorry',
    note: {
      pt: 'Em relatos britânicos da Segunda Guerra e do pós-guerra, "lorry" designa caminhões de carga e transporte.',
      en: 'In British wartime and post-war accounts, "lorry" is the standard word for a heavy transport vehicle.',
    },
  },
];

export const GRAMMAR_REFERENCES: GrammarReference[] = [
  {
    id: 'british-council',
    title: 'British Council LearnEnglish Grammar',
    url: 'https://learnenglish.britishcouncil.org/grammar',
    regionLabel: 'EN-UK',
    description: {
      pt: 'Explicações claras por nível CEFR (A1–C1) sobre tempos verbais, conectores e prática guiada.',
      en: 'Clear CEFR-graded explanations (A1–C1) covering narrative tenses, clauses, and guided practice.',
    },
  },
  {
    id: 'cambridge-grammar',
    title: 'Cambridge Dictionary Grammar',
    url: 'https://dictionary.cambridge.org/grammar/british-grammar/',
    regionLabel: 'EN-UK / Global',
    description: {
      pt: 'Referência detalhada de gramática descritiva com notas de uso entre inglês britânico e norte-americano.',
      en: 'Authoritative descriptive grammar reference with usage notes comparing British and North American English.',
    },
  },
  {
    id: 'oxford-learners',
    title: "Oxford Learner's Dictionaries",
    url: 'https://www.oxfordlearnersdictionaries.com/',
    regionLabel: 'EN-UK / EN-US',
    description: {
      pt: 'Dicionário essencial para estudantes com áudio em sotaque britânico e americano, IPA e phrasal verbs.',
      en: 'Learner-focused dictionary featuring British and American audio, IPA transcriptions, and phrasal verbs.',
    },
  },
  {
    id: 'purdue-owl',
    title: 'Purdue OWL Grammar',
    url: 'https://owl.purdue.edu/owl/general_writing/grammar/index.html',
    regionLabel: 'EN-US',
    description: {
      pt: 'Guia acadêmico da Universidade Purdue sobre clareza sintática, pontuação e estilo em inglês americano.',
      en: 'Purdue University writing lab reference on sentence clarity, verb tense consistency, and American usage.',
    },
  },
  {
    id: 'termium-plus',
    title: 'TERMIUM Plus — Government of Canada',
    url: 'https://www.btb.termiumplus.gc.ca/',
    regionLabel: 'EN-CA',
    description: {
      pt: 'Banco terminológico oficial do Governo do Canadá, ideal para conferir ortografia e vocabulário cívico canadense.',
      en: 'Official terminology and linguistic data bank of the Government of Canada for Canadian spelling and civic terms.',
    },
  },
];
