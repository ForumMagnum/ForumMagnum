import { sendMailgunEmail } from './sendEmail';
import React from 'react';
import { getUserEmail, userEmailAddressIsVerified} from '../../lib/collections/users/helpers';
import { forumTitleSetting, type ForumTypeString } from '../../lib/instanceSettings';
import { getForumTheme } from '../../themes/forumTheme';

import { computeContextFromUser } from '../vulcan-lib/apollo-server/context';
import { emailTokenTypesByName } from '../emails/emailTokens';
import { captureException } from '@/lib/sentryWrapper';
import { isE2E } from '../../lib/executionEnvironment';
import { cheerioParse, cheerioParseDocument } from '../utils/htmlUtil';
import { getSiteUrl } from '@/lib/vulcan-lib/utils';
import { createLWEvent } from '../collections/lwevents/mutations';
import { createAnonymousContext } from '../vulcan-lib/createContexts';
import { ThemeOptions } from '@/themes/themeNames';
import { EmailWrapper } from '../emailComponents/EmailWrapper';
import { utmifyForumBacklinks, UtmParam } from '../analytics/utm-tracking';
import { backgroundTask } from '../utils/backgroundTask';
import { runQuery } from '../vulcan-lib/query';
import { CurrentUserQuery } from '@/lib/crud/currentUserQuery';
import type { StyleDefinition } from '../styleGeneration';
import { prerenderToNodeStream } from 'react-dom/static';
import { EmailContextType } from '../emailComponents/emailContext';
import { generateEmailStylesheet } from '@/lib/styleHelpers';
import { isBaseStylePriority } from '@/lib/jssStyles';
import partition from 'lodash/partition';
import { compileEmailTailwind } from './emailTailwind';
import { replaceMathWithImages } from '../utils/mathImages';
import { htmlToMarkdown } from '../editor/conversionUtils';

export interface RenderedEmail {
  user: DbUser | null,
  to: string,
  from: string,
  subject: string,
  html: string,
  text: string,
  footerRecommendationPostIds: string[],
}

type BodyLogSummarizer = (email: RenderedEmail) => Record<string, unknown>;

// Doctype string at the header of HTML emails
const emailDoctype = '<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN" "http://www.w3.org/TR/html4/loose.dtd">';

// Global email CSS, inherited from Vulcan-Starter. Some of this is about
// handling the top-level table layout; some of it looks like workarounds for
// specific dysfunctional email clients (like the ".ExternalClass" and
// ".yshortcuts" entries.)
const emailGlobalCss = (forumType: ForumTypeString) => `
  .ReadMsgBody { width: 100%; }
  .ExternalClass {width: 100%; }
  .ExternalClass, .ExternalClass p, .ExternalClass span, .ExternalClass font, .ExternalClass td, .ExternalClass div {line-height:100%;}
  body {-webkit-text-size-adjust:none; -ms-text-size-adjust:none;}
  body {margin:0; padding:0;}
  table {border-spacing:0;}
  table td {border-collapse:collapse;}
  .yshortcuts a {border-bottom: none !important;}

  /* Constrain email width for small screens. Gmail and Outlook.com ignore
     attribute selectors like table[class="email-container"], so these use classes. */
  @media screen and (max-width: 600px) {
    .email-container {
      width: 95% !important;
    }
    .wrapper{
      font-size: 14px !important;
    }
  }

  /* Give content more room on mobile */
  @media screen and (max-width: 480px) {
    .container-padding {
      padding-left: 12px !important;
      padding-right: 12px !important;
    }
  }
  
  /* Global styles that apply eg inside of posts */
  a {
    color: ${getForumTheme({name: "default"}, forumType).palette.primary.main};
  }
  blockquote {
    border-left: solid 3px #e0e0e0;
    padding: .75em 2em;
    margin: 0;
    color: rgba(0,0,0, 0.87);
  }
`;

function addEmailBoilerplate({ css, title, body, forumType }: {
  css: string,
  title: string,
  body: string,
  forumType: ForumTypeString,
}): string
{
  return `
    <html lang="en">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/>
      <!-- So that mobile webkit will display zoomed in -->
      <meta name="viewport" content="initial-scale=1.0"/>
      <!-- disable auto telephone linking in iOS -->
      <meta name="format-detection" content="telephone=no"/>
   
      <title>${title}</title>
      <style>
        ${emailGlobalCss(forumType)}
        ${css}
      </style>
    </head>
    ${body}
    </html>
  `;
}

export async function renderToString(component: React.ReactNode) {
  const { prelude } = await prerenderToNodeStream(component);

  return new Promise<string>((resolve, reject) => {
    let data = '';
    prelude.on('data', chunk => {
      data += chunk;
    });
    prelude.on('end', () => resolve(data));
    prelude.on('error', reject);
  });
}

// Render an email. Arguments:
//
//   user: A user object. The user the email is being sent to, and also the
//     user whose perspective the body is rendered from (ie, withCurrentUser
//     will get this user).
//   subject: String. The email subject line.
//   bodyComponent: A React component, which will be used to render the body.
//   boilerplateGenerate: (optional) A function which takes a style block,
//     title, and HTML body (string), and assembles HTML boilerplate. Override
//     for simpler documents in unit tests.
//
// The same components HoCs that are used for rendering pages, can also be used
// in emails, with some restrictions:
//   * Everything must be server-side rendered.
//   * No click handlers, componentDidMount, or other client-side Javascript.
//   * While any JSS in withStyles will be included in the email, only a very
//     limited and inconsistent subset is supported by mail clients
//

export async function generateEmail({user, to, from, subject, bodyComponent, boilerplateGenerator=addEmailBoilerplate, utmParams, emailContext, mathImageSiteUrl}: {
  user: DbUser | null,
  to: string,
  from?: string,
  subject: string,
  bodyComponent: React.ReactNode,
  boilerplateGenerator?: (props: {css: string, title: string, body: string, forumType: ForumTypeString}) => string,
  utmParams?: Partial<Record<UtmParam, string>>;
  emailContext: EmailContextType,
  mathImageSiteUrl?: string,
}): Promise<RenderedEmail>
{
  if (!subject) throw new Error("Missing required argument: subject");
  if (!bodyComponent) throw new Error("Missing required argument: bodyComponent");

  // const { renderToStaticMarkup } = await import('react-dom/server');
  // const { prerenderToNodeStream } = await import('react-dom/static');

  // Set up Apollo
  
  // Use the user's last-used timezone, which is the timezone of their browser
  // the last time they visited the site. Potentially null, if they haven't
  // visited since before that feature was implemented.
  
  const themeOptions: ThemeOptions = {name: "default", siteThemeOverride: {}};
  const theme = getForumTheme(themeOptions, emailContext.resolverContext.forumType);
  
  // Render the REACT tree to an HTML string
  const renderedBody = await renderToString(bodyComponent);
  const { body, css: tailwindCss } = await compileEmailTailwind(renderedBody, theme);

  // Get JSS styles, which were added to emailContext as a byproduct of
  // renderToString. These go in the same order as on the site: base styles, then
  // Tailwind's styles, then other JSS styles, which win over Tailwind between
  // selectors of equal specificity.
  const [baseStyles, componentStyles] = partition(
    [...emailContext.stylesUsed],
    style => isBaseStylePriority(style?.options?.stylePriority ?? 0),
  );
  const baseCss = generateEmailStylesheet({ stylesUsed: new Set(baseStyles), theme });
  const componentCss = generateEmailStylesheet({ stylesUsed: new Set(componentStyles), theme });
  const css = baseCss + tailwindCss + componentCss;
  const html = boilerplateGenerator({ css, body, title:subject, forumType: emailContext.resolverContext.forumType })
  
  // Find any relative links, and convert them to absolute
  const htmlWithAbsoluteUrls = makeAllUrlsAbsolute(html, getSiteUrl(theme.forumType));
  const htmlWithUtmParams = utmifyForumBacklinks({ html: htmlWithAbsoluteUrls, utmParams, siteUrl: getSiteUrl(theme.forumType) });
  const htmlWithMathImages = replaceMathWithImages(htmlWithUtmParams, mathImageSiteUrl ?? getSiteUrl(theme.forumType));
  
  // Since emails can't use <style> tags, only inline styles, use the Juice
  // library to convert accordingly.
  const { default: Juice } = await import('juice');
  const inlinedHTML = Juice(htmlWithMathImages, { preserveMediaQueries: true });
  
  const plaintext = emailHtmlToMarkdown(htmlWithUtmParams);
  
  const fromAddress = from || (process.env.private_defaultEmail ?? "hello@world.com")
  if (!fromAddress) {
    throw new Error("No source email address configured. Make sure \"defaultEmail\" is set in your settings.json.");
  }
  
  const sitename = forumTitleSetting.get(theme.forumType);
  if (!sitename) {
    throw new Error("No site name configured. Make sure \"title\" is set in your settings.json.");
  }
  const taggedSubject = `[${sitename}] ${subject}`;
  
  return {
    user,
    to,
    from: fromAddress,
    subject: taggedSubject,
    html: emailDoctype + inlinedHTML,
    text: plaintext,
    footerRecommendationPostIds: emailContext.footerRecommendationPostIds,
  }
}

export async function createEmailContext(user: DbUser|null, forumTypeOrContext: ForumTypeString | ResolverContext): Promise<EmailContextType> {
  const resolverContextWithDefault = typeof forumTypeOrContext === "string"
    ? computeContextFromUser({ user, isSSR: false, forumType: forumTypeOrContext })
    : forumTypeOrContext;
  const currentUser = await runQuery(CurrentUserQuery, {}, resolverContextWithDefault);

  return {
    resolverContext: resolverContextWithDefault,
    stylesUsed: new Set<StyleDefinition<string, string>>(),
    currentUser: currentUser.data?.currentUser ?? null,
    footerRecommendationPostIds: [],
  };
}

export const wrapAndRenderEmail = async ({
  user,
  to,
  from,
  subject,
  body,
  utmParams,
  forumType,
  backgroundColor,
  includeUnsubscribeFooter = true,
  mathImageSiteUrl,
}: {
  forumType: ForumTypeString;
  user: DbUser | null;
  to: string;
  from?: string;
  subject: string;
  body: (emailContext: EmailContextType) => React.ReactNode;
  utmParams?: Partial<Record<UtmParam, string>>;
  backgroundColor?: string;
  includeUnsubscribeFooter?: boolean;
  mathImageSiteUrl?: string;
}): Promise<RenderedEmail> => {
  const emailContext = await createEmailContext(user, forumType);
  const unsubscribeAllLink = user && includeUnsubscribeFooter
    ? await emailTokenTypesByName.unsubscribeAll.generateLink(user._id, emailContext.resolverContext.forumType)
    : null;

  return await generateEmail({
    user,
    to,
    from,
    subject: subject,
    bodyComponent: <EmailWrapper
      unsubscribeAllLink={unsubscribeAllLink}
      emailContext={emailContext}
      backgroundColor={backgroundColor}
      includeUnsubscribeFooter={includeUnsubscribeFooter}
    >
      {body(emailContext)}
    </EmailWrapper>,
    emailContext,
    utmParams,
    mathImageSiteUrl,
  });
}

export const wrapAndSendEmail = async ({
  user,
  force = false,
  to,
  from,
  subject,
  body,
  utmParams,
  forumType,
  backgroundColor,
  includeUnsubscribeFooter,
  summarizeBodyForLog,
}: {
  forumType: ForumTypeString;
  user: DbUser | null;
  force?: boolean;
  to?: string;
  from?: string;
  subject: string;
  body: (emailContext: EmailContextType) => React.ReactNode;
  utmParams?: Partial<Record<UtmParam, string>>;
  backgroundColor?: string;
  includeUnsubscribeFooter?: boolean;
  /**
   * The emailSent event stores this in place of the email's html and text. For
   * high-volume emails whose bodies are too large to store for every recipient.
   */
  summarizeBodyForLog?: BodyLogSummarizer;
}): Promise<boolean> => {
  if (isE2E) {
    return true;
  }
  if (!to && !user) throw new Error("No destination email address for logged-out user email");
  const destinationAddress = to || getUserEmail(user)
  if (!destinationAddress) throw new Error("No destination email address for user email");

  const _reasonUserCantReceiveEmails = user && reasonUserCantReceiveEmails(user)
  if(!force && user && !!_reasonUserCantReceiveEmails) {
    //eslint-disable-next-line no-console
    console.log(`Skipping user ${user.username} when emailing: ${_reasonUserCantReceiveEmails}`);
    return false
  }

  try {
    const email = await wrapAndRenderEmail({ user, to: destinationAddress, from, subject, body, utmParams, forumType, backgroundColor, includeUnsubscribeFooter });
    const succeeded = await sendEmail(email);
    backgroundTask(logSentEmail(email, user, {succeeded}, forumType, summarizeBodyForLog));
    return succeeded;
  } catch(e) {
    // eslint-disable-next-line no-console
    console.error(e);
    captureException(e);
    return false;
  }
}

async function sendEmail(renderedEmail: RenderedEmail): Promise<boolean>
{
  if (process.env.NODE_ENV === 'production' || (process.env.private_enableDevelopmentEmails === "true")) {
    console.log("//////// Sending email..."); //eslint-disable-line
    console.log("to: " + renderedEmail.to); //eslint-disable-line
    console.log("subject: " + renderedEmail.subject); //eslint-disable-line
    console.log("from: " + renderedEmail.from); //eslint-disable-line
    
    return sendMailgunEmail(renderedEmail);
  } else {
    console.log("//////// Pretending to send email (not production and enableDevelopmentEmails is false)"); //eslint-disable-line
    console.log("to: " + renderedEmail.to); //eslint-disable-line
    console.log("subject: " + renderedEmail.subject); //eslint-disable-line
    console.log("from: " + renderedEmail.from); //eslint-disable-line
    console.log("//////// HTML version"); //eslint-disable-line
    console.log(renderedEmail.html); //eslint-disable-line
    console.log("//////// Plain-text version"); //eslint-disable-line
    console.log(renderedEmail.text); //eslint-disable-line
    return false;
  }
}

async function logSentEmail(renderedEmail: RenderedEmail, user: DbUser | null, additionalFields: any, forumType: ForumTypeString, summarizeBodyForLog?: BodyLogSummarizer) {
  const { html, text, footerRecommendationPostIds, ...emailFields } = renderedEmail;
  const loggedBody = summarizeBodyForLog ? summarizeBodyForLog(renderedEmail) : { html, text };

  // Replace user (object reference) in renderedEmail so we can log it in LWEvents
  const emailJson = {
    ...emailFields,
    ...loggedBody,
    user: user?._id,
  };
  // Log in LWEvents table
  await createLWEvent({
    data: {
      userId: user?._id,
      name: "emailSent",
      properties: {
        ...emailJson,
        ...additionalFields,
      },
      intercom: false,
    }
  }, createAnonymousContext({ forumType }))
}

// Returns a string explanation of why we can't send emails to a given user, or
// null if there is no such reason and we can email them.
function reasonUserCantReceiveEmails(user: DbUser): string|null
{
  if (user.deleted)
    return "User is deactivated"
  if (!user.email)
    return "No email address";
  if (!userEmailAddressIsVerified(user))
    return "Address is not verified";
  if (user.unsubscribeFromAll)
    return "Setting 'Do not send me any emails' is checked";
  
  return null;
}

/**
 * The plain-text part of an email is the markdown of its HTML body, using the
 * same conversion as the markdown API. Layout tables (marked with
 * role="presentation") are flattened first, since otherwise they would become
 * markdown tables with the whole email collapsed into their cells.
 */
function emailHtmlToMarkdown(html: string): string {
  const $ = cheerioParseDocument(html);
  $('table[role="presentation"]').each((_, table) => {
    const rows = $(table).children('thead, tbody, tfoot').children('tr').add($(table).children('tr'));
    const cellBlocks = rows.children('td, th').toArray().flatMap((cell) => $('<div></div>').append($(cell).contents()).toArray());
    $(table).replaceWith(cellBlocks);
  });
  return htmlToMarkdown($('body').html() ?? '');
}

function makeAllUrlsAbsolute(html: string, relativeTo: string): string {
  const $ = cheerioParse(html);
  
  $('a').each((_, element) => {
    const href = $(element).attr('href');
    
    // Skip if there's no href attribute or it's already absolute, empty, or just a hash
    if (!href || href.startsWith('http://') || href.startsWith('https://')
      || href === '' || href === '#' || href.startsWith('mailto:') || href.startsWith('tel:')
    ) {
      return;
    }
    
    try {
      const absoluteUrl = new URL(href, relativeTo).href;
      $(element).attr('href', absoluteUrl);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn(`Could not convert URL "${href}" to absolute: ${error}`);
    }
  });
  
  return $.html();
}
