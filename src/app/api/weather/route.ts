import { NextResponse } from "next/server";
import { describeWeatherCode } from "@/lib/engine/weather";
import type { WeatherSnapshot } from "@/lib/types";

export const runtime = "nodejs";

const num = (v: string | null) => (v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);

/** Current conditions from Open-Meteo (no API key required). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  let lat = num(url.searchParams.get("lat"));
  let lon = num(url.searchParams.get("lon"));
  const city = url.searchParams.get("city")?.slice(0, 80);
  let location = city ?? "Your location";

  try {
    if ((lat == null || lon == null) && city) {
      const geo = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
        { next: { revalidate: 86400 } },
      ).then((r) => r.json());
      const hit = geo?.results?.[0];
      if (!hit) return NextResponse.json({ error: "City not found" }, { status: 404 });
      lat = hit.latitude;
      lon = hit.longitude;
      location = [hit.name, hit.country_code].filter(Boolean).join(", ");
    }
    if (lat == null || lon == null || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return NextResponse.json({ error: "Provide lat/lon or city" }, { status: 400 });
    }

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: "temperature_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m,is_day,uv_index",
      daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max",
      timezone: "auto",
      forecast_days: "1",
    });
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { next: { revalidate: 900 } });
    if (!res.ok) throw new Error(`open-meteo ${res.status}`);
    const d = await res.json();
    const c = d.current ?? {};
    const daily = d.daily ?? {};

    if (location === "Your location" && d.timezone) {
      location = String(d.timezone).split("/").pop()?.replace(/_/g, " ") ?? location;
    }

    const snapshot: WeatherSnapshot = {
      tempC: c.temperature_2m ?? 18,
      feelsLikeC: c.apparent_temperature ?? c.temperature_2m ?? 18,
      highC: daily.temperature_2m_max?.[0] ?? c.temperature_2m ?? 20,
      lowC: daily.temperature_2m_min?.[0] ?? c.temperature_2m ?? 12,
      code: c.weather_code ?? 2,
      condition: describeWeatherCode(c.weather_code ?? 2),
      precipitationMm: c.precipitation ?? 0,
      precipitationChance: daily.precipitation_probability_max?.[0] ?? 0,
      windKph: c.wind_speed_10m ?? 0,
      uvIndex: c.uv_index ?? daily.uv_index_max?.[0] ?? 0,
      isDay: c.is_day === 1,
      location,
    };
    return NextResponse.json(snapshot, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" } });
  } catch (err) {
    console.error("[weather]", err);
    return NextResponse.json({ error: "Weather service unavailable" }, { status: 502 });
  }
}
