// Public settings for the OSAI Defense deployment (ENV_NAME=prodOsai).
//
// Deliberately not merged with sharedSettings: those carry LessWrong's own
// service accounts (Sentry, Intercom, LogRocket, Stripe, Mapbox, Recombee,
// CKEditor Cloud), which must not receive this site's traffic.
//
// Elasticsearch is switched off by the private_elasticsearch_disableElastic
// environment variable, not by a public setting.
//
// SITE_URL is a bare host name, the same convention the mutations that read
// it use.
const siteHost = process.env.SITE_URL ?? "forum.osaidefense.org";

export const prodOsai = {
  forumType: "LessWrong",
  title: "OSAI Defense",
  tagline: "The community forum for keeping AI open, affordable and competitive. Follow the policy, debate the evidence and decide what to do next.",
  siteNameWithArticle: "OSAI Defense",
  siteUrl: `https://${siteHost}`,
  forumSettings: {
    headerTitle: "OSAI DEFENSE",
    shortForumTitle: "OSAI",
    tabTitle: "OSAI Defense",
  },
  analytics: {
    environment: siteHost,
  },
  // OSAI Defense's colours, fonts and tab icon, matching osaidefense.org.
  siteTheme: "osai",
  faviconUrl: "/osai-favicon.svg",
  debug: false,
  testServer: false,
  hasEvents: false,
  hasCuratedPosts: true,
  hasRejectedContentSection: true,
  recombee: {
    enabled: false,
  },
  mainSiteUrl: "https://osaidefense.org",
  welcomePostPath: "/posts/dqh27eYqBw7REdYfS/welcome-to-the-osai-defense-forum",
  homeIntro: {
    title: "Join the debate over open models",
    text: "Anyone can read. Create a free account to post, reply and vote.",
    aboutLabel: "About OSAI Defense",
    aboutUrl: "https://osaidefense.org/about/",
  },
  // The main site's 1200x630 share image.
  siteImage: "https://osaidefense.org/og/home.png",
  annualReview: {
    enabled: false,
  },
  lessWrongCommunityContent: false,
  // Everyone starts near 0 karma here; keep only downvote-driven rate limits.
  newcomerRateLimits: false,
  // Email subscriptions start unticked: a pre-ticked box isn't consent everywhere.
  curatedSignupDefault: false,
  // No "Disable Admin Powers" in the user menu: too easy to click by accident.
  adminPowersToggle: false,
  // No ElevenLabs key: hide the narration voice settings and players.
  narrationEnabled: false,
  // Sign-up spam check. Off unless both keys are set.
  turnstileSiteKey: (process.env.TURNSTILE_SECRET_KEY && process.env.TURNSTILE_SITE_KEY) || null,
  // Every published post goes on the frontpage; moderators only pick Curated.
  frontpageEveryPost: true,
  // Posts whose authors opt out of the frontpage still show on the home page.
  personalBlogDefaultFilterMode: "Default",
  // One name for the wiki, matching "community wiki" on osaidefense.org.
  wikiLabels: {
    section: "Wiki",
    page: "Wiki page",
    pages: "Wiki pages",
    tag: "Tag",
    tags: "Tags",
    edits: "Wiki Edits and Discussion",
  },
  // The forum's own About and FAQ posts, by the OSAIDefense account, behind /about and /faq.
  aboutPostId: "FoCwmT5yWmnqGMjfh",
  faqPostId: "meMHPPb5yG85LZ5Rx",
  // The team account: sends moderation messages and system DMs, and the
  // moderation sidebar's auto-classified list needs it. The email is public.
  adminAccount: {
    _id: "vXCm7vgSf3GDaDWWT",
    username: "OSAIDefense",
    email: "superphly+osai@gmail.com",
  },
  // "Coming soon" placeholders until the real pages are written (#12).
  contactPostId: "cYEQxat2obAdbwE9m",
  termsPostId: "DaHS7tzGMKv5HMAZ6",
  privacyPostId: "bp26TwyFcZqgfs4JF",
  editorClaudeButtons: false,
  // Empty: the default is LessWrong's Intercom workspace, which would receive
  // our users' names and email addresses.
  intercomAppId: "",
  // Upstream posts a seasonal open thread with LessWrong's text as the user
  // with this slug. No user has an empty slug, so the cron skips.
  seasonalOpenThread: {
    authorSlug: "",
  },
  // Unsigned upload presets in the OSAI Cloudinary account (cloud name from
  // NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME), one folder per image type.
  cloudinary: {
    uploadPresetEditor: "osai_editor",
    uploadPresetProfile: "osai_profile",
    uploadPresetBanner: "osai_banner",
    uploadPresetSocialPreview: "osai_social_preview",
    uploadPresetGridImage: "osai_grid_image",
    uploadPresetSpotlight: "osai_spotlight",
    uploadPresetEventImage: "osai_event_image",
    uploadPresetDigest: "osai_digest",
  },
  // No OAuth apps are registered for this site yet.
  oAuthLoginProviders: [],
  // Only offered once the key that connects it to osaidefense.org is set.
  osaiUpdatesCheckbox: !!process.env.OSAI_FORMS_KEY,
};
