"use client";

import { BackofficeIcon } from "./backoffice-icon";

export function SearchField({
  id,
  label,
  name,
  onChange,
  placeholder,
  value,
}: {
  id: string;
  label: string;
  name?: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <div className="bo-search-control">
      <label className="bo-sr-only" htmlFor={id}>{label}</label>
      <BackofficeIcon className="bo-search-icon" name="search" size={18} />
      <input
        autoComplete="off"
        className="bo-input bo-search-input"
        enterKeyHint="search"
        id={id}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type="search"
        value={value}
      />
      {value ? (
        <button
          aria-label="Limpar pesquisa"
          className="bo-search-clear"
          onClick={() => onChange("")}
          type="button"
        >
          <BackofficeIcon name="close" size={16} />
        </button>
      ) : null}
    </div>
  );
}
