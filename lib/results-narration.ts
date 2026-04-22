import type { AnalysisResult, CategoryResult } from "@/lib/types";

export interface ResultsNarration {
  label: string;
  summary: string;
}

function normalizeText(text: string) {
  const normalized = text
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return "";
  }

  return normalized.replace(/^"+|"+$/g, "");
}

function firstSentence(text: string) {
  const normalized = normalizeText(text);
  const match = normalized.match(/^.+?[.!?](?=\s|$)/);

  return (match?.[0] ?? normalized).replace(/[.!?]+$/, "");
}

function toSingleSentence(text: string) {
  const first = firstSentence(text).trim();
  return first ? `${first}.` : "";
}

function shortClause(category: CategoryResult) {
  return firstSentence(category.commentary).toLowerCase();
}

function getStrongestCategory(categories: CategoryResult[]) {
  return [...categories].sort((left, right) => right.score - left.score)[0];
}

function getWeakestCategory(categories: CategoryResult[]) {
  return [...categories].sort((left, right) => left.score - right.score)[0];
}

export function buildResultsNarration(
  result: AnalysisResult
): ResultsNarration {
  const modelSummary = toSingleSentence(result.spokenSummary ?? "");

  if (modelSummary) {
    return {
      label: "FINAL READ",
      summary: modelSummary,
    };
  }

  const strongest = getStrongestCategory(result.categories);
  const weakest = getWeakestCategory(result.categories);
  const summary = toSingleSentence(
    `${firstSentence(result.overallSummary)} but ${shortClause(strongest)}, and ${shortClause(weakest)}`
  );

  return {
    label: "FINAL READ",
    summary,
  };
}
