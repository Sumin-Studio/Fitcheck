import {
  calculateOverallScore,
  getRank,
  type AnalysisResult,
  type CategoryResult,
} from "@/lib/types";

export interface FitcheckModelOutput {
  looksScore: number;
  looksCommentary: string;
  fitScore: number;
  fitCommentary: string;
  environmentScore: number;
  environmentCommentary: string;
  overallSummary: string;
}

export const FITCHECK_OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "looksScore",
    "looksCommentary",
    "fitScore",
    "fitCommentary",
    "environmentScore",
    "environmentCommentary",
    "overallSummary",
  ],
  properties: {
    looksScore: {
      type: "integer",
      minimum: 0,
      maximum: 99,
    },
    looksCommentary: {
      type: "string",
    },
    fitScore: {
      type: "integer",
      minimum: 0,
      maximum: 99,
    },
    fitCommentary: {
      type: "string",
    },
    environmentScore: {
      type: "integer",
      minimum: 0,
      maximum: 99,
    },
    environmentCommentary: {
      type: "string",
    },
    overallSummary: {
      type: "string",
    },
  },
} as const;

function clampScore(score: number) {
  return Math.max(0, Math.min(99, Math.round(score)));
}

function trimCommentary(commentary: string) {
  return commentary.trim().replace(/\s+/g, " ");
}

export function toAnalysisResult(payload: FitcheckModelOutput): AnalysisResult {
  const categories: CategoryResult[] = [
    {
      key: "looks",
      label: "LOOKS RATING",
      score: clampScore(payload.looksScore),
      commentary: trimCommentary(payload.looksCommentary),
    },
    {
      key: "fit",
      label: "FIT RATING",
      score: clampScore(payload.fitScore),
      commentary: trimCommentary(payload.fitCommentary),
    },
    {
      key: "environment",
      label: "ENVIRONMENT RATING",
      score: clampScore(payload.environmentScore),
      commentary: trimCommentary(payload.environmentCommentary),
    },
  ];

  const overallScore = calculateOverallScore(categories);

  return {
    categories,
    overallScore,
    overallRank: getRank(overallScore),
    overallSummary: trimCommentary(payload.overallSummary),
  };
}
