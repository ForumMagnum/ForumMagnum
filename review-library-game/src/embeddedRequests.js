import { getCatalog, getBook } from '../data/forum.mjs';
import { printBlocks, safeUrl } from '../data/article.mjs';
export const requestCatalog=getCatalog;
export async function requestBook(id) {
  const record=await getBook(id);
  if(!record) throw new Error('Book unavailable');
  const {html,externalUrl,dialogue,...info}=record;
  const blocks=printBlocks(html,info.url);
  for(const entry of dialogue) {
    const message=printBlocks(entry.contents?.html||'',info.url);
    if(message.length) blocks.push({type:'h',text:entry.user?.displayName||'Anonymous'},...message);
  }
  return {...info,blocks,externalUrl:safeUrl(externalUrl,info.url)};
}
