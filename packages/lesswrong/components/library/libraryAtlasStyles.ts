import { defineStyles } from '@/components/hooks/defineStyles';
import { breakpoints } from '@/lib/breakpoints';

const CURVE = "cubic-bezier(.3,.7,.2,1)";
const DRAWER_EASE = "cubic-bezier(.2,0,0,1)";

// The map's cells, groups and card are drawn by libraryAtlasMap.ts, so their styles hang off the map's root by
// plain class names. Cells are the Best of LessWrong's cards: white seams, a scrim at the foot, a white title in a black glow.
export const libraryAtlasStyles = defineStyles("LibraryAtlasPage", (theme: ThemeType) => {
  const white = theme.palette.text.alwaysWhite;
  const black = theme.palette.text.alwaysBlack;
  const card = {
    ...theme.typography.commentStyle,
    fontSize: 13,
    lineHeight: "normal",
    color: white,
    textWrap: "balance",
  };
  const title = {
    padding: "0 4px 4px",
    textShadow: `0 0 3px ${black}, 0 0 5px ${black}, 0 0 8px ${black}`,
    textOverflow: "ellipsis",
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 6,
    overflow: "hidden",
    transition: "opacity .2s ease-in",
  };
  const author = {
    opacity: 0,
    textAlign: "right",
    padding: "2px 6px 0 12px",
    fontWeight: 600,
    transition: "opacity .2s ease-in",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  };
  const unread = { backdropFilter: "grayscale(.75) brightness(.6)", WebkitBackdropFilter: "grayscale(.75) brightness(.6)" };
  const started = { backdropFilter: "grayscale(0) brightness(.6)", WebkitBackdropFilter: "grayscale(0) brightness(.6)" };
  const uncovered = { backdropFilter: "none", WebkitBackdropFilter: "none" };
  const scrim = `linear-gradient(0deg, ${theme.palette.greyAlpha(.36)}, transparent 60%)`;
  // brightness(.6), as a layer of black
  const darken = "rgba(0,0,0,.4)";
  // The seams between cards: the page's paper, so dark mode has no white grid.
  const seam = theme.palette.background.default;
  // Glass discs and pills over the pictures: the + and ✓ on the map, the reading list's moves.
  const glass = {
    background: "rgba(18,18,18,.42)",
    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.24), 0 1px 3px rgba(0,0,0,.28)",
    backdropFilter: "blur(8px) saturate(1.4)",
    WebkitBackdropFilter: "blur(8px) saturate(1.4)",
    color: white,
    border: 0,
    cursor: "pointer",
  };
  const glassHover = "rgba(18,18,18,.62)";
  return {
    root: {
      maxWidth: 1680,
      margin: "0 auto",
      padding: "8px 24px 40px",
      [breakpoints.down('sm')]: {
        padding: "4px 8px 40px",
      },
    },
    head: {
      display: "flex",
      alignItems: "baseline",
      flexWrap: "wrap",
      columnGap: 20,
      marginBottom: 12,
    },
    // As the old Library page set its title.
    title: {
      fontSize: "3rem",
      fontWeight: "bold",
      textTransform: "uppercase",
      lineHeight: 1,
      borderTop: "4px solid",
      paddingTop: 10,
    },
    lede: {
      maxWidth: 700,
      marginTop: -4,
      marginBottom: 16,
    },
    loading: {
      ...theme.typography.commentStyle,
      color: theme.palette.text.dim,
      animation: "$pulse 1.2s ease-in-out infinite",
    },
    "@keyframes pulse": {
      "50%": { opacity: .45 },
    },
    // The views, as LessWrong's frontpage tabs.
    // The views, as LessWrong's frontpage tabs; on a small screen they scroll sideways.
    tabs: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      marginBottom: 6,
      [breakpoints.down('sm')]: {
        flexWrap: "nowrap",
        overflowX: "auto",
        scrollbarWidth: "none",
        margin: "0 -8px 6px",
        padding: "0 8px",
      },
    },
    tab: {
      "&&": {
        minWidth: 0,
        flex: "none",
        padding: "4px 12px",
      },
    },
    customRow: {
      position: "relative",
      marginBottom: 10,
    },
    toggleGhost: {
      visibility: "hidden",
    },
    // As the search page's Filters button.
    customToggle: {
      ...theme.typography.body2,
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      fontSize: 14,
      fontWeight: 500,
      whiteSpace: "nowrap",
      // a tab's height, so the toggle stands level with the controls beside it
      lineHeight: "31px",
      padding: "0 12px 0 0",
      border: "none",
      background: "none",
      color: theme.palette.tab.inactive.text,
      cursor: "pointer",
      transition: "color .15s ease-out",
      "&:hover": { color: theme.palette.tab.inactive.hover.text },
      "&:focus-visible": { outline: `1px solid ${theme.palette.grey[500]}`, outlineOffset: -1 },
      // the toggle sits over the row's top-left corner, wherever the drawer is
      "&:not($toggleGhost)": { position: "absolute", left: 0, top: 0, zIndex: 1 },
    },
    customToggleOn: {
      color: theme.palette.text.normal,
    },
    customIcon: {
      width: 16,
      height: 16,
      flexShrink: 0,
    },
    // The fold: rows animate between 0fr and 1fr, so the height follows the content.
    drawer: {
      display: "grid",
      gridTemplateRows: "0fr",
      opacity: 0,
      transition: `grid-template-rows .3s ${DRAWER_EASE}, opacity .3s ${DRAWER_EASE}`,
    },
    drawerOpen: {
      gridTemplateRows: "1fr",
      opacity: 1,
    },
    // Folded, it keeps the toggle's line, so the map below moves one way only as it opens or closes.
    drawerInner: {
      minHeight: 31,
      overflow: "hidden",
    },
    custom: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      columnGap: 20,
      rowGap: 8,
      paddingBottom: 2,
    },
    controlGroup: {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    controlLabel: {
      ...theme.typography.commentStyle,
      fontSize: 13,
      color: theme.palette.text.dim,
      marginRight: 4,
    },
    // Show takes several: a ✓ on those chosen, a faint + on the others.
    showTab: {
      "&::before": { content: '"+"', marginRight: 6, opacity: .55 },
    },
    showTabOn: {
      "&::before": { content: '"✓"', opacity: 1 },
    },
    crumbs: {
      ...theme.typography.commentStyle,
      display: "flex",
      alignItems: "baseline",
      flexWrap: "wrap",
      gap: 2,
      fontSize: 15,
      margin: "-4px 0 12px",
      "&[hidden]": { display: "none" },
      "& button": {
        border: 0,
        background: "none",
        padding: "2px 4px",
        cursor: "pointer",
        color: theme.palette.text.dim,
        borderRadius: 3,
        font: "inherit",
        "&:hover": { color: theme.palette.text.normal, background: theme.palette.panelBackground.hoverHighlightGrey },
      },
      "& .up": { marginRight: 6 },
      "& .sep": { color: theme.palette.text.dim40, padding: "0 1px" },
      "& .here": {
        color: theme.palette.text.normal,
        padding: "2px 4px",
        maxWidth: "46ch",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      },
    },

    // ---------- the reading list: one row of Best of LessWrong cards ----------
    readingList: {
      marginBottom: 20,
    },
    readingListTitle: {
      fontSize: "1.8rem",
    },
    readingListMeta: {
      ...theme.typography.commentStyle,
      display: "flex",
      alignItems: "baseline",
      gap: 12,
      fontSize: 14,
      color: theme.palette.text.dim,
      fontVariantNumeric: "tabular-nums",
    },
    readToggle: {
      ...theme.typography.commentStyle,
      border: 0,
      background: "none",
      padding: 0,
      cursor: "pointer",
      fontSize: 14,
      color: theme.palette.text.dim,
      "&:hover": { color: theme.palette.text.normal },
    },
    readToggleOn: {
      color: theme.palette.text.normal,
    },
    cards: {
      display: "flex",
      overflowX: "auto",
      // a sideways scroller would scroll vertically too, for the hit areas round the buttons
      overflowY: "hidden",
      scrollbarWidth: "thin",
    },
    listCard: {
      ...card,
      position: "relative",
      flex: "none",
      width: 120,
      height: 120,
      background: "center / cover no-repeat",
      cursor: "grab",
      "&:hover $listCardBody": { background: theme.palette.leastwrong.highlightedPost, ...uncovered },
      "&:hover $listCardAuthor": { opacity: 1 },
      "&:hover $listCardActions, &:focus-within $listCardActions": { opacity: 1 },
    },
    listCardBody: {
      position: "absolute",
      inset: 0,
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      borderRight: `2px solid ${seam}`,
      borderBottom: `2px solid ${seam}`,
      color: white,
      ...unread,
      transition: "background .5s ease-in-out, backdrop-filter .5s ease-in-out",
      "&:hover": { opacity: 1, color: white },
    },
    listCardReading: {
      "& $listCardBody": started,
      // What you're reading: a bar of green along its top.
      "&::before": { content: '""', position: "absolute", left: 0, right: 1, top: 0, height: 3, background: theme.palette.primary.main, zIndex: 2 },
    },
    listCardRead: {
      "& $listCardBody": { ...uncovered, background: scrim },
    },
    listCardDragging: {
      opacity: .4,
    },
    // clear of the remove disc
    listCardAuthor: { ...author, paddingLeft: 32 },
    listCardTitle: { ...title, WebkitLineClamp: 4 },
    // a part says which work it is from, always, where the author shows on hover
    listCardPartOf: { opacity: 1, whiteSpace: "normal", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 },
    listCardLength: {
      display: "block",
      padding: "0 4px 1px",
      fontSize: 11,
      opacity: .9,
      fontVariantNumeric: "tabular-nums",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
      textShadow: title.textShadow,
    },
    // The moves: pills in the card's middle that fade in where they stand, the step forward solid white.
    listCardActions: {
      position: "absolute",
      left: 0,
      right: 1,
      top: 0,
      bottom: 2,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingBottom: 10,
      zIndex: 3,
      opacity: 0,
      pointerEvents: "none",
      transition: `opacity .18s ${DRAWER_EASE}`,
      "& button": {
        ...theme.typography.commentStyle,
        ...glass,
        pointerEvents: "auto",
        position: "relative",
        height: 24,
        padding: "0 10px",
        borderRadius: 12,
        fontSize: 12,
        fontWeight: 500,
        lineHeight: "24px",
        letterSpacing: ".01em",
        transition: "background-color .15s ease-out, transform .15s ease-out",
        "&:hover": { background: glassHover },
        "&:active": { transform: "scale(.96)" },
        // 40px hit areas
        "&::after": { content: '""', position: "absolute", inset: "-8px -2px" },
      },
      "& button:first-child": {
        background: white, color: "#1d1d1d", boxShadow: "0 1px 3px rgba(0,0,0,.3)",
        "&:hover": { background: "#ececec" },
      },
      [breakpoints.down('sm')]: { opacity: 1 },
    },
    // Remove: a disc in the card's corner, where + sits on the map.
    listCardRemove: {
      "&&": {
        position: "absolute", top: 6, left: 6, width: 22, height: 22, padding: 0, borderRadius: "50%", display: "grid", placeItems: "center",
        "& svg": { width: 14, height: 14 },
        "&::after": { inset: "-9px -9px -5px" },
      },
    },
    ghost: {
      position: "fixed",
      zIndex: 100,
      pointerEvents: "none",
      transformOrigin: "0 0",
      boxShadow: theme.palette.boxShadow.notificationsDrawer,
    },

    // ---------- the map, full width; the card floats over it ----------
    atlas: {
      position: "relative",
    },
    map: {
      position: "relative",
      height: "clamp(540px, calc(100vh - 150px), 860px)",
      overflow: "hidden",
      overflowX: "auto",
      scrollbarWidth: "thin",
      background: theme.palette.background.default,
      outline: "none",
      touchAction: "manipulation",
      userSelect: "none",
      [breakpoints.down('sm')]: {
        height: "max(380px, calc(100svh - 240px))",
        // one size for every section's title (libraryAtlasMap's groupHead steps sizes only above this)
        "& .gn, & .group.strip .gn": { fontSize: 16 },
      },

      "& .layer": { position: "absolute", inset: 0, transformOrigin: "0 0", willChange: "transform, opacity" },
      "& .layer.fresh .lab, & .layer.fresh .gh > *": { opacity: 0 },
      "& .layer .lab, & .layer .gh > *": { transition: "opacity .25s ease .05s" },

      "& .cell, & .group": { position: "absolute", overflow: "hidden", boxSizing: "border-box", transition: "opacity .45s ease" },
      "& .morphing .cell, & .morphing .group": {
        transition: `left .65s ${CURVE}, top .65s ${CURVE}, width .65s ${CURVE}, height .65s ${CURVE}, background-position .65s ${CURVE}, background-color .45s, opacity .45s`,
      },

      // A section's picture, and the hovered work's fading in over it, as on the Best of LessWrong page.
      "& .art": { position: "absolute", inset: 0, background: "center / cover no-repeat", pointerEvents: "none", transition: "opacity .55s ease" },
      "& .art.hov": { opacity: 0 },
      "& .stage.hovering > .art.hov": { opacity: 1 },
      "& .stage.hovering > .art.rest, & .stage.hovering > .art.echo": { opacity: 0 },
      "& .art.echo": { bottom: "auto" },
      // A picture Cloudinary can't darken (libraryAtlasMap's unreadArt) is darkened here.
      "& .art.filtered": { filter: "grayscale(.75) brightness(.6)" },
      "& .group > .art": { top: 30 },
      "& .group": { background: "color-mix(in srgb, var(--hue) 30%, #3a3631)" },

      // A section's title on the page's paper, as the Best of LessWrong sets its section titles; it opens the section in place.
      "& .ghw": { position: "absolute", left: 0, right: 0, top: 0, height: 30, zIndex: 2, background: theme.palette.background.default },
      "& .gh": {
        display: "flex", alignItems: "center", gap: 8, padding: "0 6px", height: 30, whiteSpace: "nowrap", overflow: "hidden", cursor: "pointer",
        color: theme.palette.text.normal, transition: "background .2s ease-in",
      },
      "& .gh:hover, & .group.hot .gh": { background: theme.palette.leastwrong.imageGridHeader },
      "& .group.open .gh": { background: theme.palette.leastwrong.imageGridHeaderHighlighted },
      "& .gn": { ...theme.typography.headerStyle, fontSize: 20, lineHeight: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" },
      // The Best of LessWrong's toggle: a + while the section is under the pointer, turned to × while it is open.
      "& .tog": {
        ...theme.typography.commentStyle, marginLeft: "auto", flex: "none", fontSize: 24, lineHeight: 1, opacity: 0, padding: "0 4px",
        transform: "rotate(0deg)", transition: "opacity .2s, transform .2s ease-in .5s",
      },
      "& .gh:hover .tog, & .group.hot .tog": { opacity: 1 },
      "& .group.open .tog": { opacity: 1, transform: "rotate(45deg)", transitionDelay: "0s" },
      // The folded sections: their titles standing on end.
      "& .group.strip": { cursor: "pointer", background: theme.palette.background.default },
      // Paper only on its title row: below it the strip is its group, whose picture fades out under the cards leaving it.
      "& .group.strip .ghw": {
        height: "100%", borderLeft: `2px solid ${seam}`,
        background: `linear-gradient(${theme.palette.background.default}, ${theme.palette.background.default}) top / 100% 30px no-repeat`,
      },
      "& .group.strip .gh": { writingMode: "vertical-rl", transform: "rotate(180deg)", height: "100%", width: "100%", padding: "12px 0", justifyContent: "flex-end", lineHeight: 1 },
      "& .group.strip .gn": { fontSize: 24 },
      "& .group.bar": { cursor: "pointer", background: theme.palette.background.default },
      "& .group.bar .ghw": { borderBottom: `2px solid ${seam}` },

      // Read and unread as the Best of LessWrong has them: what you haven't read lies grey and dark under its card (the
      // section's darkened picture shows through); what you've started gets its colours back, still dark; what you've
      // read is bright, with the page's scrim at its foot. Those two show their own piece of the bright picture (--art,
      // set by libraryAtlasMap's sliceArt). No filters: only colours and opacity change, which stays smooth.
      "& .cell": {
        ...card, display: "block", cursor: "pointer", zIndex: 1, borderRight: `2px solid ${seam}`, borderBottom: `2px solid ${seam}`,
        backgroundColor: "transparent", backgroundRepeat: "no-repeat",
        transition: "background-color .5s ease-in-out, opacity .45s",
        "&:hover": { opacity: 1, color: white },
      },
      "& .cell.reading": {
        backgroundImage: `linear-gradient(${darken}, ${darken}), var(--art, none)`,
        backgroundSize: "auto, var(--art-size, auto)",
        backgroundPosition: "0 0, var(--art-pos, 0 0)",
      },
      "& .cell.read": {
        backgroundImage: `${scrim}, var(--art, none)`,
        backgroundSize: "auto, var(--art-size, auto)",
        backgroundPosition: "0 0, var(--art-pos, 0 0)",
      },
      "& .cell .lab": { position: "relative", zIndex: 1, pointerEvents: "none", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" },
      "& .cell .t": title,
      // The triple glow repainted on every frame drops the glide to 20–30 fps; while the cards move, two glows (one per
      // blur) reach about as far at 60.
      "& .morphing .cell .t": { textShadow: `0 0 3px ${black}, 0 0 8px ${black}` },
      "& .cell .au": author,
      "& .cell:hover .au": { opacity: 1 },
      // A section under the pointer shows its bright picture: its other cards darken over it, keeping their colours, and
      // the read ones show it through, with their scrim.
      "& .cell.dim:not(.read)": { backgroundImage: "none", backgroundColor: darken },
      "& .cell.dim.read": { backgroundImage: scrim },
      "& .cell:hover, & .cell.sel, & .cell.hl": { backgroundImage: "none", backgroundColor: theme.palette.leastwrong.highlightedPost },
      "& .cell.hl": { boxShadow: `inset 0 0 0 2px ${seam}` },
      // "N more": the Best of LessWrong's Show All square, dark in both themes under its white text.
      "& .cell.k-more": { backgroundColor: "rgba(0,0,0,.5)" },
      "& .cell.k-more:hover": { backgroundColor: "rgba(0,0,0,.6)" },
      "& .cell .lab.more": { justifyContent: "center", alignItems: "center", textAlign: "center", padding: 4 },

      // + on a card: a glass disc in its top left corner, scaling in with the card's hover; ✓ once listed, filled green.
      "& .add": {
        ...glass, position: "absolute", top: 6, left: 6, zIndex: 3, width: 26, height: 26, borderRadius: "50%", padding: 0,
        display: "grid", placeItems: "center", opacity: 0, transform: "scale(.85)",
        transition: `opacity .18s ${DRAWER_EASE}, transform .18s ${DRAWER_EASE}, background-color .18s ${DRAWER_EASE}`,
        "& svg": { width: 18, height: 18 },
        // a 40px hit area around the disc
        "&::after": { content: '""', position: "absolute", inset: -7 },
      },
      "& .add:hover": { background: glassHover },
      "& .add:active": { transform: "scale(.96)" },
      "& .cell:hover .add, & .add.on, & .add:focus-visible": { opacity: 1, transform: "none" },
      "& .add.on": { background: theme.palette.primary.main, boxShadow: "inset 0 0 0 1px rgba(255,255,255,.3), 0 1px 3px rgba(0,0,0,.3)" },
      "& .add.on:hover": { background: theme.palette.primary.dark },
      // the author, top right on hover, clears the disc
      "& .cell:has(.add) .au": { paddingLeft: 38 },
      // the tip over + and ✓, as LessWrong's tooltips
      "& .tip": {
        ...theme.typography.commentStyle, ...theme.typography.body2, fontSize: "1rem",
        position: "fixed", left: 0, top: 0, zIndex: theme.zIndexes.lwPopperTooltip, pointerEvents: "none",
        display: "flex", flexDirection: "column", gap: 2, padding: 8, borderRadius: 3, whiteSpace: "nowrap",
        background: theme.palette.panelBackground.tooltipBackground, color: theme.palette.text.tooltipText,
        opacity: 0, transition: "opacity .15s",
        "& b": { fontWeight: 600 },
        "& span": { color: theme.palette.text.tooltipTextDim },
      },
      "& .tip.show": { opacity: 1 },
      // On touch, a tap opens the card with its "+ Reading list"; only the ✓ of what is listed stays on the map.
      "@media (hover: none)": { "& .add:not(.on)": { display: "none" } },
    },

    // Signed out, nothing is read: the pictures stay bright, the page's scrim at the cards' foot, as on the Best of LessWrong.
    mapSignedOut: {
      "& .cell, & .cell.dim:not(.read)": { backgroundImage: scrim, backgroundColor: "transparent" },
    },

    // ---------- the card: what's under the pointer ----------
    panel: {
      position: "fixed", left: 0, top: 0, width: 300, zIndex: theme.zIndexes.lwPopper, background: theme.palette.panelBackground.default,
      borderRadius: 2, boxShadow: theme.palette.boxShadow.lwCard, overflow: "hidden", pointerEvents: "none", opacity: 0, transition: "opacity .15s",
      "&.show": { opacity: 1 },
      "&.sel": { pointerEvents: "auto" },
      "& .grab": { display: "none" },
      "& .p-img": { width: "100%", aspectRatio: "16 / 8", background: `${theme.palette.grey[200]} center / cover` },
      "& .p-body": { padding: "12px 16px 16px" },
      "& .p-kind": {
        ...theme.typography.commentStyle, fontSize: 12, lineHeight: 1.2, fontVariant: "all-small-caps", letterSpacing: ".06em",
        color: theme.palette.text.dim, marginBottom: 4,
      },
      "& .p-title": { ...theme.typography.headerStyle, fontSize: 23, lineHeight: 1.15, fontWeight: 400, margin: "0 0 6px", textWrap: "balance" },
      "& .p-au": { ...theme.typography.commentStyle, fontSize: 15, lineHeight: 1.35, marginBottom: 3 },
      "& .p-by": { ...theme.typography.commentStyle, fontSize: 14, lineHeight: 1.35, color: theme.palette.text.dim, fontVariantNumeric: "tabular-nums" },
      "& .p-desc": {
        ...theme.typography.postStyle, fontSize: 15, lineHeight: 1.45, margin: "10px 0 0", display: "-webkit-box", WebkitBoxOrient: "vertical",
        WebkitLineClamp: 4, overflow: "hidden", textWrap: "pretty",
      },
      "& .p-actions": { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 },
      "& .btn": {
        ...theme.typography.commentStyle, fontSize: 14, lineHeight: 1, padding: "9px 13px", borderRadius: 3, border: "none",
        background: theme.palette.panelBackground.hoverHighlightGrey, cursor: "pointer", color: theme.palette.text.normal,
        display: "inline-flex", gap: 6, alignItems: "center", transition: "background .15s",
        "&:hover": { opacity: 1, background: theme.palette.greyAlpha(.15) },
        "&:active": { transform: "scale(.96)" },
      },
      "& .btn.primary": { background: theme.palette.primary.main, color: theme.palette.text.alwaysWhite, "&:hover": { background: theme.palette.primary.dark } },
      "& .btn.qbtn.on": { color: theme.palette.primary.dark },
      [breakpoints.down('sm')]: {
        // the card is a sheet from the bottom, for what was tapped
        left: 0, right: 0, bottom: 0, top: "auto", width: "auto", maxHeight: "62svh", overflow: "auto", borderRadius: "10px 10px 0 0",
        transform: "translateY(105%)", opacity: 1, transition: `transform .3s ${CURVE}`,
        "&.show.sel": { transform: "none" },
        "& .grab": { display: "block", width: "100%", height: 22, border: 0, background: "none", cursor: "pointer", position: "sticky", top: 0, zIndex: 1 },
        "& .grab::before": { content: '""', display: "block", width: 38, height: 4, borderRadius: 2, background: theme.palette.greyAlpha(.18), margin: "8px auto" },
        "& .p-img": { aspectRatio: "16 / 6" },
      },
    },

    // ---------- the list under the map: rows as LessWrong's post and sequence lists have them ----------
    list: {
      marginTop: 28,
      maxWidth: 900,
      "& .lgroup + .lgroup": { marginTop: 26 },
      "& .lh": { display: "flex", alignItems: "baseline", gap: 10, margin: "0 0 8px", fontWeight: 400 },
      "& .lh button, & .lh-name": {
        ...theme.typography.headerStyle, fontSize: 24, lineHeight: 1.2, border: 0, background: "none", padding: 0,
        color: theme.palette.text.normal, cursor: "pointer", textAlign: "left",
      },
      "& .lh button:hover": { textDecoration: "underline", textUnderlineOffset: "4px", textDecorationThickness: "1px" },
      "& .lh span:last-child": { ...theme.typography.commentStyle, fontSize: 14, color: theme.palette.text.dim },
      "& .lrows": { background: theme.palette.panelBackground.default, boxShadow: theme.palette.boxShadow.default, borderRadius: 2 },
      "& .li": {
        display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "8px 12px", border: 0,
        borderBottom: `2px solid ${theme.palette.greyAlpha(.05)}`, background: "none", textAlign: "left", cursor: "pointer",
        color: theme.palette.text.normal, font: "inherit",
      },
      "& .li:last-child": { borderBottom: 0 },
      "& .li:hover": { background: theme.palette.panelBackground.postsItemHover, opacity: 1 },
      "& .li-karma": { ...theme.typography.commentStyle, flex: "none", width: 34, textAlign: "center", fontSize: 15, color: theme.palette.text.dim, fontVariantNumeric: "tabular-nums" },
      "& .li-title": { ...theme.typography.postStyle, flex: 1, minWidth: 0, fontSize: 17, lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
      "& .li-star": { color: theme.palette.review.winner, marginRight: 5, fontSize: 14 },
      "& .li-meta": {
        ...theme.typography.commentStyle, flex: "none", maxWidth: "45%", fontSize: 14, lineHeight: 1.3, color: theme.palette.text.dim,
        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
      },
      "& .li-work": { padding: "8px 12px 8px 8px" },
      "& .li-img": {
        flex: "none", width: 96, height: 54, borderRadius: 2, background: `${theme.palette.grey[200]} center / cover`,
        outline: `1px solid ${theme.palette.greyAlpha(.08)}`, outlineOffset: -1,
      },
      "& .li-main": { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 },
      "& .li-work .li-title": { ...theme.typography.headerStyle, fontSize: 19, lineHeight: 1.2 },
      "& .li-work .li-meta": { maxWidth: "none" },
      "& .lmore": {
        ...theme.typography.commentStyle, marginTop: 8, border: 0, background: "none", padding: "4px 0", fontSize: 14,
        color: theme.palette.primary.dark, cursor: "pointer",
        "&:hover": { textDecoration: "underline", textUnderlineOffset: "3px" },
      },
      [breakpoints.down('sm')]: {
        "& .li-meta": { display: "none" },
        "& .li-work .li-meta": { display: "block", whiteSpace: "normal" },
        "& .li-img": { width: 72, height: 44 },
      },
    },
  };
});
