export const EVENTS_PATH = "/events";
export const LEADERBOARD_PATH = "/leaderboard";

export function homePath(adventure: boolean): string {
  return adventure ? LEADERBOARD_PATH : EVENTS_PATH;
}

export function homeLabel(adventure: boolean): string {
  return adventure ? "Leaderboard" : "Events";
}

export function homeCtaLabel(adventure: boolean): string {
  return adventure ? "Open the leaderboard" : "Browse events";
}
