import i18n from "@/i18n";

export const EVENTS_PATH = "/events";
export const LEADERBOARD_PATH = "/leaderboard";

export function homePath(adventure: boolean): string {
  return adventure ? LEADERBOARD_PATH : EVENTS_PATH;
}

export function homeLabel(adventure: boolean): string {
  return i18n.t(adventure ? "nav.leaderboard" : "nav.events");
}

export function homeCtaLabel(adventure: boolean): string {
  return i18n.t(adventure ? "home.openLeaderboard" : "home.browseEvents");
}
