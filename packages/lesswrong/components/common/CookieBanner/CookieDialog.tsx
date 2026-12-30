import React, { useCallback, useMemo, useState } from "react";
import { DialogContent } from '../../widgets/DialogContent';
import { DialogTitle } from '../../widgets/DialogTitle';
import Checkbox from "@/lib/vendor/@material-ui/core/src/Checkbox";
import classNames from "classnames";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import { CookieType, CookiesTable } from "../../../lib/cookies/utils";
import { useCookiePreferences } from "../../hooks/useCookiesWithConsent";
import { Typography } from "../Typography";
import ForumIcon from "../ForumIcon";
import CookieTable from "./CookieTable";
import LWDialog from "../LWDialog";

const BLURB_CLASSES = "mx-1 mb-3 [&_a]:font-semibold [&_a]:underline [&_a]:hover:underline";

const CookieCategory = ({
  title,
  cookieType,
  allowedCookies,
  setAllowedCookies,
  alwaysEnabled = false,
  className,
}: {
  title: string;
  cookieType: CookieType;
  allowedCookies: CookieType[];
  setAllowedCookies: (cookies: CookieType[]) => void;
  alwaysEnabled?: boolean;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);

  const checked = useMemo(() => allowedCookies.includes(cookieType), [allowedCookies, cookieType]);
  const toggleCookie = useCallback(() => {
    if (alwaysEnabled) return;
    if (checked) {
      setAllowedCookies(allowedCookies.filter((c) => c !== cookieType));
    } else {
      setAllowedCookies([...allowedCookies, cookieType]);
    }
  }, [alwaysEnabled, checked, setAllowedCookies, allowedCookies, cookieType]);

  const cookieTypeExplanations: Record<CookieType, string> = {
    necessary:
      "Necessary cookies are essential for the website to function properly. These cookies ensure basic functionalities and security features of the website, anonymously. In general these cookies expire after 24 months.",
    functional:
      "Functional cookies are not strictly necessary but help to perform certain functionalities, such as allowing you to contact us via Intercom. In general these cookies expire after 24 months.",
    analytics:
      "Analytics cookies are used to understand how visitors interact with the website. These cookies help provide information on metrics the number of visitors, bounce rate, traffic source, etc. In general these cookies expire after 24 months.",
  };
  const explanation = cookieTypeExplanations[cookieType];

  const uniqueThirdPartyNames = [
    ...new Set(
      Object.values(CookiesTable)
        .filter((cookie) => cookie.type === cookieType)
        .map((cookie) => cookie.thirdPartyName)
    ),
  ]
    .sort()
    .reverse();

  return (
    <div className={className}>
      <div className="flex h-12 items-center justify-between bg-grey-100">
        <div className="flex cursor-pointer flex-row items-center pl-1.5" onClick={() => setOpen(!open)}>
          <ForumIcon icon={open ? "ThickChevronDown" : "ThickChevronRight"} />
          <Typography variant="body2">
            {title}
          </Typography>
        </div>
        {alwaysEnabled ? (
          <Typography variant="body2" className="p-3">
            <i>always enabled</i>
          </Typography>
        ) : (
          <Checkbox className="p-3" checked={checked} onChange={toggleCookie} />
        )}
      </div>
      <div
        className={classNames(
          "transition-[max-height] duration-300 ease-in-out",
          open ? "max-h-[200px] overflow-auto" : "max-h-0 overflow-hidden",
        )}
      >
        <Typography variant="body2" className="px-0 py-2 font-normal">
          {explanation}
        </Typography>
        {uniqueThirdPartyNames.map((name) => (
          <CookieTable type={cookieType} thirdPartyName={name} key={`${cookieType}_${name}`} />
        ))}
      </div>
    </div>
  );
};

const CookieDialog = ({ onClose }: { onClose?: () => void }) => {
  const { cookiePreferences, updateCookiePreferences } = useCookiePreferences();
  const [allowedCookies, setAllowedCookies] = useState<CookieType[]>(cookiePreferences);

  const saveAndClose = useCallback(() => {
    updateCookiePreferences(allowedCookies);
    onClose?.();
  }, [allowedCookies, onClose, updateCookiePreferences]);

  return (
    <LWDialog
      open
      onClose={onClose}
      paperClassName="m-6!"
    >
      <DialogTitle className="ml-1 px-6 pt-6 pb-2.5! [&_.MuiTypography-title]:text-grey-1000">Cookie Settings</DialogTitle>
      <DialogContent className="min-w-[280px]">
        <Typography variant="body2" className={BLURB_CLASSES}>
          We use cookies to improve your experience while you navigate through the website. Necessary cookies are always
          stored in your browser as they are essential for the basic functionality of the website. We also use cookies
          for non-essential purposes such as remembering your preferences between visits, or for analytics. These
          cookies will be stored in your browser only with your consent. Read our full cookie policy{" "}
          <a target="_blank" rel="noreferrer" href="/cookiePolicy">here</a>.
        </Typography>
        <Typography variant="body2" className={BLURB_CLASSES}>
          If you have previously accepted cookies and are now rejecting them, you are responsible for removing any that
          have already been set. You can do so by refreshing the page and then following the instructions{" "}
          <a target="_blank" rel="noreferrer" href="https://support.google.com/chrome/answer/95647">here</a>.
        </Typography>
        <CookieCategory
          title="Necessary"
          cookieType="necessary"
          allowedCookies={allowedCookies}
          setAllowedCookies={setAllowedCookies}
          alwaysEnabled
          className="mb-2"
        />
        <CookieCategory
          title="Functional"
          cookieType="functional"
          allowedCookies={allowedCookies}
          setAllowedCookies={setAllowedCookies}
          className="mb-2"
        />
        <CookieCategory
          title="Analytics"
          cookieType="analytics"
          allowedCookies={allowedCookies}
          setAllowedCookies={setAllowedCookies}
          className="mb-2"
        />
        <Button className="mt-3 ml-auto block text-[14px] whitespace-nowrap text-always-white normal-case shadow-none" variant="contained" color="primary" onClick={saveAndClose}>
          Save preferences
        </Button>
      </DialogContent>
    </LWDialog>
  );
};

export default CookieDialog;
