export const reviewLibraryGameOrigin = "https://lesswrong-explore.vercel.app";

export async function fetchLibraryIdentity(signal?: AbortSignal): Promise<string | null> {
  const response = await fetch("/api/reviewLibraryTicket", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Library sign-in is temporarily unavailable. Please try again.");
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("ticket" in result) || typeof result.ticket !== "string" || !result.ticket) {
    throw new Error("LessWrong could not confirm your library identity. Please try again.");
  }
  return result.ticket;
}
