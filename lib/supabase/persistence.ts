import type { AnalysisResult, VibeProfile, WeatherSnapshot } from "@/lib/types";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface RecordFitcheckAnalysisInput {
  model: string;
  profile?: VibeProfile;
  result: AnalysisResult;
  weather: WeatherSnapshot | null;
}

interface RecordBenchmarkProfileInput {
  fitBenchmarkProfile: string | null;
  fitReferenceCount: number;
  lookBenchmarkProfile: string | null;
  lookReferenceCount: number;
  model: string;
}

function getCategoryScore(result: AnalysisResult, key: string) {
  return result.categories.find((category) => category.key === key)?.score ?? 0;
}

export async function recordFitcheckAnalysis({
  model,
  profile,
  result,
  weather,
}: RecordFitcheckAnalysisInput) {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return false;
  }

  const { error } = await supabase.from("fitcheck_analyses").insert({
    categories: result.categories,
    environment_score: getCategoryScore(result, "environment"),
    fit_score: getCategoryScore(result, "fit"),
    look_benchmark_profile: profile?.lookBenchmarkProfile ?? null,
    looks_score: getCategoryScore(result, "looks"),
    metadata: {
      fitReferenceCount: profile?.fitReferenceImages.length ?? 0,
      lookReferenceCount: profile?.lookReferenceImages.length ?? 0,
    },
    model,
    overall_rank: result.overallRank,
    overall_score: result.overallScore,
    overall_summary: result.overallSummary,
    spoken_summary: result.spokenSummary ?? null,
    weather,
  });

  if (error) {
    throw new Error(error.message);
  }

  return true;
}

export async function recordBenchmarkProfileSnapshot({
  fitBenchmarkProfile,
  fitReferenceCount,
  lookBenchmarkProfile,
  lookReferenceCount,
  model,
}: RecordBenchmarkProfileInput) {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return false;
  }

  const { error } = await supabase.from("fitcheck_profiles").insert({
    fit_benchmark_profile: fitBenchmarkProfile,
    fit_reference_count: fitReferenceCount,
    look_benchmark_profile: lookBenchmarkProfile,
    look_reference_count: lookReferenceCount,
    metadata: {
      source: "benchmark-profiles-route",
    },
    model,
  });

  if (error) {
    throw new Error(error.message);
  }

  return true;
}
