import { useEffect, useState, type CSSProperties } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";

export type ResaVisualTheme = {
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  font: string;
  radius: number;
  backgroundImage: string;
};

export const DEFAULT_RESA_THEME: ResaVisualTheme = {
  primary: "#245b40",
  accent: "#d8b765",
  background: "#fbfaf5",
  surface: "#ffffff",
  text: "#283b30",
  font: "DM Sans",
  radius: 14,
  backgroundImage: "",
};

const safeColor = (value: unknown, fallback: string) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
const safeFont = (value: unknown) =>
  typeof value === "string" && ["DM Sans", "Arial", "Georgia", "Inter", "Trebuchet MS"].includes(value)
    ? value
    : DEFAULT_RESA_THEME.font;
const safeImage = (value: unknown) => {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : "";
  } catch { return ""; }
};

export function normaliseResaTheme(value: unknown): ResaVisualTheme {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const radius = Number(raw.radius);
  return {
    primary: safeColor(raw.primary, DEFAULT_RESA_THEME.primary),
    accent: safeColor(raw.accent, DEFAULT_RESA_THEME.accent),
    background: safeColor(raw.background, DEFAULT_RESA_THEME.background),
    surface: safeColor(raw.surface, DEFAULT_RESA_THEME.surface),
    text: safeColor(raw.text, DEFAULT_RESA_THEME.text),
    font: safeFont(raw.font),
    radius: Number.isFinite(radius) ? Math.max(6, Math.min(28, radius)) : DEFAULT_RESA_THEME.radius,
    backgroundImage: safeImage(raw.backgroundImage),
  };
}

export function resaThemeStyle(theme: ResaVisualTheme): CSSProperties {
  return {
    "--resa-theme-primary": theme.primary,
    "--resa-theme-accent": theme.accent,
    "--resa-theme-background": theme.background,
    "--resa-theme-surface": theme.surface,
    "--resa-theme-text": theme.text,
    "--resa-theme-font": theme.font,
    "--resa-theme-radius": `${theme.radius}px`,
    ...(theme.backgroundImage ? { backgroundImage: `linear-gradient(rgba(255,255,255,.88), rgba(255,255,255,.88)), url("${theme.backgroundImage}")`, backgroundSize: "cover", backgroundPosition: "center" } : {}),
  } as CSSProperties;
}

export function useResaVisualTheme(surface: "website" | "portal") {
  const [theme, setTheme] = useState<ResaVisualTheme>(DEFAULT_RESA_THEME);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data, error } = await (getSupabaseClient() as any).rpc("get_resa_visual_theme", { p_surface: surface });
        if (error) throw error;
        if (active && data && typeof data === "object") setTheme(normaliseResaTheme(data));
      } catch {
        // Keep the existing RESA appearance if the optional theme endpoint is unavailable.
      }
    })();
    return () => { active = false; };
  }, [surface]);
  return theme;
}
