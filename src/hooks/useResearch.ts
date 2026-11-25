import { useEffect, useState } from "react";
import { loadResearch } from "../lib/repository";
import type { ResearchDataset } from "../types/research";
type Loaded = { data: ResearchDataset; geometry: string };
export function useResearch() {
  const [result, setResult] = useState<Loaded | null>(null),
    [error, setError] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    setResult(null);
    loadResearch(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setResult(result);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          const message =
            error instanceof Error
              ? error.message
              : "Kesalahan tidak diketahui";
          console.error("NUSAVARI:", message);
          setError(message);
        }
      });
    return () => controller.abort();
  }, [attempt]);
  return { result, error, retry: () => setAttempt((n) => n + 1) };
}
