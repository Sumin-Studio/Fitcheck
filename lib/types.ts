export type AppState = "camera" | "analyzing" | "results";

export interface CategoryResult {
  key: string;
  label: string;
  score: number;
  commentary: string;
}

export interface AnalysisResult {
  categories: CategoryResult[];
  overallRank: string;
  overallScore: number;
  overallSummary: string;
}

export interface WeatherSnapshot {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  location: string;
}

export interface VibeProfile {
  description: string;
  referenceImages: string[];
}

export const RANK_TIERS = {
  SS: { min: 90, color: "#fbbf24", label: "LEGENDARY" },
  S: { min: 80, color: "#a78bfa", label: "ELITE" },
  A: { min: 70, color: "#ef4444", label: "SOLID" },
  B: { min: 60, color: "#60a5fa", label: "DECENT" },
  C: { min: 50, color: "#fb923c", label: "MID" },
  D: { min: 0, color: "#f87171", label: "ROUGH" },
} as const;

export type RankTier = keyof typeof RANK_TIERS;

export function getRank(score: number): RankTier {
  if (score >= 90) return "SS";
  if (score >= 80) return "S";
  if (score >= 70) return "A";
  if (score >= 60) return "B";
  if (score >= 50) return "C";
  return "D";
}

export function calculateOverallScore(categories: CategoryResult[]): number {
  const weights: Record<string, number> = {
    vibe: 0.5,
    expensiveness: 0.3,
    weather: 0.2,
  };
  return Math.round(
    categories.reduce(
      (sum, cat) => sum + cat.score * (weights[cat.key] || 0.33),
      0
    )
  );
}

// Bounding box for a detected clothing region
export interface DetectionBox {
  id: string;
  label: string;
  code: string;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

export type GestureState = "idle" | "detecting" | "holding" | "triggered";
