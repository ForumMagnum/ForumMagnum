import { namesAttachedReactions, NamesAttachedReactionType } from './reactions';
import uniq from 'lodash/uniq';

// List View Sections
export const listPrimary = [
  'agree', 'disagree', 'important', 'dontUnderstand', 'plus', 'shrug', 'thumbs-up', 'thumbs-down', 'seen', 
];

export const listEmotions = [
  'smile', 'laugh', 'sad', 'disappointed', 'confused', 'thinking', 'oops', 'surprise', 'excitement', 
];

export const listViewSectionB = [
  'changemind', 'changed-mind-on-point',
  'heart',      'goodpoint',
  'thanks',     'typo',      
  'why',        'resolved',  
  'beautiful',  'hat', 
  'write-a-post',
];

export const listViewSectionC = [
  'strong-argument', 'weak-argument',
  'crux',            'notacrux',
  'hitsTheMark',     'miss',
  'strawman',        'addc',
  'llm-smell',       'bowels', 
  'moloch',          'paperclip',
];

export const listViewSectionD = [
  'clear',        'muddled', 
  'scholarship',  'facilitation', 
  'concrete',     'examples',
  'scout',        'soldier',
  'unnecessarily-combative', 'sneer', 
];

// Grid View Sections
export const gridPrimary = [
  'agree', 'disagree', 'important', 'dontUnderstand', 'plus', 'shrug', 'thumbs-up', 'thumbs-down', 'seen',  
];

export const gridEmotions = [
  'smile', 'laugh', 'sad', 'disappointed', 'confused', 'thinking', 'oops', 'surprise', 'excitement',  
];

export const gridSectionB = [
  'changemind',           'strong-argument', 'crux',     'hitsTheMark', 'clear',   'concrete',  'scout',  'moloch',    'why',
  'changed-mind-on-point','weak-argument',   'notacrux', 'miss',        'muddled', 'examples',  'soldier','paperclip', 'resolved', 
  
  
];

export const gridSectionC = [
  'heart', 'beautiful', 'goodpoint',    'strawman', 'addc', 'llm-smell', 'scholarship', 'unnecessarily-combative', 
  'thanks','hat',       'facilitation', 'bowels',   'typo', 'sneer', 
  'write-a-post',
];

export const likelihoods = [
  '1percent', '10percent', '25percent', '40percent', '50percent', '60percent', '75percent', '90percent', '99percent',
];

// New, experimental reactions, which have a view of their own in the palette
export const newReactionSections: {title: string, names: string[]}[] = [
  {
    title: "New reacts",
    names: [
      'write-a-post',     'big-if-true',
      'helpful',          'galaxy-brained',
      'failing-to-parse', 'forgiven',
    ],
  },
  {
    title: "Pairs",
    names: [
      'good-paraphrase', 'bad-paraphrase',
      'steelman',        'strawman-scarecrow',
      'honorable',       'dishonorable',
      'yes',             'no',
    ],
  },
  {
    title: "More",
    names: [
      'respect',                     'good-work',
      'misleading',                  'misquote',
      'bayes-point',                 'positive-sum-trade',
      'not-responding-open-to-bids', 'destroyed-by-truth',
      'what',                        'shoggoth',
      'sad-rat-dab',
    ],
  },
  {
    title: "The twelve virtues",
    names: [
      'virtue-curiosity',     'virtue-relinquishment',
      'virtue-lightness',     'virtue-evenness',
      'virtue-argument',      'virtue-empiricism',
      'virtue-simplicity',    'virtue-humility',
      'virtue-perfectionism', 'virtue-precision',
      'virtue-scholarship',   'virtue-void',
    ],
  },
];

export const getAllCuratedReactionNames = (): string[] => {
  return uniq([
    ...listPrimary,
    ...listEmotions,
    ...listViewSectionB,
    ...listViewSectionC,
    ...listViewSectionD,
    ...gridPrimary,
    ...gridEmotions,
    ...gridSectionB,
    ...gridSectionC,
    ...likelihoods,
    ...newReactionSections.flatMap(section => section.names),
  ]);
};

// Filter reactions to only include curated and non-deprecated ones
export const getCuratedActiveReactions = (searchText: string = ''): NamesAttachedReactionType[] => {
  const curatedNames = getAllCuratedReactionNames();
  const activeReacts = namesAttachedReactions.filter(r => 
    !r.deprecated && curatedNames.includes(r.name)
  );
  
  if (!searchText || !searchText.length) {
    return activeReacts;
  }
  
  const searchLower = searchText.toLowerCase();
  return activeReacts.filter(
    reaction => reaction.name.toLowerCase().startsWith(searchLower)
      || reaction.label.toLowerCase().startsWith(searchLower)
      || reaction.searchTerms?.some(searchTerm => searchTerm.toLowerCase().startsWith(searchLower))
  );
}; 
