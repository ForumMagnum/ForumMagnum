import React from "react";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import classNames from "classnames";
import { useDialog } from "../withDialog";
import { useCookiePreferences } from "../../hooks/useCookiesWithConsent";
import { ALL_COOKIES, ONLY_NECESSARY_COOKIES } from "../../../lib/cookies/utils";
import CookieDialog from "./CookieDialog";
import { Typography } from "../Typography";

const BUTTON_CLASSES = "mr-1.5 text-[14px] whitespace-nowrap text-always-white normal-case shadow-none sm:mb-0";

const CookieBanner = () => {
  const { openDialog } = useDialog();
  const { updateCookiePreferences } = useCookiePreferences();
  
  const handleAcceptAll = () => {
    updateCookiePreferences(ALL_COOKIES);
  }
  const handleReject = () => {
    updateCookiePreferences(ONLY_NECESSARY_COOKIES);
  }
  return (
    <div className={classNames(
      "fixed inset-x-0 bottom-0 flex flex-row items-center justify-center bg-grey-800 p-4 max-sm:grid max-sm:flex-col max-sm:p-3.5 dark:bg-grey-900",
      // Appear above sunshine sidebar
      "z-1001",
    )}>
      <Typography variant="body2" className="max-w-[1200px] text-[14px] font-normal text-inverted-background-text [&_a]:font-semibold [&_a]:underline [&_a]:hover:underline">
        We and our partners use cookies, including to review how our site is used and to improve our site's performance.
        By clicking "Accept all" you agree to their use. Customise your{" "}
        <a
          onClick={() => {
            openDialog({
              name: "CookieDialog",
              contents: ({onClose}) => <CookieDialog onClose={onClose} />
            });
          }}
        >
          cookie settings
        </a>{" "}
        for more control, or review our cookie policy <a href="/cookiePolicy">here</a>.
      </Typography>
      <div className="mt-0 ml-6 flex items-end max-sm:mt-3 max-sm:ml-0">
        <Button className={classNames(BUTTON_CLASSES, "bg-grey-600 hover:bg-grey-700")} variant="contained" onClick={handleReject}>
          Reject
        </Button>
        <Button className={BUTTON_CLASSES} variant="contained" color="primary" onClick={handleAcceptAll}>
          Accept all
        </Button>
      </div>
    </div>
  );
};

export default CookieBanner;


