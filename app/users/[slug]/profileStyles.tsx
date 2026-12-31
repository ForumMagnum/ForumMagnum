import classNames from "classnames";

export const PROFILE_PAGE_DIVIDER_CLASSES = "border-b border-[light-dark(rgba(140,110,70,.14),--alpha(var(--lw-color-grey-alpha)/28%))]";
export const PROFILE_PAGE_EMPTY_STATE_CONTAINER_CLASSES = "flex w-full flex-col items-start justify-start px-0 pt-4 pb-8 text-left";
export const PROFILE_PAGE_EMPTY_STATE_IMAGE_CLASSES = "mt-2 w-full max-w-[380px] overflow-hidden [&_img]:block [&_img]:h-auto [&_img]:w-full [&_img]:opacity-85 [&_img]:mix-blend-multiply [&_img]:filter-none dark:[&_img]:mix-blend-normal";
export const PROFILE_PAGE_EMPTY_STATE_DESCRIPTION_CLASSES = "m-0 text-[15px] leading-[1.5] font-normal text-dim italic";
export const PROFILE_PAGE_SORT_PANEL_HEADER_CLASSES = "mb-1.5 text-[13px] font-semibold text-dim italic";
export const PROFILE_PAGE_SORT_PANEL_OPTION_CLASSES = "block w-fit cursor-pointer border-none bg-transparent py-1 pr-0 pl-4 text-left font-sans text-[14px] transition-[color] duration-150 hover:text-normal";
export const PROFILE_PAGE_ARTICLE_LINK_CLASSES = "block text-inherit no-underline hover:opacity-100";
export const PROFILE_PAGE_READ_MORE_LINK_CLASSES = "font-sans text-[14px] font-normal text-primary-main no-underline hover:opacity-67";

export function TabPanel({className, children}: {className?: string, children: React.ReactNode}) {
  return <div className={classNames(
    "flex animate-[profileTabSlideIn_0.4s_cubic-bezier(0.4,0,0.2,1)] flex-col gap-2 max-[631px]:order-1",
    className,
  )}>
    {children}
  </div>;
}
