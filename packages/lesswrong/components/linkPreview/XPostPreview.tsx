import React, { type ReactNode } from "react";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import { Card } from "@/components/widgets/Paper";

const styles = defineStyles("XPostPreview", (theme: ThemeType) => ({
  card: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    gap: 14,
    width: 420,
    maxWidth: "min(90vw, 100%)",
    maxHeight: "85vh",
    boxSizing: "border-box",
    padding: 16,
    border: theme.palette.greyBorder("1px", 0.16),
    borderRadius: 14,
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 14,
    lineHeight: 1.3,
    color: theme.palette.text.slightlyIntense,
    "& a:hover": {
      opacity: 1,
    },
  },
  html: {
    display: "contents",
    "& .x-post-author": {
      display: "flex",
      alignItems: "center",
      gap: 10,
      alignSelf: "flex-start",
      maxWidth: "calc(100% - 56px)",
      position: "relative",
      zIndex: 1,
      color: theme.palette.text.dim60,
      "& > span:first-child": {
        position: "relative",
        flexShrink: 0,
        width: 42,
        height: 42,
        borderRadius: "50%",
        background: theme.palette.greyAlpha(0.08),
        textAlign: "center",
        lineHeight: "42px",
        fontSize: 20,
        overflow: "hidden",
      },
      "& img": {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        background: theme.palette.background.paper,
      },
      "& > span:last-child": {
        minWidth: 0,
        overflowWrap: "anywhere",
      },
      "& strong": {
        display: "block",
        color: theme.palette.text.maxIntensity,
        fontSize: 16,
      },
      "&:hover strong": {
        textDecoration: "underline",
      },
    },
    "& p": {
      margin: 0,
      fontSize: 18,
      lineHeight: 1.32,
      overflowWrap: "anywhere",
      display: "-webkit-box",
      WebkitBoxOrient: "vertical",
      WebkitLineClamp: 10,
      overflow: "hidden",
      "& a": {
        position: "relative",
        zIndex: 1,
        color: "light-dark(#087bbf, #54b8fc)",
        "&:hover": {
          textDecoration: "underline",
        },
      },
    },
    "& .x-post-link": {
      order: 1,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      color: theme.palette.text.dim60,
      fontSize: 13,
      "& strong": {
        color: theme.palette.text.primary,
      },
      "&::after": {
        content: '""',
        position: "absolute",
        inset: 0,
      },
    },
  },
  media: {
    alignSelf: "center",
    maxWidth: "100%",
    maxHeight: "min(220px, 27vh)",
    borderRadius: 10,
    objectFit: "contain",
  },
  logo: {
    position: "absolute",
    top: 23,
    right: 16,
    width: 26,
    fill: theme.palette.text.maxIntensity,
  },
  debugMenu: {
    position: "absolute",
    top: 26,
    right: 48,
    zIndex: 1,
  },
}));

function hideBrokenAvatar(event: React.SyntheticEvent) {
  if (event.target instanceof HTMLImageElement) {
    event.target.hidden = true;
  }
}

export default function XPostPreview({html, imageUrl, debugMenu}: {
  html: string;
  imageUrl?: string | null;
  debugMenu?: ReactNode;
}) {
  const classes = useStyles(styles);
  return <Card className={classes.card}>
    <svg className={classes.logo} aria-hidden="true" viewBox="0 0 1200 1227">
      <path d="M714.163 519.284L1160.89 0H1055.03L667.137 450.887L357.328 0H0L468.492 681.821L0 1226.37H105.866L515.491 750.218L842.672 1226.37H1200L714.137 519.284H714.163ZM569.165 687.828L521.697 619.934L144.011 79.6944H306.615L611.412 515.685L658.88 583.579L1055.08 1150.3H892.476L569.165 687.854V687.828Z"/>
    </svg>
    <div className={classes.html} onErrorCapture={hideBrokenAvatar} dangerouslySetInnerHTML={{__html: html}} />
    {imageUrl && <img className={classes.media} src={imageUrl} alt="" />}
    {debugMenu && <div className={classes.debugMenu}>{debugMenu}</div>}
  </Card>;
}
