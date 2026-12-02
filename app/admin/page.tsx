"use client";

import { useEffect, useMemo, useState } from "react";
import { brazilianPhone } from "@/lib/phone";
import { PROFILES } from "@/lib/profiles";
import { rankedByPercent } from "@/lib/score";
import type { Scores } from "@/lib/types";

type Row = {
  id: string;
  createdAt: string;
  name: string;
  whatsapp: string;
  profession: string;
  primary: string;
  title: string;
  animal: string;
  percents: Scores;
  paid: boolean;
  email: string;
  source: "entrada" | "completo";
};

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function dateHaystack(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear());
  return fold(
    [
      `${day}/${month}/${year}`,
      `${day}/${month}`,
      `${month}/${year}`,
      year,
      date.toLocaleString("pt-BR"),
      date.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }),
      iso.slice(0, 10),
    ].join(" "),
  );
}

function matchesQuery(row: Row, query: string) {
  const needle = fold(query).replace(/[-.]/g, "/");
  if (!needle) return true;
  if (fold(row.name).includes(needle)) return true;
  return dateHaystack(row.createdAt).includes(needle);
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => rows.filter((row) => matchesQuery(row, query)), [rows, query]);

  async function load() {
    const response = await fetch("/api/admin/results");
    if (response.status === 401) {
      setAuthed(false);
      setLoading(false);
      return;
    }
    const data = (await response.json()) as { results?: Row[] };
    setRows(data.results ?? []);
    setAuthed(true);
    setLoading(false);
  }

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      setError("Senha incorreta.");
      return;
    }
    setPassword("");
    setLoading(true);
    await load();
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthed(false);
    setRows([]);
    setQuery("");
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-5">
        <p className="text-[var(--muted)]">Carregando…</p>
      </main>
    );
  }

  if (!authed) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
        <p className="text-xs uppercase tracking-[0.28em] text-[var(--gold)]">Painel</p>
        <h1 className="font-display mt-3 text-4xl">Acessar os testes</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          Só você entra aqui. É a lista de quem fez o mapa, com PDF e WhatsApp.
        </p>
        <form onSubmit={login} className="mt-8 space-y-4">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Senha"
            className="w-full rounded-2xl border border-[var(--line)] bg-black/30 px-4 py-3 text-lg outline-none ring-[var(--gold)] focus:ring-2"
          />
          {error ? <p className="text-sm text-red-300">{error}</p> : null}
          <button
            type="submit"
            className="w-full rounded-full bg-[var(--gold)] px-6 py-3 text-sm font-semibold text-[#1a1408]"
          >
            Entrar
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-[var(--gold)]">Painel</p>
          <h1 className="font-display mt-2 text-4xl">Testes</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {query.trim()
              ? `${filtered.length} de ${rows.length} resultado${rows.length === 1 ? "" : "s"}`
              : `${rows.length} resultado${rows.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <button onClick={logout} className="text-sm text-[var(--muted)] hover:text-white">
          Sair
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="mt-10 text-[var(--muted)]">Ainda não há testes gravados. Quando alguém terminar o mapa, aparece aqui.</p>
      ) : (
        <>
          <section className="mt-8 rounded-3xl border border-[var(--line)] bg-[var(--paper)] p-5">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--gold)]">Pesquisa</p>
            <label className="mt-3 block">
              <span className="sr-only">Buscar por nome ou data</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Digite o nome ou a data, por exemplo Maria ou 29/09/2026"
                className="w-full rounded-2xl border border-[var(--line)] bg-black/30 px-4 py-3 text-base outline-none ring-[var(--gold)] placeholder:text-white/35 focus:ring-2"
              />
            </label>
            {query.trim() ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-3 text-sm text-[var(--muted)] hover:text-white"
              >
                Limpar pesquisa
              </button>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">
                Encontre um teste pelo nome da pessoa ou pela data em que o mapa foi feito.
              </p>
            )}
          </section>

          {filtered.length === 0 ? (
            <p className="mt-8 text-[var(--muted)]">Nenhum teste encontrado para “{query.trim()}”.</p>
          ) : (
        <div className="mt-6 space-y-3">
          {filtered.map((row) => (
            <article key={row.id} className="rounded-3xl border border-[var(--line)] bg-[var(--paper)] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-2xl">{row.name}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {row.title} · {row.animal} · {row.profession || "sem profissão"}
                  </p>
                  <p className="mt-1 text-xs text-white/40">
                    {new Date(row.createdAt).toLocaleString("pt-BR")}
                    {row.source === "completo" ? " · teste completo" : " · teste de entrada"}
                    {row.paid ? " · PDF enviado" : row.source === "completo" ? "" : " · ainda não pagou"}
                    {row.email ? ` · ${row.email}` : ""}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    {rankedByPercent(row.percents)
                      .map((key) => `${PROFILES[key].animal} ${row.percents[key]}%`)
                      .join(" · ")}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs ${
                    row.paid ? "bg-[var(--gold)]/20 text-[var(--gold)]" : "bg-white/10 text-[var(--muted)]"
                  }`}
                >
                  {row.paid ? "Pago" : "Lead"}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={`/admin/resultado/${row.id}`}
                  className="rounded-full border border-[var(--gold)] px-4 py-2 text-xs font-semibold text-[var(--gold)]"
                >
                  Ver resposta
                </a>
                <a
                  href={`/api/admin/results/${row.id}/pdf`}
                  className="rounded-full bg-[var(--gold)] px-4 py-2 text-xs font-semibold text-[#1a1408]"
                >
                  Baixar PDF
                </a>
                {row.whatsapp ? (
                  <a
                    href={`https://wa.me/${brazilianPhone(row.whatsapp)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-[#07331a]"
                  >
                    WhatsApp
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </div>
          )}
        </>
      )}
    </main>
  );
}