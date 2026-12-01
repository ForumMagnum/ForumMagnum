import { cachePublic, checkGet, getBook, sourceError } from '../data/forum.mjs';
import { printBlocks, safeUrl } from '../data/article.mjs';

export default async function book(req, res) {
  if (!checkGet(req, res)) return;
  const { id } = req.query;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,40}$/.test(id)) {
    return res.status(400).json({ error: 'Choose a valid LessWrong post.' });
  }
  try {
    const record = await getBook(id);
    if (!record) return res.status(404).json({ error: 'This book is no longer available in the public collection.' });
    const { html, externalUrl, dialogue, ...info } = record;
    const blocks = printBlocks(html, info.url);
    for (const entry of dialogue) {
      const message = printBlocks(entry.contents?.html || '', info.url);
      if (message.length) blocks.push({ type: 'h', text: entry.user?.displayName || 'Anonymous' }, ...message);
    }
    cachePublic(res);
    return res.status(200).json({ ...info, externalUrl: safeUrl(externalUrl, info.url), blocks });
  } catch (error) {
    return sourceError(res, error);
  }
}
