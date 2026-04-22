import { NextResponse } from "next/server";
import {
  BENCHMARK_PROFILE_SCHEMA,
  sanitizeBenchmarkProfile,
  type BenchmarkProfileOutput,
} from "@/lib/benchmark-profiles";
import { recordBenchmarkProfileSnapshot } from "@/lib/supabase/persistence";
import type { VibeProfile } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODEL = "gpt-4.1-mini";

interface BenchmarkProfileRequestBody {
  profile?: Pick<VibeProfile, "lookReferenceImages" | "fitReferenceImages">;
}

function isDataUrl(value: string) {
  return /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(value);
}

function extractOutputText(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const response = payload as {
    output_text?: unknown;
    output?: Array<{
      content?: Array<{ type?: string; text?: string }>;
    }>;
  };

  if (typeof response.output_text === "string" && response.output_text.trim()) {
    return response.output_text;
  }

  for (const message of response.output ?? []) {
    for (const part of message.content ?? []) {
      if (part.type === "output_text" && typeof part.text === "string") {
        return part.text;
      }
    }
  }

  return null;
}

function buildSystemPrompt() {
  return [
    "You are building two hidden benchmark profiles for a fashion judging system.",
    "You will receive a set of LOOK reference images and a set of FIT reference images.",
    "Use every image provided in each set.",
    "Your job is to infer the standard that future live scans should be judged against.",
    "lookBenchmarkProfile must describe the physical beauty and presentation standard only: face appeal, grooming, confidence, camera-read, polish, body language, and overall presence.",
    "fitBenchmarkProfile must describe the outfit/style standard only: aesthetic lane, silhouette, palette, layering, styling aggression, footwear expectations, coherence, and what counts as failure.",
    "Both outputs should be written as compact internal benchmark briefs for another model, not as user-facing copy.",
    "Be specific, strict, and vivid.",
    "For fitBenchmarkProfile, explicitly describe what should be penalized, what should be rewarded, and what kinds of outfits clearly miss the lane.",
    "Do not mention individual image counts, do not mention that images were uploaded, and do not use bullet points.",
    "Return JSON matching the provided schema exactly.",
  ].join(" ");
}

function buildUserContent(profile: Pick<VibeProfile, "lookReferenceImages" | "fitReferenceImages">) {
  const content: Array<Record<string, unknown>> = [
    {
      type: "input_text",
      text: [
        "Build one hidden LOOK benchmark profile and one hidden FIT benchmark profile.",
        "Use all images in each section before writing the final benchmark summaries.",
      ].join(" "),
    },
  ];

  profile.lookReferenceImages.filter(isDataUrl).forEach((image, index) => {
    content.push({
      type: "input_text",
      text: `LOOK reference image ${index + 1}. Use this only to infer the human beauty/presentation standard.`,
    });
    content.push({
      type: "input_image",
      image_url: image,
      detail: "high",
    });
  });

  profile.fitReferenceImages.filter(isDataUrl).forEach((image, index) => {
    content.push({
      type: "input_text",
      text: `FIT reference image ${index + 1}. Use this only to infer the clothing/style standard.`,
    });
    content.push({
      type: "input_image",
      image_url: image,
      detail: "high",
    });
  });

  return content;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured." },
      { status: 503 }
    );
  }

  let body: BenchmarkProfileRequestBody;

  try {
    body = (await request.json()) as BenchmarkProfileRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const lookImages = body.profile?.lookReferenceImages?.filter(isDataUrl) ?? [];
  const fitImages = body.profile?.fitReferenceImages?.filter(isDataUrl) ?? [];

  if (lookImages.length === 0 && fitImages.length === 0) {
    return NextResponse.json(
      { error: "At least one look or fit reference image is required." },
      { status: 400 }
    );
  }

  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      max_output_tokens: 700,
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text: buildSystemPrompt(),
            },
          ],
        },
        {
          role: "user",
          content: buildUserContent({
            lookReferenceImages: lookImages,
            fitReferenceImages: fitImages,
          }),
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "fitcheck_benchmark_profiles",
          strict: true,
          schema: BENCHMARK_PROFILE_SCHEMA,
        },
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    return NextResponse.json(
      { error: "OpenAI benchmark profile request failed.", details: errorText },
      { status: 502 }
    );
  }

  const payload = await response.json();
  const outputText = extractOutputText(payload);

  if (!outputText) {
    return NextResponse.json(
      { error: "OpenAI benchmark profiling did not include structured output." },
      { status: 502 }
    );
  }

  let parsed: BenchmarkProfileOutput;

  try {
    parsed = JSON.parse(outputText) as BenchmarkProfileOutput;
  } catch {
    return NextResponse.json(
      { error: "Benchmark profile output could not be parsed." },
      { status: 502 }
    );
  }

  const profile = sanitizeBenchmarkProfile(parsed);

  try {
    await recordBenchmarkProfileSnapshot({
      fitBenchmarkProfile: profile.fitBenchmarkProfile,
      fitReferenceCount: fitImages.length,
      lookBenchmarkProfile: profile.lookBenchmarkProfile,
      lookReferenceCount: lookImages.length,
      model: OPENAI_MODEL,
    });
  } catch (error) {
    console.error("Failed to persist benchmark profile snapshot:", error);
  }

  return NextResponse.json({
    profile,
  });
}
