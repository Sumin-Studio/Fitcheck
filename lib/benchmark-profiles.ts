export interface BenchmarkProfileOutput {
  lookBenchmarkProfile: string;
  fitBenchmarkProfile: string;
}

export const BENCHMARK_PROFILE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["lookBenchmarkProfile", "fitBenchmarkProfile"],
  properties: {
    lookBenchmarkProfile: {
      type: "string",
    },
    fitBenchmarkProfile: {
      type: "string",
    },
  },
} as const;

function normalizeProfile(text: string) {
  return text.trim().replace(/\s+/g, " ");
}

export function sanitizeBenchmarkProfile(payload: BenchmarkProfileOutput) {
  return {
    lookBenchmarkProfile: normalizeProfile(payload.lookBenchmarkProfile),
    fitBenchmarkProfile: normalizeProfile(payload.fitBenchmarkProfile),
  };
}
