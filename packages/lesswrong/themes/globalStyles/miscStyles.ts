import { breakpoints } from "@/lib/breakpoints";

export const miscStyles = (theme: ThemeType) => ({
  "@global": {
    ".editor": {
      minHeight: 220,
      borderRadius: 2,
      marginBottom: "2em",
    },
    
    ".editor blockquote div, .editor blockquote span": {
      margin: 0,
    },
    
    // Editor clearfix
    // TODO: This is a hideous hac
    "figure:after": {
      content: "Foo",
      visibility: "hidden",
      display: "block",
      height: 0,
      clear: "both",
    },
    
    ".draft-image": {
      display: "block",
    },
    
    ".draft-image.center": {
      marginLeft: "auto",
      marginRight: "auto",
    },
    ".draft-image.right": {
      float: "right",
    },
    
    
    //Hotfix for inline-Toolbar alignment TODO: Fix this in a more systematic way
    ".form-component-CommentEditor": {
      position: "static !important",
    },
    
    ".form-component-EditorFormComponent": {
      position: "static !important",
    },
    
    // Divider plugin styles
    ".dividerBlock": {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
      height: "100%",
      margin: "32px 0",
      // strip default hr styling
      border: "none",
      textAlign: "center",
    },
    
    ".dividerBlock::after": {
      marginLeft: 12,
      color: theme.palette.greyAlpha(0.26),
      fontSize: "1rem",
      // increase space between dots
      letterSpacing: 12,
      content: '•••',
    },
    
    
    html: {
      /*
       * This is the only place I could find that successfully overrode the ckEditor zIndex
       * necessary to ensure it works on modal dialogs
       * (also tried adding it to Layout.jsx's JSS, and to the styles file in the ckeditor folder)
       */
      "--ck-z-panel": "10000000002 !important",
      /**
       * --ck-z-modal was renamed to --ck-z-panel in https://github.com/ckeditor/ckeditor5/pull/15285
       * it's here for backwards compatibility only
       */
      "--ck-z-modal": "10000000002 !important",
    },
    
    /* ************************************************************************ */
    
    // Styles for vulcan-forms
    ".form-input": {
      margin: "16px 0",
      position: "relative",
    },
    
    ".form-component-EditTitle": {
      margin:0,
      flexGrow:1,
    },
    
    /* //////////////////////////////////////////////////////////////////////// */
    
    ".form-cancel": {
      marginLeft:25,
    },
    
    ".form-component-MuiInput": {
      marginBottom: 0,
    },
    
    ".form-component-AlignmentCheckbox": {
      position:"relative",
    },
    
    
    [breakpoints.down('smallish')]: {
      ".primary-form-submit-button": {
        float: "left",
      }
    },
    
    /* //////////////////////////////////////////////////////////////////////// */
    
    h3: {
      marginTop: 0,
    },
    
    /*
     * Blow below is from https://cdn.jsdelivr.net/npm/instantsearch.css@7.0.0/themes/reset-min.css (react-instantsearch)
     * Copyright (c) 2015-present Algolia, Inc.
     * https://github.com/algolia/instantsearch/blob/master/LICENSE
     */
    // (Only the parts for the InstantSearch widgets that we use)
    ".ais-Hits-list,.ais-Pagination-list": {
      margin:0,
      padding:0,
      listStyle:"none",
    },
    ".ais-SearchBox-reset,.ais-SearchBox-submit": {
      padding:0,
      overflow:"visible",
      font:"inherit",
      lineHeight:"normal",
      color:"inherit",
      background:"none",
      border:0,
      cursor:"pointer",
      "-webkit-user-select":"none",
      userSelect:"none",
    },
    ".ais-SearchBox-reset[disabled],.ais-SearchBox-submit[disabled]": {
      cursor:"default"
    },
    ".ais-Pagination-list": {
      display:"flex",
      alignItems:"center",
    },
    ".ais-SearchBox-input::-webkit-search-cancel-button,.ais-SearchBox-input::-webkit-search-decoration,.ais-SearchBox-input::-webkit-search-results-button,.ais-SearchBox-input::-webkit-search-results-decoration": {
      display:"none"
    },

    "@media print": {
      ".ck-editor__top": { display: 'none' },
      ".form-submit": { display: 'none' },
    },
  }
});
