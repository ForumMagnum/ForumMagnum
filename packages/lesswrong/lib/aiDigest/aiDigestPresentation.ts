export const aiDigestPresentation = {
  excerptCharacters: {
    headlinePost: 470,
    compactPost: 175,
    fullQuickTake: 600,
    discussionContext: 220,
    discussionRoot: 680,
    discussionReply: 320,
  },
  previewHtmlCharacters: {
    headlinePost: 780,
    compactPost: 290,
  },
  // Measurements that are needed outside of class names: excerpts style the HTML
  // inside of them, and the email's images have attributes for their size. The
  // image sizes are also in aiDigestClasses, and the width is that of the image's
  // column on the page. The other measurements are only in aiDigestClasses.
  headline: {
    imageHeight: 220,
    excerpt: { margin: "0 0 12px", fontSize: 16, lineHeight: 1.55 },
  },
  compact: {
    imageWidth: 112,
    imageHeight: 76,
    excerpt: { margin: "0 0 10px", fontSize: 14, lineHeight: 1.45 },
  },
};
