import { cachePublic, checkGet, getCatalog, sourceError } from '../data/forum.mjs';

export default async function catalog(req, res) {
  if (!checkGet(req, res)) return;
  const year = Number(req.query.year);
  if (!Number.isInteger(year) || year < 2006 || year > new Date().getUTCFullYear()) {
    return res.status(400).json({ error: 'Choose an archive year from 2006 through the present.' });
  }
  try {
    const result = await getCatalog(year);
    cachePublic(res);
    return res.status(200).json(result);
  } catch (error) {
    return sourceError(res, error);
  }
}
