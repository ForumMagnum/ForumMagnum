import { defineStyles } from "../hooks/useStyles"
import { breakpoints } from "@/lib/breakpoints"
import { ckEditorStyles } from "@/themes/stylePiping"

// Shared between post- and comment editors
export const ckEditorPluginStyles = defineStyles("CKEditor", (theme: ThemeType) => ({
  ckWrapper: {
    '& .ck': ckEditorStyles(theme),

    // Theme values exported for use in CkEditor-specific stylesheets
    "--palette-panelBackground-default": theme.palette.panelBackground.default,
    "--palette-fonts-sansSerifStack": theme.palette.fonts.sansSerifStack,
    "--palette-grey-200": theme.palette.grey[200],
    "--palette-grey-300": theme.palette.grey[300],
    "--palette-grey-600": theme.palette.grey[600],
    "--palette-grey-1000": theme.palette.grey[1000],
    "--palette-error-main": theme.palette.error.main,
    "--borderRadius-defaul": theme.borderRadius.default,
  },
  sidebar: {
    // Position this above the sidebar that contains sidenotes
    zIndex: 1,
    position: 'absolute',
    right: -350,
    width: 300,
    [breakpoints.down('md')]: {
      position: 'absolute',
      right: -100,
      width: 50
    },
    [breakpoints.down('sm')]: {
      right: 0
    }
  },
  addMessageButton: {
    marginBottom: 30,
  },
  hidden: {
    display: "none",
  },
  loadingState: {
    position: 'relative',
    pointerEvents: 'none',
    '&::after': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      cursor: 'wait',
      zIndex: 1000,
    },
  },
}))
