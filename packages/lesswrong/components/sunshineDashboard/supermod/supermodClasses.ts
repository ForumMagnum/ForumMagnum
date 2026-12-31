export const LIST_ITEM_CLASSES = "flex min-w-0 cursor-pointer items-center overflow-hidden border-b border-b-grey-alpha/10 px-5 py-3 transition-[background-color] duration-100 hover:bg-grey-50";
// 20 - 3 to account for border
export const FOCUSED_LIST_ITEM_CLASSES = "border-l-[3px] border-l-primary-main bg-grey-100 pl-[17px]";

export const SECTION_TITLE_CLASSES = "text-[12px] font-semibold tracking-[0.5px] text-grey-600 uppercase";
export const EMPTY_PANEL_CLASSES = "p-10 text-center text-[14px] text-grey-600";

export const TOOLBAR_BUTTON_CLASSES = "flex min-w-auto items-center gap-1 px-3 py-1.5 text-[13px]";
export const TOOLBAR_BUTTON_ICON_CLASSES = "mr-1 w-3.5";

export function getKarmaColorClass(karma: number, goodKarma = 10): string {
  if (karma < 0) return "text-error-main";
  return karma < goodKarma ? "text-grey-600" : "text-primary-main";
}
