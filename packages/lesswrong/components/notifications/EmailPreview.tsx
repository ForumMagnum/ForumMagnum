import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import FormatDate from '../common/FormatDate';
import TabButton from '../common/TabButton';

export const MOBILE_EMAIL_PREVIEW_WIDTH = 390;

export type EmailPreviewBodyView = "html" | "text";
export type EmailPreviewViewport = "desktop" | "mobile";
export type EmailPreviewColorMode = "light" | "dark" | "auto";

const CSS_COLOR_SCHEMES: Record<EmailPreviewColorMode, string> = {
  light: "light",
  dark: "dark",
  auto: "light dark",
};

const COLOR_MODE_OPTIONS: { colorMode: EmailPreviewColorMode; label: string }[] = [
  { colorMode: "light", label: "Light mode" },
  { colorMode: "dark", label: "Dark mode" },
  { colorMode: "auto", label: "Auto" },
];

const BODY_VIEW_TABS: { bodyView: EmailPreviewBodyView; label: string }[] = [
  { bodyView: "html", label: "HTML" },
  { bodyView: "text", label: "Text" },
];

const COLOR_MODE_CLASSES: Record<EmailPreviewColorMode, string> = {
  light: "scheme-light",
  dark: "scheme-dark",
  auto: "scheme-light-dark",
};

// The frame is collapsed before measuring so that it can shrink as well as
// grow, eg when switching from the mobile viewport back to the desktop one.
function fitFrameToContent(frame: HTMLIFrameElement | null) {
  const frameDocument = frame?.contentDocument;
  if (!frame || !frameDocument) {
    return;
  }
  frame.style.height = "0px";
  const contentHeight = Math.max(
    frameDocument.body.scrollHeight,
    frameDocument.documentElement.scrollHeight,
  );
  frame.style.height = `${contentHeight + 2}px`;
}

// A frame whose color-scheme differs from its document's gets an opaque canvas,
// so without this a dark frame still paints a white page behind the email. This
// doesn't reach @media (prefers-color-scheme) rules inside the email: browsers
// answer those from the OS setting, so they only respond to "auto".
function syncFrameColorScheme(frame: HTMLIFrameElement | null, colorMode: EmailPreviewColorMode) {
  const frameRoot = frame?.contentDocument?.documentElement;
  if (frameRoot) {
    frameRoot.style.colorScheme = CSS_COLOR_SCHEMES[colorMode];
  }
}

export const EmailPreviewHeaders = ({ email, sentDate, extraHeaders = [] }: {
  email: EmailPreview,
  sentDate?: Date,
  extraHeaders?: { name: string, content: React.ReactNode }[],
}) => {
  return <dl className="mx-0 mt-0 mb-3 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-[14px] leading-[1.5] wrap-anywhere text-normal">
    {sentDate && <>
      <dt className="font-semibold text-grey-600">Sent</dt>
      <dd className="m-0">
        <FormatDate date={sentDate} format="LLL z" tooltip={false}/>
      </dd>
    </>}
    <dt className="font-semibold text-grey-600">Subject</dt>
    <dd className="m-0">{email.subject}</dd>
    <dt className="font-semibold text-grey-600">To</dt>
    <dd className="m-0">{email.to}</dd>
    {extraHeaders.map(({ name, content }) => <React.Fragment key={name}>
      <dt className="font-semibold text-grey-600">{name}</dt>
      <dd className="m-0">{content}</dd>
    </React.Fragment>)}
  </dl>;
}

export const EmailPreviewBody = ({
  email,
  bodyView,
  colorMode,
  viewport = "desktop",
  fullHeight,
  className,
}: {
  email: EmailPreview,
  bodyView: EmailPreviewBodyView,
  colorMode: EmailPreviewColorMode,
  viewport?: EmailPreviewViewport,
  fullHeight?: boolean,
  className?: string,
}) => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  // Changing the viewport reflows the email without reloading the frame, so
  // the height has to be remeasured outside of the load handler.
  useEffect(() => {
    if (fullHeight) {
      fitFrameToContent(frameRef.current);
    }
  }, [fullHeight, viewport, email.html]);

  useEffect(() => {
    syncFrameColorScheme(frameRef.current, colorMode);
  }, [colorMode]);

  const handleFrameLoad = (event: React.SyntheticEvent<HTMLIFrameElement>) => {
    syncFrameColorScheme(event.currentTarget, colorMode);
    if (fullHeight) {
      fitFrameToContent(event.currentTarget);
    }
  };

  const surfaceClasses = classNames(
    COLOR_MODE_CLASSES[colorMode],
    // Not palette colors: these follow the selected color mode, not the site theme.
    "bg-[light-dark(white,#1e1e1e)] text-grey-alpha",
    className,
  );

  if (bodyView === "text") {
    return <div className={classNames(
      "box-border h-[300px] w-full max-w-[800px] overflow-y-scroll border border-grey-alpha p-2.5 font-mono text-[13px] wrap-break-word whitespace-pre-wrap",
      surfaceClasses,
    )}>
      {email.text}
    </div>;
  }
  if (!email.html) {
    return <div className={classNames(
      "box-border h-[300px] w-full max-w-[800px] overflow-y-scroll border border-grey-alpha p-2.5 type-comment! font-mono text-[14px] wrap-break-word whitespace-normal",
      surfaceClasses,
    )}>
      The HTML version of this email isn't available. Older sent emails were
      logged without their HTML, so only the text version was kept.
    </div>;
  }
  return <iframe
    ref={frameRef}
    className={classNames(
      "mx-auto block h-[500px] w-full border border-grey-alpha/20",
      viewport === "mobile" ? "max-w-[390px]" : "max-w-[800px]",
      surfaceClasses,
    )}
    srcDoc={email.html}
    sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    title={`Email preview: ${email.subject}`}
    onLoad={handleFrameLoad}
  />;
}

export const EmailPreview = ({ email, sentDate }: {
  email: EmailPreview,
  sentDate?: Date,
}) => {
  const [bodyView, setBodyView] = useState<EmailPreviewBodyView>(email.html ? "html" : "text");
  const [colorMode, setColorMode] = useState<EmailPreviewColorMode>("light");

  const handleColorModeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = COLOR_MODE_OPTIONS.find((option) => option.colorMode === event.target.value);
    if (!selected) {
      throw new Error(`Unrecognized email preview color mode: ${event.target.value}`);
    }
    setColorMode(selected.colorMode);
  };

  return <div className="mb-10 min-w-0">
    <EmailPreviewHeaders email={email} sentDate={sentDate}/>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-grey-600">
      <div className="flex gap-2">
        {BODY_VIEW_TABS.map((tab) => <TabButton
          key={tab.bodyView}
          label={tab.label}
          isActive={bodyView === tab.bodyView}
          onClick={() => setBodyView(tab.bodyView)}
          showTooltip={false}
        />)}
      </div>
      <label>
        <span>Color mode</span>
        <select className="ml-2 rounded-none border border-grey-alpha/10 bg-paper px-2 py-1 [font-family:inherit] [font-size:inherit] text-normal" value={colorMode} onChange={handleColorModeChange}>
          {COLOR_MODE_OPTIONS.map((option) => <option key={option.colorMode} value={option.colorMode}>
            {option.label}
          </option>)}
        </select>
      </label>
    </div>
    <div className="box-border h-[500px] min-h-[200px] w-full max-w-full min-w-[280px] resize overflow-hidden border border-grey-alpha/20">
      <EmailPreviewBody
        email={email}
        bodyView={bodyView}
        colorMode={colorMode}
        className="h-full max-w-none border-none"
      />
    </div>
  </div>;
}

export default EmailPreview;
