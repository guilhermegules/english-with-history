import type { RegionTag } from '../lib/storage';
import type { SpeechAccent } from './foundations';

export interface CivicVocabItem {
  term: string;
  ipa: string;
  region: RegionTag;
  pos: string;
  pt: string;
  definition: string;
  exampleEn: string;
  examplePt: string;
  accent: SpeechAccent;
}

export const CIVIC_VOCABULARY: CivicVocabItem[] = [
  {
    term: 'Commonwealth',
    ipa: '/ˈkɒm.ən.welθ/',
    region: 'UK',
    pos: 'noun',
    pt: 'Comunidade de Nações / bem comum político',
    definition:
      'A voluntary association of independent states with historical ties to Britain, or a political community founded for the public good.',
    exampleEn:
      'Delegations from across the Commonwealth gathered in London to discuss trade and shared institutions.',
    examplePt:
      'Delegações de toda a Commonwealth se reuniram em Londres para discutir comércio e instituições compartilhadas.',
    accent: 'en-GB',
  },
  {
    term: 'Frontier',
    ipa: '/frʌnˈtɪr/',
    region: 'US',
    pos: 'noun',
    pt: 'Fronteira / região limítrofe de expansão',
    definition:
      'The outer edge of settled territory or a border between regions, often associated in North American history with westward settlement.',
    exampleEn:
      'Small wooden towns grew rapidly along the western frontier wherever the railroad opened a new station.',
    examplePt:
      'Pequenas cidades de madeira cresceram rapidamente ao longo da fronteira oeste onde quer que a ferrovia abrisse uma nova estação.',
    accent: 'en-US',
  },
  {
    term: 'Parliament',
    ipa: '/ˈpɑː.lə.mənt/',
    region: 'UK',
    pos: 'noun',
    pt: 'Parlamento',
    definition:
      'The supreme legislative assembly where elected representatives debate laws, oversee the government, and approve public budgets.',
    exampleEn:
      'After weeks of fierce debate in Parliament, the bill received royal assent and became law.',
    examplePt:
      'Após semanas de intenso debate no Parlamento, o projeto de lei recebeu sanção real e tornou-se lei.',
    accent: 'en-GB',
  },
  {
    term: 'Confederation',
    ipa: '/kənˌfed.əˈreɪ.ʃən/',
    region: 'CA',
    pos: 'noun',
    pt: 'Confederação',
    definition:
      'The union of separate provinces or colonies into a single federal state; in Canada, specifically the historic union of 1867.',
    exampleEn:
      'Confederation brought Ontario, Quebec, Nova Scotia, and New Brunswick together under one federal parliament.',
    examplePt:
      'A Confederação reuniu Ontário, Quebec, Nova Escócia e Nova Brunswick sob um único parlamento federal.',
    accent: 'en-CA',
  },
  {
    term: 'Sovereignty',
    ipa: '/ˈsɒv.rən.ti/',
    region: 'ALL',
    pos: 'noun',
    pt: 'Soberania',
    definition:
      'The supreme authority of a nation or people to govern themselves independently without external control.',
    exampleEn:
      'Treaties signed in the twentieth century recognized the full diplomatic sovereignty of the young nation.',
    examplePt:
      'Tratados assinados no século XX reconheceram a plena soberania diplomática da jovem nação.',
    accent: 'en-CA',
  },
  {
    term: 'Charter',
    ipa: '/ˈtʃɑːr.tər/',
    region: 'CA',
    pos: 'noun',
    pt: 'Carta constitucional / estatuto fundamental',
    definition:
      'A formal written document that establishes an institution or guarantees fundamental civic rights and freedoms.',
    exampleEn:
      'The 1982 Charter of Rights and Freedoms placed civil liberties at the heart of Canadian constitutional law.',
    examplePt:
      'A Carta de Direitos e Liberdades de 1982 colocou as liberdades civis no centro do direito constitucional canadense.',
    accent: 'en-CA',
  },
  {
    term: 'Armistice',
    ipa: '/ˈɑː.mɪ.stɪs/',
    region: 'ALL',
    pos: 'noun',
    pt: 'Armistício / cessar-fogo formal',
    definition:
      'A formal agreement between opposing sides in a war to stop fighting, often paving the way for peace negotiations.',
    exampleEn:
      'When the armistice took effect on 11 November 1918, silence fell across the trenches for the first time in years.',
    examplePt:
      'Quando o armistício entrou em vigor em 11 de novembro de 1918, o silêncio tomou conta das trincheiras pela primeira vez em anos.',
    accent: 'en-GB',
  },
  {
    term: 'Suffrage',
    ipa: '/ˈsʌf.rɪdʒ/',
    region: 'US',
    pos: 'noun',
    pt: 'Sufrágio / direito ao voto',
    definition:
      'The legal right to vote in political elections, expanded through decades of organized civic campaigns.',
    exampleEn:
      'Years of marches and petitions secured women’s suffrage in national elections.',
    examplePt:
      'Anos de marchas e petições garantiram o sufrágio feminino nas eleições nacionais.',
    accent: 'en-US',
  },
];
