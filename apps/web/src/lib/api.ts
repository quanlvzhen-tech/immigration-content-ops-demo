import type { Analytics, ContentDraft, PipelineResult, RegulationSource } from "./types";
import { buildDemoFallback, fallbackAnalytics, sampleSources } from "./workflow";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`API ${path} failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function fetchSources(): Promise<RegulationSource[]> {
  try {
    return await apiFetch<RegulationSource[]>("/api/sources");
  } catch {
    return sampleSources;
  }
}

export async function runPipeline(topic: string): Promise<PipelineResult> {
  try {
    return await apiFetch<PipelineResult>("/api/pipeline/run", {
      method: "POST",
      body: JSON.stringify({ topic }),
    });
  } catch {
    return buildDemoFallback(topic);
  }
}

export async function generateContent(topic: string, channel: ContentDraft["channel"]): Promise<ContentDraft> {
  const fallback = buildDemoFallback(topic).drafts.find((draft) => draft.channel === channel);
  try {
    return await apiFetch<ContentDraft>("/api/content/generate", {
      method: "POST",
      body: JSON.stringify({ topic, channel }),
    });
  } catch {
    if (!fallback) throw new Error(`No fallback draft for ${channel}`);
    return fallback;
  }
}

export async function fetchAnalytics(): Promise<Analytics> {
  try {
    return await apiFetch<Analytics>("/api/analytics");
  } catch {
    return fallbackAnalytics;
  }
}
