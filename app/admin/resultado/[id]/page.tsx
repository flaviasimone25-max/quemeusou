"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ResultReport } from "@/components/ResultReport";
import { interpret } from "@/lib/score";
import type { SavedResult } from "@/lib/savedResult";

export default function AdminResultPage() {
  const params = useParams<{ id: string }>();
  const [result, setResult] = useState<SavedResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = params.id;
    if (!id) return;
    fetch(`/api/admin/results/${id}`)
      .then(async (response) => {
        if (response.status === 401) {
          window.location.href = "/admin";
          return null;
        }
        if (!response.ok) throw new Error("não encontrado");
        const data = (await response.json()) as { result: SavedResult };
        return data.result;
      })
      .then((saved) => {
        if (saved) setResult(saved);
      })
      .catch(() => setError("Não foi possível abrir esta resposta."));
  }, [params.id]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <p className="text-[var(--muted)]">{error}</p>
        <a href="/admin" className="mt-4 inline-block text-sm text-[var(--gold)]">
          Voltar ao painel
        </a>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-5">
        <p className="text-[var(--muted)]">Abrindo a resposta…</p>
      </main>
    );
  }

  const reading = interpret(result.scores);

  return (
    <div>
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 pt-6 sm:px-6">
        <a href="/admin" className="text-sm text-[var(--gold)]">
          Voltar ao painel
        </a>
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--muted)]">
          {result.source === "completo" ? "Teste completo" : "Teste de entrada"}
        </p>
      </div>
      <ResultReport unlocked name={result.name} result={reading} />
    </div>
  );
}
