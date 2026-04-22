import { NextResponse } from "next/server";
import {
  FITCHECK_OUTPUT_SCHEMA,
  toAnalysisResult,
  type FitcheckModelOutput,
} from "@/lib/fitcheck-analysis";
import { recordFitcheckAnalysis } from "@/lib/supabase/persistence";
import type {
  AnalysisResult,
  VibeProfile,
  WeatherSnapshot,
} from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODEL = "gpt-4.1-mini";
const OPENAI_NARRATION_MODEL = "gpt-5-nano";
const WEATHER_TIMEOUT_MS = 900;
const SYDNEY_COORDS = {
  latitude: -33.8688,
  longitude: 151.2093,
};

interface AnalyzeRequestBody {
  imageDataUrl?: string;
  profile?: VibeProfile;
}

function isDataUrl(value: string) {
  return /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(value);
}

async function fetchSydneyWeather(): Promise<WeatherSnapshot | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WEATHER_TIMEOUT_MS);

  try {
    const params = new URLSearchParams({
      latitude: SYDNEY_COORDS.latitude.toString(),
      longitude: SYDNEY_COORDS.longitude.toString(),
      current:
        "temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m",
      timezone: "Australia/Sydney",
      forecast_days: "1",
    });

    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
      {
        cache: "force-cache",
        next: { revalidate: 600 },
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const current = data.current;

    if (!current) {
      return null;
    }

    return {
      temperature: Math.round(current.temperature_2m ?? 0),
      humidity: Math.round(current.relative_humidity_2m ?? 0),
      windSpeed: Math.round(current.wind_speed_10m ?? 0),
      condition: String(current.weather_code ?? "Unknown"),
      location: "Sydney",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function buildSystemPrompt(weather: WeatherSnapshot | null) {
  const today = new Date().toLocaleString("en-AU", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Australia/Sydney",
  });

  const weatherLine = weather
    ? `Current environment: ${weather.location}, ${weather.temperature}C, weather code ${weather.condition}, ${weather.windSpeed} km/h wind, ${weather.humidity}% humidity.`
    : "Current environment: Sydney, Australia. Live weather unavailable, so infer conservatively from visible outfit suitability and season-neutral context.";

  return [
    "You are Fitcheck, a fashion scoring model that evaluates one live outfit image.",
    "You will also receive optional hidden benchmark briefs for LOOK and FIT.",
    "Never mention benchmark briefs, calibration notes, references, saved photos, uploaded images, or comparison sets. Speak like you just know the assignment.",
    "The tone should sound like a savage, hyper-judgmental Gen Z teenage girl dragging someone's look in the group chat. Be cutting, shady, dismissive, mean, and funny.",
    "Do not be nice just to be nice. If the fit is weak, say it plainly. If it misses the aesthetic, drag it.",
    "Score three categories from 0 to 99 using a strict scale. 90+ should be extremely rare. 80s are strong. 70s are only decent. 60s mean the subject is struggling. Below 60 means they are not pulling it off.",
    "LOOKS RATING: judge only the visible face, hair, skin, and grooming in the live image.",
    "Do not use posture, body language, confidence, pose, presence, camera quality, blur, focus, lighting quality, or image sharpness as factors in LOOKS RATING.",
    "If the face is partially unclear or blurry, score only from what is still visibly readable and do not punish the score just because the image quality is imperfect.",
    "Do not score the outfit in LOOKS RATING except where visible hair or facial grooming is directly affected.",
    "FIT RATING: judge only the clothing and styling in the live image. This category is the main event and must be the harshest. Compare the live outfit against the target aesthetic implied by the FIT benchmark brief. If the outfit misses the lane, lacks intention, has bad proportions, weak shoes, random layering, or confused styling, score it low.",
    "ENVIRONMENT RATING: judge whether the outfit makes sense for being outside after the user leaves the house, based on the local outdoor weather and general real-world practicality.",
    "Do not judge ENVIRONMENT RATING based on the user's current indoor room, house, bedroom, mirror setup, hallway, or visible interior background.",
    "Assume the user is checking the outfit before going out. Score for outdoor appropriateness, comfort, and practicality once they are outside.",
    "Use the local weather as the main environmental context. If the outfit would work well once the user steps outside, reward it even if the current image is indoors.",
    "Keep ENVIRONMENT RATING practical and secondary to LOOKS and FIT. Do not let this category dominate the overall attitude.",
    "Use the LOOK benchmark brief only to understand the level of beauty, polish, and presentation the user wants to be judged against.",
    "Use the FIT benchmark brief only to understand the aesthetic lane, silhouette, styling taste, and clothing standard the user wants to be judged against.",
    "If the live outfit is clearly off-aesthetic compared with the FIT benchmark brief, FIT RATING should usually stay below 65 unless there is an exceptionally strong reason not to.",
    "If the fit looks lazy, generic, mismatched, under-styled, or aesthetically confused, do not reward it with a flattering score.",
    "Ground every commentary in visible evidence from the live image and environment context.",
    "Each commentary should be 1-2 sentences, punchy, specific, and in character.",
    "Do not mention ethnicity or other sensitive identity attributes, and do not invent facts not visible in the image.",
    "Avoid safety disclaimers, markdown, bullet points, emojis, and therapist language.",
    `Local timestamp: ${today}.`,
    weatherLine,
    "Remember: the environment score is about going outside in this weather, not about matching the room the user is currently standing in.",
  ].join(" ");
}

function buildUserContent(
  imageDataUrl: string,
  profile: VibeProfile | undefined
) {
  const content: Array<Record<string, unknown>> = [
    {
      type: "input_text",
      text: [
        profile?.lookBenchmarkProfile
          ? `LOOK benchmark brief: ${profile.lookBenchmarkProfile}`
          : "No LOOK benchmark brief provided. Judge the physical human looks from the live frame alone.",
        profile?.fitBenchmarkProfile
          ? `FIT benchmark brief: ${profile.fitBenchmarkProfile}`
          : "No FIT benchmark brief provided. Judge the fit from the live frame alone.",
        "The final image is the live frame to judge.",
        "Return JSON that matches the provided schema exactly.",
      ].join(" "),
    },
  ];

  content.push({
    type: "input_text",
    text: "LIVE FITCHECK FRAME. Judge this image now.",
  });
  content.push({
    type: "input_image",
    image_url: imageDataUrl,
    detail: "low",
  });

  return content;
}

function extractOutputText(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const response = payload as {
    output_text?: unknown;
    output?: Array<{
      content?: Array<{ type?: string; text?: string; refusal?: string }>;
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

function normalizeNarrationText(text: string) {
  return text
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^"+|"+$/g, "");
}

function toSingleSentence(text: string) {
  const normalized = normalizeNarrationText(text);
  const match = normalized.match(/^.+?[.!?](?=\s|$)/);
  const first = (match?.[0] ?? normalized).replace(/[.!?]+$/, "").trim();

  return first ? `${first}.` : "";
}

function buildNarrationPrompt(result: AnalysisResult) {
  return [
    "You write one tiny spoken reaction for a fashion fitcheck result.",
    "Write like a blunt friend reacting out loud after one look.",
    "It must sound natural, casual, and real. Not scripted, not theatrical, not overly clever.",
    "No pet names, no catchphrases, no recurring opener, and no lines like okay doll, babe, bestie, girl, or diva.",
    "Do not list categories. Do not mention the numeric score or the rank.",
    "Give just the main vibe: what is working and what is not.",
    "Write exactly 1 short sentence.",
    "Hard cap: 6 to 16 words total.",
    "Use plain spoken language. No setup, no explanation, no monologue energy.",
    "No bullets, no markdown, no emojis, no quotation marks, no labels.",
    "Return plain text only.",
    `Result JSON: ${JSON.stringify(result)}`,
  ].join(" ");
}

async function requestNarrationSummary(
  apiKey: string,
  result: AnalysisResult
): Promise<string | null> {
  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_NARRATION_MODEL,
      max_output_tokens: 50,
      reasoning: {
        effort: "minimal",
      },
      text: {
        verbosity: "low",
      },
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: buildNarrationPrompt(result),
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();
  const outputText = extractOutputText(payload);

  if (!outputText) {
    return null;
  }

  const singleSentence = toSingleSentence(outputText);
  return singleSentence || null;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured." },
      { status: 503 }
    );
  }

  let body: AnalyzeRequestBody;

  try {
    body = (await request.json()) as AnalyzeRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.imageDataUrl || !isDataUrl(body.imageDataUrl)) {
    return NextResponse.json(
      { error: "A valid imageDataUrl is required." },
      { status: 400 }
    );
  }

  const weather = await fetchSydneyWeather();
  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      max_output_tokens: 260,
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text: buildSystemPrompt(weather),
            },
          ],
        },
        {
          role: "user",
          content: buildUserContent(body.imageDataUrl, body.profile),
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "fitcheck_analysis",
          strict: true,
          schema: FITCHECK_OUTPUT_SCHEMA,
        },
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    return NextResponse.json(
      { error: "OpenAI analysis request failed.", details: errorText },
      { status: 502 }
    );
  }

  const payload = await response.json();
  const outputText = extractOutputText(payload);

  if (!outputText) {
    return NextResponse.json(
      { error: "OpenAI response did not include structured output." },
      { status: 502 }
    );
  }

  let parsed: FitcheckModelOutput;

  try {
    parsed = JSON.parse(outputText) as FitcheckModelOutput;
  } catch {
    return NextResponse.json(
      { error: "Structured output could not be parsed." },
      { status: 502 }
    );
  }

  const result = toAnalysisResult(parsed);
  const spokenSummary = await requestNarrationSummary(apiKey, result).catch(
    () => null
  );

  const responseResult = {
    ...result,
    spokenSummary: spokenSummary ?? undefined,
  };

  try {
    await recordFitcheckAnalysis({
      model: OPENAI_MODEL,
      profile: body.profile,
      result: responseResult,
      weather,
    });
  } catch (error) {
    console.error("Failed to persist fitcheck analysis:", error);
  }

  return NextResponse.json({
    result: responseResult,
  });
}
