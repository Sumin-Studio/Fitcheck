import type { AnalysisResult, CategoryResult } from "@/lib/types";

export interface ResultsNarration {
  label: string;
  summary: string;
}

const CATEGORY_INTROS: Record<string, string> = {
  looks: "looks-wise",
  fit: "the fit is",
  environment: "weather-wise",
};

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

function categoryClause(category: CategoryResult) {
  const intro = CATEGORY_INTROS[category.key] ?? category.label.toLowerCase();
  return `${intro}, ${firstSentence(category.commentary).toLowerCase()}`;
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
  const modelSummary = normalizeText(result.spokenSummary ?? "");

  if (modelSummary) {
    return {
      label: "FINAL READ",
      summary: modelSummary,
    };
  }

  const strongest = getStrongestCategory(result.categories);
  const weakest = getWeakestCategory(result.categories);
  const summary = [
    normalizeText(result.overallSummary),
    `${categoryClause(strongest)}, but ${categoryClause(weakest)}.`,
  ].join(" ");

  return {
    label: "FINAL READ",
    summary,
  };
}
