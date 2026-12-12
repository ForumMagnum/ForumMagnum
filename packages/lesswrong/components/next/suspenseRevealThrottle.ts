/**
 * React's streaming-SSR runtime reveals completed Suspense boundaries in
 * batches at least 300ms apart: its inline scripts record the time of the
 * last reveal in the global `$RT`, and hold each later batch until
 * `$RT + 300`. Our pages stream their main content in several boundaries, so
 * that made content which had already arrived (eg the front page's posts
 * list) stay hidden for up to 300ms. React has no option to turn this off, so
 * we pin `$RT` to the distant past, which makes every batch reveal as soon as
 * it arrives.
 *
 * This depends on the internals of the scripts emitted by react-dom-server
 * (19.2). If a React upgrade changes them, this becomes a no-op and the
 * throttle comes back; it won't break rendering.
 */
export const disableSuspenseRevealThrottleScript =
  `Object.defineProperty(window,"$RT",{get:function(){return -Infinity},set:function(){}})`;
