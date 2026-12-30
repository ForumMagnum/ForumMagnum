import React from 'react'

export const validatedCalendlyUrl = (url: string) => {
  if (url === "") return {valid: true, url: ""}
  let calendlyUrl = null
  try {
    // new URL("www.calendly.com") is a type error, so we want to add the protocol to the front if it's not there
    calendlyUrl = new URL(url.slice(0,4) === "http" ? url : `https://${url}`)
    const valid = calendlyUrl.hostname.match(/^(www\.)?calendly.com$/) !== null
    return {valid, url: valid ? calendlyUrl.toString() : url}
  } catch (e) {
    return {valid: false, url: url}
  }
}

const CalendlyIFrame = ({url}: {url: string,}) => {
  const valid = validatedCalendlyUrl(url)
  if (!valid.valid) return <div>Invalid Calendly URL</div>
  // The IFrame element is used in the modal, but is stripped out by CKEditor
  // We extend the MediaEmbed CKEditor plugin's config to allow Calendly.
  // It wants divs with data-oembed-url attributes, so we add that here.
  // Maybe one day they will change that and this will break.
  // See https://ckeditor.com/docs/ckeditor5/latest/features/media-embed.html#extending-media-providers
  return  <div data-oembed-url={valid.url}>
    <div className="[&_iframe]:mx-[5px] [&_iframe]:h-[750px] [&_iframe]:w-[calc(100%_-_10px)] [&_iframe]:rounded-[10px] [&_iframe]:border-2 [&_iframe]:border-grey-200 [&_iframe]:p-0">
      <iframe
        sandbox="allow-scripts allow-same-origin allow-forms"
        src={valid.url}
      ></iframe>
    </div>
  </div>
}

export default CalendlyIFrame;


