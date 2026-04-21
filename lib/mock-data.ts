import {
  AnalysisResult,
  CategoryResult,
  VibeProfile,
  calculateOverallScore,
  getRank,
} from "./types";

const mockSets: CategoryResult[][] = [
  [
    {
      key: "looks",
      label: "LOOKS RATING",
      score: 82,
      commentary:
        "Face card is doing some of the heavy lifting, thankfully. You are not busted, but let us not pretend this is a historic visual event.",
    },
    {
      key: "fit",
      label: "FIT RATING",
      score: 73,
      commentary:
        "The fit is trying to imply taste, but the execution is not all the way there. It feels like you knew the assignment and still turned in a draft.",
    },
    {
      key: "environment",
      label: "ENVIRONMENT RATING",
      score: 65,
      commentary:
        "Weather-wise this is a little delusional. The outfit wanted a cinematic moment and forgot the climate exists.",
    },
  ],
  [
    {
      key: "looks",
      label: "LOOKS RATING",
      score: 91,
      commentary:
        "Okay, annoyingly enough, the face is serving. The confidence and presentation are so locked that it almost makes me mad.",
    },
    {
      key: "fit",
      label: "FIT RATING",
      score: 88,
      commentary:
        "This fit actually has a point of view, which is rare around here. The silhouette, styling, and attitude are aligned instead of fighting each other.",
    },
    {
      key: "environment",
      label: "ENVIRONMENT RATING",
      score: 72,
      commentary:
        "A little too committed for the weather, but not enough to tank the whole thing. It is impractical in a hot-girl-with-a-plan way, not a clueless way.",
    },
  ],
  [
    {
      key: "looks",
      label: "LOOKS RATING",
      score: 45,
      commentary:
        "I need the face, posture, and presence to clock in, because right now this is giving unpaid extra. The visual impact is just not landing.",
    },
    {
      key: "fit",
      label: "FIT RATING",
      score: 52,
      commentary:
        "This is not hitting the aesthetic at all. The clothes are on your body, congratulations, but the styling is confused, lazy, and lowkey fighting itself.",
    },
    {
      key: "environment",
      label: "ENVIRONMENT RATING",
      score: 90,
      commentary:
        "At least the weather check passed, because something had to. Functionally this is doing way more than the fit itself.",
    },
  ],
];

let lastIndex = -1;

function clampScore(score: number) {
  return Math.max(0, Math.min(99, score));
}

function withBenchmarkBias(
  category: CategoryResult,
  profile?: VibeProfile
): CategoryResult {
  const lookRefs = profile?.lookReferenceImages.length ?? 0;
  const fitRefs = profile?.fitReferenceImages.length ?? 0;

  if (category.key === "looks" && lookRefs > 0) {
    return {
      ...category,
      score: clampScore(category.score + Math.min(lookRefs * 2, 8)),
      commentary: category.commentary,
    };
  }

  if (category.key === "fit" && fitRefs > 0) {
    return {
      ...category,
      score: clampScore(category.score + Math.min(fitRefs * 2, 8)),
      commentary: category.commentary,
    };
  }

  if (category.key === "environment" && (lookRefs > 0 || fitRefs > 0)) {
    return {
      ...category,
      commentary: category.commentary,
    };
  }

  return category;
}

export function getMockAnalysis(profile?: VibeProfile): AnalysisResult {
  let index: number;
  do {
    index = Math.floor(Math.random() * mockSets.length);
  } while (index === lastIndex && mockSets.length > 1);
  lastIndex = index;

  const categories = mockSets[index].map((category) =>
    withBenchmarkBias(category, profile)
  );
  const overallScore = calculateOverallScore(categories);
  const rank = getRank(overallScore);

  const summaries: Record<string, string> = {
    SS: "This ate so hard it is honestly irritating. There is basically nothing to clown here.",
    S: "Very strong. Not perfect, but still good enough to make weaker fits feel embarrassed.",
    A: "Cute enough, but relax. The vision is there, the execution just is not fully elite.",
    B: "Mid with effort. Not tragic, not iconic, just kind of standing there asking for credit.",
    C: "There are ingredients, but the recipe is not recipe-ing.",
    D: "This needs a hard reset because almost none of this is helping each other.",
  };

  return {
    categories,
    overallRank: rank,
    overallScore,
    overallSummary: summaries[rank],
  };
}
