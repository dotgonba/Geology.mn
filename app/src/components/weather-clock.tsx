"use client";

import { useEffect, useState } from "react";

type Locale = "en" | "mn";

type Weather = {
  tempC: number;
  code: number;
};

const WEATHER_LABEL_EN: Record<number, string> = {
  0: "Clear",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Fog",
  51: "Drizzle",
  53: "Drizzle",
  55: "Drizzle",
  61: "Rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Showers",
  81: "Showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

const WEATHER_LABEL_MN: Record<number, string> = {
  0: "Цэлмэг",
  1: "Багавтар үүлтэй",
  2: "Үүлшинэ",
  3: "Үүлэрхэг",
  45: "Манантай",
  48: "Манантай",
  51: "Шиврээ бороо",
  53: "Шиврээ бороо",
  55: "Шиврээ бороо",
  61: "Бороо",
  63: "Бороо",
  65: "Хүчтэй бороо",
  71: "Цас",
  73: "Цас",
  75: "Хүчтэй цас",
  77: "Цасны мөхлөг",
  80: "Бороо орно",
  81: "Бороо орно",
  82: "Хүчтэй бороо",
  85: "Цас орно",
  86: "Цас орно",
  95: "Аадар бороо",
  96: "Аадар бороо",
  99: "Аадар бороо",
};

function describeWeather(code: number, locale: Locale): string {
  const map = locale === "mn" ? WEATHER_LABEL_MN : WEATHER_LABEL_EN;
  return map[code] ?? (locale === "mn" ? "—" : "—");
}

function formatDate(d: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Ulaanbaatar",
  }).format(d);
}

function formatTime(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Ulaanbaatar",
  }).format(d);
}

/**
 * Top-of-masthead utility readout: date · UB time · UB weather.
 * Time refreshes every 30s, weather every 15 min.
 */
export function WeatherClock({
  locale,
  className = "",
}: {
  locale: Locale;
  className?: string;
}) {
  const [now, setNow] = useState<Date | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);

  useEffect(() => {
    // Subscribe to wall-clock time. Intentional setState-in-effect: this is
    // the canonical "external store" case (the system clock).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchWeather = async () => {
      try {
        const res = await fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=47.92&longitude=106.92&current=temperature_2m,weather_code&timezone=Asia%2FUlaanbaatar",
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          current?: { temperature_2m?: number; weather_code?: number };
        };
        if (cancelled) return;
        const t = data.current?.temperature_2m;
        const c = data.current?.weather_code;
        if (typeof t === "number" && typeof c === "number") {
          setWeather({ tempC: Math.round(t), code: c });
        }
      } catch {
        // network glitch — leave the previous reading or the placeholder
      }
    };
    fetchWeather();
    const id = setInterval(fetchWeather, 15 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  // Reserve layout space until the first client tick to avoid jank.
  const dateStr = now ? formatDate(now, locale) : " ";
  const timeStr = now ? formatTime(now) : " ";
  const ubLabel = locale === "mn" ? "УБ" : "UB";
  const weatherStr = weather
    ? `${ubLabel} ${weather.tempC}° · ${describeWeather(weather.code, locale)}`
    : " ";

  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.12em] text-ink-muted ${className}`}
    >
      <span suppressHydrationWarning>{dateStr}</span>
      <span aria-hidden="true" className="opacity-40">·</span>
      <span suppressHydrationWarning className="tabular-nums">{timeStr}</span>
      <span aria-hidden="true" className="opacity-40">·</span>
      <span suppressHydrationWarning>{weatherStr}</span>
    </div>
  );
}
