import earlyBooks from './early-books.json' with {type:'json'};
const endpoint = typeof window === 'undefined' ? 'https://www.lesswrong.com/graphql' : new URL('/graphql', window.location.origin).href;
const fields = 'id:_id title score:baseScore postedAt user { displayName } coauthors { displayName }';
const listQuery = `query AnnualStacks($after:String!, $before:String!, $limit:Int!) {
  posts(selector:{new:{after:$after, before:$before, karmaThreshold:10}}, limit:$limit, enableTotal:true) {
    totalCount results { ${fields} }
  }
}`;
const winnersQuery = `query LibrarySelections {
  GetAllReviewWinners { ${fields} reviewWinner { reviewYear reviewRanking category } }
}`;
const bookQuery = `query PrintedBook($id:String!) {
  posts(selector:{default:{postIds:[$id]}}, limit:1) {
    results { ${fields} slug url debate reviewWinner { reviewYear } contents { html } }
  }
}`;
const dialogueQuery = `query PrintedDialogue($postId:String!) {
  comments(selector:{debateResponses:{postId:$postId}},limit:1000) {
    results { deleted user { displayName } contents { html } }
  }
}`;

async function forum(query, variables = {}) {
  const url = new URL(endpoint);
  url.searchParams.set('query', query);
  url.searchParams.set('variables', JSON.stringify(variables));
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(22000),
  });
  if (!response.ok) throw new Error(`LessWrong returned HTTP ${response.status}`);
  const result = await response.json();
  if (result.errors?.length) throw new Error(result.errors.map(error => error.message).join('. '));
  return result.data;
}

function metadata(post) {
  const names = [post.user, ...(post.coauthors ?? [])].map(user => user?.displayName).filter(Boolean);
  return {
    id: post.id, title: post.title, author: [...new Set(names)].join(', ') || 'Anonymous',
    score: post.score, postedAt: post.postedAt,
  };
}

async function loadPeriod(start, end) {
  const variables = { after: new Date(start).toISOString(), before: new Date(end).toISOString(), limit: 1500 };
  const { posts } = await forum(listQuery, variables);
  if (posts.results.length === posts.totalCount) return posts.results.map(metadata);
  const middle = Math.floor((start + end) / 2);
  if (end - start <= 86400000) throw new Error('LessWrong returned an incomplete day of posts');
  const earlier = await loadPeriod(start, middle);
  const later = await loadPeriod(middle, end);
  return earlier.concat(later);
}

let selections;
async function officialSelections() {
  const now = Date.now();
  if (selections?.expiresAt > now) return selections.pending;
  const pending = forum(winnersQuery).then(data => data.GetAllReviewWinners);
  selections = { pending, expiresAt: now + 3600000 };
  try {
    return await pending;
  } catch (error) {
    if (selections?.pending === pending) selections = undefined;
    throw error;
  }
}

const catalogs = new Map();
async function collectYear(year) {
  const quarters = [0, 3, 6, 9].map(month =>
    loadPeriod(Date.UTC(year, month, 1), Date.UTC(year, month + 3, 1)));
  const [periods, allWinners] = await Promise.all([Promise.all(quarters), year>=2018?officialSelections():[]]);
  const posts = periods.flat().sort((a, b) => b.score - a.score || b.id.localeCompare(a.id));
  const winners = allWinners.filter(post => post.reviewWinner?.reviewYear === year)
    .sort((a, b) => a.reviewWinner.reviewRanking - b.reviewWinner.reviewRanking);
  const early = earlyBooks.filter(book=>book.year===year);
  const featured = early.length ? early : winners.length
    ? winners.map(post => ({ ...metadata(post), category: post.reviewWinner.category, rank: post.reviewWinner.reviewRanking }))
    : posts.slice(0, 50);
  return { year, posts, featured, provisional: !early.length && !winners.length };
}

export async function getCatalog(year) {
  const existing = catalogs.get(year);
  if (existing?.expiresAt > Date.now()) return existing.pending;
  const pending = collectYear(year);
  catalogs.set(year, { pending, expiresAt: Date.now() + 600000 });
  try {
    return await pending;
  } catch (error) {
    if (catalogs.get(year)?.pending === pending) catalogs.delete(year);
    throw error;
  }
}

export async function getBook(id) {
  const { posts } = await forum(bookQuery, { id });
  const post = posts.results[0];
  if (!post || (post.score < 10 && !post.reviewWinner)) return null;
  const dialogue = post.debate ? (await forum(dialogueQuery, { postId: id })).comments.results : [];
  return {
    ...metadata(post), url: `https://www.lesswrong.com/posts/${post.id}/${post.slug}`,
    externalUrl: post.url, html: post.contents?.html || '', dialogue: dialogue.filter(item => !item.deleted),
  };
}

export function cachePublic(res) {
  res.setHeader('Cache-Control', 'public, max-age=120');
  res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=21600');
}

export function checkGet(req, res) {
  if (req.method === 'GET') return true;
  res.setHeader('Allow', 'GET');
  res.status(405).json({ error: 'This endpoint accepts GET requests.' });
  return false;
}

export function sourceError(res, error) {
  console.error('Library source request failed', error.message);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(502).json({ error: 'LessWrong could not be reached. Please try again.' });
}
