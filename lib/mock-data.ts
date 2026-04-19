import { AnalysisResult, CategoryResult, calculateOverallScore, getRank } from "./types";

const mockSets: CategoryResult[][] = [
  [
    {
      key: "vibe",
      label: "VIBE MATCH",
      score: 82,
      commentary:
        "Mostly on-theme. The silhouette reads clean and intentional — shoes pull it slightly away from the darker reference vibe.",
    },
    {
      key: "expensiveness",
      label: "DRIP LEVEL",
      score: 73,
      commentary:
        "Looks like you know a guy at Dover Street. Not screaming money, but quietly expensive energy.",
    },
    {
      key: "weather",
      label: "WEATHER FIT",
      score: 65,
      commentary:
        "Sydney's hitting 27° today. This layering situation is ambitious. Respect the commitment, question the sweat.",
    },
  ],
  [
    {
      key: "vibe",
      label: "VIBE MATCH",
      score: 91,
      commentary:
        "Dead on. This is exactly the reference energy — proportions, palette, attitude. The fit speaks fluent vibe.",
    },
    {
      key: "expensiveness",
      label: "DRIP LEVEL",
      score: 88,
      commentary:
        "Quietly devastating. The kind of outfit where people Google the brand after you leave.",
    },
    {
      key: "weather",
      label: "WEATHER FIT",
      score: 72,
      commentary:
        "Slight overcommitment for the conditions but Sydney's unpredictable. You'll survive the walk to the café.",
    },
  ],
  [
    {
      key: "vibe",
      label: "VIBE MATCH",
      score: 45,
      commentary:
        "This is a different conversation entirely. The references said one thing, you said another. Bold, but off-script.",
    },
    {
      key: "expensiveness",
      label: "DRIP LEVEL",
      score: 52,
      commentary:
        "Mall-core adjacent. Not bad, just... democratically priced. The fit has public transport energy.",
    },
    {
      key: "weather",
      label: "WEATHER FIT",
      score: 90,
      commentary:
        "Perfectly calibrated for Sydney right now. If nothing else, you will be thermally comfortable.",
    },
  ],
];

let lastIndex = -1;

export function getMockAnalysis(): AnalysisResult {
  let index: number;
  do {
    index = Math.floor(Math.random() * mockSets.length);
  } while (index === lastIndex && mockSets.length > 1);
  lastIndex = index;

  const categories = mockSets[index];
  const overallScore = calculateOverallScore(categories);
  const rank = getRank(overallScore);

  const summaries: Record<string, string> = {
    SS: "Immaculate. The algorithm has nothing to add.",
    S: "Genuinely impressive. Minor notes at best.",
    A: "Strong showing. A few edges to refine but the vision is clear.",
    B: "Solid foundation. Some pieces land, others drift.",
    C: "There's potential here, buried under some choices.",
    D: "The fit needs a rethink. Start from the shoes up.",
  };

  return {
    categories,
    overallRank: rank,
    overallScore,
    overallSummary: summaries[rank],
  };
}
