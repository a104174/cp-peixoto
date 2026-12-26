"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { QuoteStatus } from "@/domain/quotes/status";
import { SearchField } from "./search-field";

const SEARCH_DELAY_MS = 250;

/** Filters the list while typing. Still a plain GET form without JavaScript. */
export function QuoteSearch({
  initialQuery,
  status,
}: {
  initialQuery: string;
  status: QuoteStatus | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  function change(value: string) {
    setQuery(value);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (value.trim()) params.set("q", value.trim());
      if (status) params.set("estado", status);
      const search = params.toString();
      router.replace(`/backoffice/orcamentos${search ? `?${search}` : ""}`, { scroll: false });
    }, SEARCH_DELAY_MS);
  }

  return (
    <form
      className="bo-toolbar"
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur();
      }}
      role="search"
    >
      <SearchField
        id="quote-search"
        label="Pesquisar orçamentos"
        name="q"
        onChange={change}
        placeholder="Número, cliente ou local"
        value={query}
      />
      {status ? <input name="estado" type="hidden" value={status} /> : null}
    </form>
  );
}
