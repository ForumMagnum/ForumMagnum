import type { PollProps } from "./constants";

export const POLL_COLOR_SCHEMES: PollProps["colorScheme"][] = [
  { darkColor: "#06005C", lightColor: "#FFFFFF", bannerTextColor: "#FFFFFF" },
  { darkColor: "#1D2A17", lightColor: "#FFFFFF", bannerTextColor: "#FFFFFF" },
  { darkColor: "#7B3402", lightColor: "#FFFFFF", bannerTextColor: "#FFFFFF" },
  { darkColor: "#F3F3E1", lightColor: "#222222", bannerTextColor: "#222222" },
];

const DEFAULT_POLL_PROPS: PollProps = {
  question: "Ask a question",
  agreeWording: "agree",
  disagreeWording: "disagree",
  colorScheme: POLL_COLOR_SCHEMES[0],
  duration: { days: 1, hours: 0, minutes: 0 },
};

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeDurationUnit(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

export function normalizePollProps(value: unknown): PollProps {
  const props = isRecord(value) ? value : {};
  const duration = isRecord(props.duration) ? props.duration : {};
  const requestedColorScheme = isRecord(props.colorScheme) ? props.colorScheme : {};
  const colorScheme = POLL_COLOR_SCHEMES.find((scheme) =>
    scheme.darkColor === requestedColorScheme.darkColor &&
    scheme.lightColor === requestedColorScheme.lightColor &&
    scheme.bannerTextColor === requestedColorScheme.bannerTextColor
  ) ?? DEFAULT_POLL_PROPS.colorScheme;

  return {
    question: typeof props.question === "string" ? props.question : DEFAULT_POLL_PROPS.question,
    agreeWording: typeof props.agreeWording === "string" ? props.agreeWording : DEFAULT_POLL_PROPS.agreeWording,
    disagreeWording: typeof props.disagreeWording === "string" ? props.disagreeWording : DEFAULT_POLL_PROPS.disagreeWording,
    colorScheme: { ...colorScheme },
    duration: {
      days: normalizeDurationUnit(duration.days, DEFAULT_POLL_PROPS.duration.days),
      hours: normalizeDurationUnit(duration.hours, DEFAULT_POLL_PROPS.duration.hours),
      minutes: normalizeDurationUnit(duration.minutes, DEFAULT_POLL_PROPS.duration.minutes),
    },
  };
}

export function parsePollProps(value: string | null | undefined): PollProps {
  if (!value) return normalizePollProps(undefined);

  try {
    return normalizePollProps(JSON.parse(value));
  } catch {
    return normalizePollProps(undefined);
  }
}
