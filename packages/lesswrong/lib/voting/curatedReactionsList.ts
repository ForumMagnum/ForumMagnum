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
  'offtopic',   'coveredAlready2',
  'write-a-post',
  'what', 'curiosity',
  'yes', 'no', 'good-paraphrase', 'bad-paraphrase',
  'failing-to-parse',
 
 
 
 
 
 
  'strawman-scarecrow', 'steelman',
  'misquote-solid-strike', 'misquote-corner-cross',
  'respect', 'respect-full-face', 'respect-round-face',
  'positive-sum-trade-hands', 'positive-sum-trade-arrows',
  'shoggoth',
 
  'destroyed-by-truth', 'destroyed-by-truth-torch', 'destroyed-by-truth-engulfed', 'destroyed-by-truth-mask', 'destroyed-by-truth-bubble', 'destroyed-by-truth-glasses', 'destroyed-by-truth-castle', 'destroyed-by-truth-crown',
  'honorable',
  'dishonorable',
  'not-responding-open-to-bids',
  'big-if-true',
  'helpful',
  'galaxy-brained',
  'misleading-compass', 'misleading-graph', 'good-work-crossed-tools', 'good-work-crossed-tools-rounded', 'good-work-crossed-tools-classic', 'good-work-crossed-tools-lined', 'good-work-toolbox',
];

export const listViewSectionC = [
  'strong-argument', 'weak-argument',
  'crux',            'notacrux',
  'hitsTheMark',     'miss',
  'strawman',        'nitpick', 
  'addc',            'bet',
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
  'heart', 'coveredAlready2', 'beautiful','goodpoint', 'strawman',    'addc',   'llm-smell', 'scholarship', 'unnecessarily-combative', 
  'thanks','hat',             'nitpick',  'offtopic',  'facilitation','bowels', 'typo',      'bet',          'sneer', 
  'write-a-post', 'what', 'curiosity', 'yes', 'no', 'good-paraphrase', 'bad-paraphrase',
  'failing-to-parse',
 
 
 
 
 
 
  'strawman-scarecrow', 'steelman',
  'misquote-solid-strike', 'misquote-corner-cross',
  'respect', 'respect-full-face', 'respect-round-face',
  'positive-sum-trade-hands', 'positive-sum-trade-arrows',
  'shoggoth',
 
  'destroyed-by-truth', 'destroyed-by-truth-torch', 'destroyed-by-truth-engulfed', 'destroyed-by-truth-mask', 'destroyed-by-truth-bubble', 'destroyed-by-truth-glasses', 'destroyed-by-truth-castle', 'destroyed-by-truth-crown',
  'honorable',
  'dishonorable',
  'not-responding-open-to-bids',
  'big-if-true',
  'helpful',
  'galaxy-brained',
  'misleading-compass', 'misleading-graph', 'good-work-crossed-tools', 'good-work-crossed-tools-rounded', 'good-work-crossed-tools-classic', 'good-work-crossed-tools-lined', 'good-work-toolbox',
];

export const likelihoods = [
  '1percent', '10percent', '25percent', '40percent', '50percent', '60percent', '75percent', '90percent', '99percent',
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
    ...likelihoods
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
