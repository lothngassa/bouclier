"use client";

import type { AnalysisReport, Finding, PipelineEvent, StageId } from "@bouclier/core";
import { useCallback, useRef, useState } from "react";

export type StageStatus = "pending" | "running" | "done" | "skipped";

export interface AnalysisState {
  readonly phase: "idle" | "running" | "done" | "error";
  readonly stages: Readonly<Record<StageId, { status: StageStatus; note?: string }>>;
  readonly findings: readonly Finding[];
  readonly report: AnalysisReport | null;
  readonly error: string | null;
}

export const STAGE_ORDER: readonly StageId[] = ["parse", "iban", "sender", "domain", "message", "verdict"];

const pendingStages = () =>
  Object.fromEntries(STAGE_ORDER.map((s) => [s, { status: "pending" as const }])) as AnalysisState["stages"];

/** Refus expliqué par le serveur : son message, déjà rédigé pour l'utilisateur, est montré tel quel. */
class ServerRefusal extends Error {}

/** Hors ligne ou flux coupé : le navigateur ne donne qu'un message technique en anglais. */
const CONNECTION_LOST = "Connexion impossible. Réessayez.";

const INITIAL: AnalysisState = {
  phase: "idle",
  stages: pendingStages(),
  findings: [],
  report: null,
  error: null,
};

/**
 * Lance une analyse et suit sa progression réelle : le serveur diffuse les événements du
 * pipeline en NDJSON, une ligne par événement.
 */
export function useAnalysis() {
  const [state, setState] = useState<AnalysisState>(INITIAL);
  const abortRef = useRef<AbortController | null>(null);

  const apply = useCallback((event: PipelineEvent | { type: "error"; message: string }) => {
    setState((s) => {
      switch (event.type) {
        case "stage":
          return {
            ...s,
            stages: {
              ...s.stages,
              [event.stage]: { status: event.status, ...(event.note ? { note: event.note } : {}) },
            },
          };
        case "finding":
          return { ...s, findings: [...s.findings, event.finding] };
        case "report":
          return { ...s, phase: "done", report: event.report };
        case "error":
          return { ...s, phase: "error", error: event.message };
      }
    });
  }, []);

  const run = useCallback(
    async (payload: unknown) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setState({ ...INITIAL, phase: "running", stages: pendingStages() });

      try {
        const res = await fetch("/api/v1/analyses", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const problem = (await res.json().catch(() => null)) as { detail?: string; title?: string } | null;
          throw new ServerRefusal(problem?.detail ?? problem?.title ?? "Le serveur a refusé la demande.");
        }
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) if (line.trim()) apply(JSON.parse(line));
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setState((s) => ({
          ...s,
          phase: "error",
          error: error instanceof ServerRefusal ? error.message : CONNECTION_LOST,
        }));
      }
    },
    [apply],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState(INITIAL);
  }, []);

  return { state, run, reset };
}
