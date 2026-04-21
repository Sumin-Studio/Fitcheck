"use client";

import { useEffect, useState } from "react";
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  SunMedium,
  Wind,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { WeatherSnapshot } from "@/lib/types";

interface TimestampState {
  date: string;
  weekday: string;
  time: string;
}

interface WeatherVisual {
  label: string;
  icon: LucideIcon;
}

const SYDNEY_COORDS = {
  latitude: -33.8688,
  longitude: 151.2093,
};

const WEATHER_REFRESH_MS = 10 * 60 * 1000;

function getWeatherVisual(code: number): WeatherVisual {
  if (code === 0) return { label: "Clear", icon: SunMedium };
  if (code === 1 || code === 2) return { label: "Partly Cloudy", icon: CloudSun };
  if (code === 3) return { label: "Overcast", icon: Cloud };
  if (code === 45 || code === 48) return { label: "Fog", icon: CloudFog };
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    return { label: "Drizzle", icon: CloudRain };
  }
  if (code === 61 || code === 63 || code === 65 || code === 66 || code === 67) {
    return { label: "Rain", icon: CloudRain };
  }
  if (code === 71 || code === 73 || code === 75 || code === 77 || code === 85 || code === 86) {
    return { label: "Snow", icon: CloudSnow };
  }
  if (code === 80 || code === 81 || code === 82) return { label: "Showers", icon: CloudRain };
  if (code === 95 || code === 96 || code === 99) {
    return { label: "Storm", icon: CloudLightning };
  }

  return { label: "Windy", icon: Wind };
}

export function HudOverlay() {
  const [timestamp, setTimestamp] = useState<TimestampState>({
    date: "",
    weekday: "",
    time: "",
  });
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);

  useEffect(() => {
    function tick() {
      const now = new Date();
      setTimestamp({
        date: now.toLocaleDateString("en-AU", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        weekday: now.toLocaleDateString("en-AU", {
          weekday: "long",
        }),
        time: now.toLocaleTimeString("en-AU", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      });
    }

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadWeather() {
      try {
        const params = new URLSearchParams({
          latitude: SYDNEY_COORDS.latitude.toString(),
          longitude: SYDNEY_COORDS.longitude.toString(),
          current: "temperature_2m,weather_code,apparent_temperature,wind_speed_10m,relative_humidity_2m",
          timezone: "Australia/Sydney",
          forecast_days: "1",
        });

        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?${params.toString()}`
        );
        if (!response.ok) throw new Error("Weather request failed");

        const data = await response.json();
        if (cancelled || !data.current) return;

        const visual = getWeatherVisual(data.current.weather_code ?? -1);

        setWeather({
          temperature: Math.round(data.current.temperature_2m ?? 0),
          condition: visual.label,
          humidity: Math.round(data.current.relative_humidity_2m ?? 0),
          windSpeed: Math.round(data.current.wind_speed_10m ?? 0),
          location: "Sydney",
        });
      } catch (error) {
        if (!cancelled) {
          console.warn("Weather fetch failed:", error);
        }
      }
    }

    loadWeather();
    const interval = setInterval(loadWeather, WEATHER_REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      <div className="absolute top-0 left-0 right-0 flex items-start justify-between bg-gradient-to-b from-black/45 to-transparent px-6 pt-4">
        <div className="flex flex-col gap-1.5 border-l border-foreground/25 pl-3">
          <span className="font-[var(--font-pixel)] text-[14px] text-foreground/92">
            {timestamp.time}
          </span>
          <div className="flex items-center gap-2 font-mono text-[13px] uppercase tracking-[0.16em] text-foreground/62">
            <span>{timestamp.weekday}</span>
            <span className="text-foreground/35">/</span>
            <span>{timestamp.date}</span>
          </div>
        </div>

        <div className="flex min-w-[20rem] items-center justify-end">
          {weather ? (
            <WeatherHud weather={weather} />
          ) : (
            <div className="border border-foreground/16 bg-black/28 px-4 py-3 font-mono text-[12px] uppercase tracking-[0.16em] text-foreground/42">
              Syncing weather
            </div>
          )}
        </div>
      </div>

      <div className="absolute bottom-2 left-3">
        <span className="font-[var(--font-pixel)] text-[7px] text-foreground/34 tracking-wider">
          SYS:FITCHECK v1.0
        </span>
      </div>
    </div>
  );
}

function getWeatherVisualLabel(condition: string): WeatherVisual {
  const normalized = condition.toLowerCase();

  if (normalized.includes("clear")) return { label: condition, icon: SunMedium };
  if (normalized.includes("partly")) return { label: condition, icon: CloudSun };
  if (normalized.includes("cloud")) return { label: condition, icon: Cloud };
  if (normalized.includes("fog")) return { label: condition, icon: CloudFog };
  if (normalized.includes("snow")) return { label: condition, icon: CloudSnow };
  if (normalized.includes("storm")) return { label: condition, icon: CloudLightning };
  if (normalized.includes("rain") || normalized.includes("drizzle") || normalized.includes("shower")) {
    return { label: condition, icon: CloudRain };
  }

  return { label: condition, icon: Wind };
}

function WeatherHud({ weather }: { weather: WeatherSnapshot }) {
  const { icon: Icon, label } = getWeatherVisualLabel(weather.condition);

  return (
    <div className="flex items-center gap-4 border border-foreground/16 bg-black/32 px-4 py-3 shadow-[0_0_24px_rgba(0,0,0,0.2)]">
      <div className="flex h-10 w-10 items-center justify-center border border-foreground/14 bg-white/4 text-foreground/78">
        <Icon size={18} strokeWidth={1.8} />
      </div>
      <div className="text-right">
        <div className="flex items-baseline justify-end gap-2">
          <span className="font-[var(--font-pixel)] text-[14px] text-foreground/92">
            {weather.temperature}
            &deg;C
          </span>
          <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-foreground/58">
            {weather.location}
          </span>
        </div>
        <div className="mt-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-foreground/52">
          {label} / {weather.windSpeed} kmh / {weather.humidity}% rh
        </div>
      </div>
    </div>
  );
}
