/**
 * Whether Lexical posts can sync through a Hocuspocus collaboration server,
 * whose URL is inlined at build time. Without one, posts use the Lexical
 * editor on its own, as comments do.
 */
export const isPostCollaborationAvailable = (): boolean => !!process.env.NEXT_PUBLIC_HOCUSPOCUS_URL;
