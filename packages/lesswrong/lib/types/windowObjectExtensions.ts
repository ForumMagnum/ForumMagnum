import type { AbstractThemeOptions } from '../../themes/themeNames';

declare global {
  // Typechecking for things we add to the window object on the client.
  // These are generally inserted into the SSR'ed document using the
  // embedAsGlobalVar function (in renderUtil), then read by the client in
  // various places. These should NOT be being read anywhere by the server,
  // or in shared code.
  interface Window {
    tabId: string | null;
    themeOptions?: AbstractThemeOptions,
    ssrTime?: Date
    publicSettings: any,
    publicInstanceSettings: {
      LessWrong: Record<string, unknown>,
      AlignmentForum: Record<string, unknown>,
    },
    
    googleMapsFinishedLoading?: () => void,
    killPreloadScroll?: () => void,
    Intercom: any,
    grecaptcha?: any,
    google?: any,
    serverInsertedStyleNodes?: HTMLStyleElement[]|null,
    /** Defined by a script in the head of every page. See `getEmbeddedStyleLoaderScript`. */
    _insertStyleNode: (name: string, priority: number, css: string) => HTMLStyleElement,

    /**
     * Next has a bug (https://github.com/vercel/next.js/issues/73426)
     * which means that it doesn't prefetch (or treat as having been prefetched)
     * the initial route that's SSR'd.  So if you land on the home page, navigate
     * to another page, and then navigate back to the home page, the navigation
     * to the home page will involve a loading state transition if there's a 
     * root loading.tsx file, or a noticeable delay if not.
     * 
     * We solve this by calling a `useEffect` inside of `ClientAppGenerator`
     * to call router.refresh(), but only if this flag hasn't been set yet,
     * to prevent it from triggering on every single page navigation.
     */
    initialRouteRefreshed?: boolean,
  }
}
