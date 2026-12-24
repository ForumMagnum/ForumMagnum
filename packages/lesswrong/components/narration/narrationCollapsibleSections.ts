/**
 * Keeps the collapsible sections that narration is reading inside of open.
 * Sections that it opened itself are closed again when it leaves them;
 * sections that the reader opened are left alone.
 */
export interface NarrationSectionExpander {
  /** The sections around what's being read, innermost first */
  enclosingSections: HTMLDetailsElement[]
  /** Sections that are open because narration opened them, and not because the reader did */
  autoExpandedSections: Set<HTMLDetailsElement>
  onSectionToggled: (event: Event) => void
}

export function createNarrationSectionExpander(): NarrationSectionExpander {
  const expander: NarrationSectionExpander = {
    enclosingSections: [],
    autoExpandedSections: new Set(),
    // If the reader closes a section that narration opened, then whatever opens
    // it after that is the reader too.
    onSectionToggled: ({ currentTarget }) => {
      if (currentTarget instanceof HTMLDetailsElement && !currentTarget.open) {
        forgetAutoExpandedSection(expander, currentTarget);
      }
    },
  };
  return expander;
}

function getEnclosingSections(element: Element|null): HTMLDetailsElement[] {
  const section = element?.closest("details");
  return section ? [section, ...getEnclosingSections(section.parentElement)] : [];
}

function autoExpandSection(expander: NarrationSectionExpander, section: HTMLDetailsElement) {
  section.open = true;
  expander.autoExpandedSections.add(section);
  section.addEventListener("toggle", expander.onSectionToggled);
}

function forgetAutoExpandedSection(expander: NarrationSectionExpander, section: HTMLDetailsElement) {
  expander.autoExpandedSections.delete(section);
  section.removeEventListener("toggle", expander.onSectionToggled);
}

/**
 * Closes a section. If its title is above the top of the viewport, what comes
 * after the section stays where it is on the screen, rather than moving up out
 * of view by the height of what was hidden.
 */
function closeSectionInPlace(section: HTMLDetailsElement) {
  const rectBefore = section.getBoundingClientRect();
  section.open = false;
  if (rectBefore.top < 0) {
    const rectAfter = section.getBoundingClientRect();
    window.scrollBy({ top: rectAfter.bottom - rectBefore.bottom, behavior: "instant" });
  }
}

/**
 * Updates which sections are open for narration having moved to `element`, or
 * having stopped, if it's null. A section is only opened on the way into it,
 * so if the reader closes it while it's being read, it stays closed.
 */
export function moveNarrationToSectionsAround(expander: NarrationSectionExpander, element: Element|null) {
  const enclosingSections = getEnclosingSections(element);
  const exitedSections = [...expander.autoExpandedSections].filter(section => !enclosingSections.includes(section));
  const enteredSections = enclosingSections.filter(section => !expander.enclosingSections.includes(section));
  expander.enclosingSections = enclosingSections;

  for (const section of exitedSections) {
    forgetAutoExpandedSection(expander, section);
    closeSectionInPlace(section);
  }
  for (const section of enteredSections) {
    if (!section.open) {
      autoExpandSection(expander, section);
    }
  }
}
