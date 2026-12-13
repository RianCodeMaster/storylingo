/** The topics of daily life a phrase or word can belong to, the same for every language (pipeline/phrases.py TOPICS). */
export const TOPICS = ["health", "work", "office", "shopping", "housing", "travel", "social", "everyday"] as const;
export type Topic = (typeof TOPICS)[number];
export const isTopic = (t: string | null | undefined): t is Topic => !!t && (TOPICS as readonly string[]).includes(t);

export const TOPIC_ICONS: Record<Topic, string> = {
  health: "🩺", work: "💼", office: "🏛️", shopping: "🛒", housing: "🏠", travel: "🚆", social: "👋", everyday: "☀️",
};
