import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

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
  spokenSummary?: string;
}

export interface WeatherSnapshot {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  location: string;
}

export interface VibeProfile {
  lookReferenceImages: string[];
  fitReferenceImages: string[];
  lookBenchmarkProfile: string | null;
  fitBenchmarkProfile: string | null;
}

export const RANK_TIERS = {
  SS: { min: 90, color: "#ffffff", label: "LEGENDARY" },
  S:  { min: 80, color: "#FFD700", label: "ELITE" },
  A:  { min: 70, color: "#00FF8A", label: "SOLID" },
  B:  { min: 60, color: "#00CFFF", label: "DECENT" },
  C:  { min: 50, color: "#FF9500", label: "MID" },
  D:  { min: 0,  color: "#FF3B3B", label: "ROUGH" },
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
    looks: 0.35,
    fit: 0.5,
    environment: 0.15,
  };
  return Math.round(
    categories.reduce(
      (sum, cat) => sum + cat.score * (weights[cat.key] || 0.33),
      0
    )
  );
}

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

export interface CropInsetFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  connectorX: number;
  connectorY: number;
}

export interface CropInsetDescriptor {
  id: string;
  label: string;
  code: string;
  frame: CropInsetFrame;
}

export type HandLandmarks = NormalizedLandmark[];

export type GestureState = "idle" | "detecting" | "holding" | "triggered";
