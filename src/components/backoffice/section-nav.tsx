"use client";

import { useEffect, useRef, useState } from "react";

const sections = [
  { id: "quote-project", label: "Dados da obra" },
  { id: "quote-materials", label: "Materiais" },
  { id: "quote-labor", label: "Mão de obra" },
  { id: "quote-subcontracts", label: "Subempreitadas" },
  { id: "quote-equipment", label: "Equipamento" },
  { id: "quote-surcharges", label: "Acréscimos" },
  { id: "quote-price", label: "Preço" },
  { id: "quote-summary", label: "Resumo" },
];

/** A section is current once its top has passed this line, just below the sticky bars. */
const CURRENT_LINE_PX = 140;

/** Jump links that also show which part of the quote is on screen. */
export function SectionNav() {
  const [activeId, setActiveId] = useState(sections[0].id);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function update() {
      // On wide screens the summary sits beside the form and has no link.
      const shown = Array.from(navRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])
        .filter((link) => link.offsetParent !== null)
        .map((link) => link.hash.slice(1));
      const atEnd =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const current = atEnd
        ? shown.at(-1)
        : shown.findLast((id) => {
            const top = document.getElementById(id)?.getBoundingClientRect().top;
            return top !== undefined && top <= CURRENT_LINE_PX;
          });
      setActiveId(current ?? sections[0].id);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>("[aria-current]");
    if (!nav || !link) return;
    nav.scrollTo({ left: link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2 });
  }, [activeId]);

  return (
    <nav aria-label="Secções do orçamento" className="bo-section-nav" ref={navRef}>
      {sections.map(({ id, label }) => (
        <a
          aria-current={activeId === id ? "location" : undefined}
          className={`is-${id}`}
          href={`#${id}`}
          key={id}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
