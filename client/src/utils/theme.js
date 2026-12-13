export const RANKS = ['Word Explorer','Vocabulary Scout','Language Adventurer','Word Strategist','Lexicon Master','Vocabulary Legend'];
export const getRank = (level) => RANKS[Math.min(Math.floor((level - 1) / 4), RANKS.length - 1)];
export const getLevel = (xp) => Math.floor((xp || 0) / 1000) + 1;
export const getXPInLevel = (xp) => (xp || 0) % 1000;
export const getAccuracy = (user) => user?.total_answers > 0 ? Math.round((user.correct_answers / user.total_answers) * 100) + '%' : '—';
