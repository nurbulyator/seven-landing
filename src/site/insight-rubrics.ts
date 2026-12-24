/**
 * The rubrics of the news feed. An editor picks one for a publication in the
 * CMS; it is stored in the body of the entry by its key. Free of imports, so
 * the CMS, the server and the tests share one list.
 */
export const insightRubrics = {
  company: "Новости компании",
  releases: "Изменения версий",
  law: "Изменения законодательства",
} as const;

export type InsightRubric = keyof typeof insightRubrics;

export function isInsightRubric(value: unknown): value is InsightRubric {
  return typeof value === "string" && Object.hasOwn(insightRubrics, value);
}
