"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { formatMoney, formatNumber, type FormNumericValue } from "@/domain/quotes/format";
import {
  createMaterialAction,
  toggleMaterialActiveAction,
  updateMaterialAction,
} from "@/lib/backoffice/actions";
import type { MaterialSummary } from "@/lib/backoffice/data";
import type { FieldErrors } from "@/lib/backoffice/validation";
import { ConfirmDialog } from "./confirm-dialog";
import { FormFieldError } from "./form-field-error";
import { BackofficeIcon } from "./backoffice-icon";
import { FormPanel } from "./form-panel";
import { SearchField } from "./search-field";
import { PageTitle } from "./page-title";
import { Toast, type Feedback } from "./toast";

type MaterialForm = {
  name: string;
  consumptionPerM2: string;
  pricePerKg: string;
  pricePerContainer: string;
};

const emptyForm: MaterialForm = {
  name: "",
  consumptionPerM2: "",
  pricePerKg: "",
  pricePerContainer: "",
};

function formFromMaterial(material: MaterialSummary): MaterialForm {
  const formText = (value: FormNumericValue): string =>
    value === null || value === undefined || value === "" ? "" : String(value);

  return {
    name: formText(material.name),
    consumptionPerM2: formText(material.consumption_per_m2),
    pricePerKg: formText(material.price_per_kg),
    pricePerContainer: formText(material.price_per_container),
  };
}

function materialFromForm(formData: FormData, id: string): MaterialSummary {
  const text = (key: string) => String(formData.get(key) ?? "").trim() || null;
  return {
    id,
    name: String(formData.get("name") ?? "").trim(),
    consumption_per_m2: text("consumptionPerM2"),
    price_per_kg: text("pricePerKg"),
    price_per_container: text("pricePerContainer"),
    is_active: true,
  };
}

function hasMaterialValue(value: FormNumericValue): boolean {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function optionalMoney(value: FormNumericValue): string {
  return hasMaterialValue(value) ? formatMoney(value) : "—";
}

export function MaterialManager({
  initialMaterials,
  startCreating = false,
}: {
  initialMaterials: MaterialSummary[];
  startCreating?: boolean;
}) {
  const router = useRouter();
  const [materials, setMaterials] = useState(initialMaterials);
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MaterialForm>(emptyForm);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [panelOpen, setPanelOpen] = useState(startCreating);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [materialToDisable, setMaterialToDisable] = useState<MaterialSummary | null>(null);
  const [isPending, startTransition] = useTransition();

  // The menu can ask for a new record while this page is already open.
  const [createRequested, setCreateRequested] = useState(startCreating);
  if (createRequested !== startCreating) {
    setCreateRequested(startCreating);
    if (startCreating) startCreate();
  }

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("pt-PT");
    return materials.filter((material) => {
      const matchesQuery =
        !normalized ||
        [material.name]
          .filter(Boolean)
          .some((value) => value?.toLocaleLowerCase("pt-PT").includes(normalized));
      return matchesQuery && (showInactive || material.is_active);
    });
  }, [materials, query, showInactive]);

  function updateField(field: keyof MaterialForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function hidePanel() {
    setPanelOpen(false);
    // Forget the request, so that the menu can ask for it again.
    if (startCreating) router.replace("/backoffice/materiais", { scroll: false });
  }

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFeedback(null);
    setFieldErrors({});
    setPanelOpen(true);
  }

  function startEdit(material: MaterialSummary) {
    setEditingId(material.id);
    setForm(formFromMaterial(material));
    setFeedback(null);
    setFieldErrors({});
    setPanelOpen(true);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors({});
    const formData = new FormData(event.currentTarget);
    if (editingId) formData.set("id", editingId);

    startTransition(async () => {
      const result = editingId
        ? await updateMaterialAction(formData)
        : await createMaterialAction(formData);

      if (!result.success) {
        if (result.code === "AUTH_REQUIRED") {
          router.push("/backoffice/login?reason=session-expired");
          return;
        }
        setFieldErrors(result.fieldErrors ?? {});
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({ type: "success", message: result.message ?? (editingId ? "Material atualizado." : "Material criado com sucesso.") });
      if (result.id) {
        const nextMaterial = materialFromForm(formData, result.id);
        setMaterials((current) => {
          if (editingId) {
            return current.map((material) =>
              material.id === editingId
                ? { ...nextMaterial, is_active: material.is_active }
                : material,
            );
          }
          return [...current, nextMaterial].sort((left, right) =>
            left.name.localeCompare(
              right.name,
              "pt-PT",
            ),
          );
        });
      }
      hidePanel();
      router.refresh();
    });
  }

  function toggle(material: MaterialSummary) {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleMaterialActiveAction(material.id);
      if (!result.success) {
        if (result.code === "AUTH_REQUIRED") {
          router.push("/backoffice/login?reason=session-expired");
          return;
        }
        setFeedback({ type: "error", message: result.message });
        return;
      }
      setFeedback({ type: "success", message: material.is_active ? "Material desativado." : "Material reativado." });
      setMaterials((current) =>
        current.map((item) =>
          item.id === material.id ? { ...item, is_active: !item.is_active } : item,
        ),
      );
      router.refresh();
      setMaterialToDisable(null);
    });
  }

  const editingMaterial = materials.find((material) => material.id === editingId) ?? null;

  function handleRowClick(event: React.MouseEvent<HTMLTableRowElement>, material: MaterialSummary) {
    if ((event.target as HTMLElement).closest("button")) return;
    startEdit(material);
  }

  return (
    <div className="bo-page">
      <div className="bo-page-heading">
        <PageTitle
          detail={query.trim() ? `${filtered.length} ${filtered.length === 1 ? "encontrado" : "encontrados"}` : `${filtered.length} ${filtered.length === 1 ? "registado" : "registados"}`}
          title="Materiais"
        />
        <button className="bo-button bo-button-primary" onClick={startCreate} type="button">
          <BackofficeIcon name="plus" size={20} /> <span>Novo<span className="bo-phone-hidden"> material</span></span>
        </button>
      </div>

      <div className="bo-sheet">
        <div className="bo-toolbar">
          <SearchField
            id="material-search"
            label="Pesquisar materiais"
            onChange={setQuery}
            placeholder="Nome do material"
            value={query}
          />
          <label className="bo-check-label">
            <input checked={showInactive} onChange={(event) => setShowInactive(event.target.checked)} type="checkbox" />
            Mostrar inativos
          </label>
        </div>

        <section aria-label="Lista de materiais">
          {filtered.length === 0 ? (
            <div className="bo-empty-state">
              <h2>{query ? "Nenhum material encontrado" : "Ainda não existem materiais"}</h2>
              <p>{query ? "Tente outro termo de pesquisa." : "Os materiais do catálogo aparecem aqui."}</p>
            </div>
          ) : (
            <table className="bo-table bo-material-table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th className="is-number">Consumo por m²</th>
                  <th className="is-number">Preço por lata/balde</th>
                  <th className="is-number">Preço por kg</th>
                  <th><span className="bo-sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((material) => {
                  const consumption = hasMaterialValue(material.consumption_per_m2)
                    ? `${formatNumber(material.consumption_per_m2)} kg/m²`
                    : null;
                  return (
                    <tr
                      className={`is-clickable${material.is_active ? "" : " is-inactive"}`}
                      key={material.id}
                      onClick={(event) => handleRowClick(event, material)}
                    >
                      <td className="is-main">
                        <button className="bo-table-primary-link" onClick={() => startEdit(material)} type="button">{material.name}</button>
                        {!material.is_active ? <span className="bo-tag">Inativo</span> : null}
                        <small className="bo-table-meta">{consumption ?? "Sem consumo definido"}</small>
                      </td>
                      <td className="is-number">{consumption ?? "—"}</td>
                      <td className="is-number">{optionalMoney(material.price_per_container)}</td>
                      <td className="is-number is-value">
                        <strong>{optionalMoney(material.price_per_kg)}</strong>
                        <small className="bo-table-meta">por kg</small>
                      </td>
                      <td className="is-actions">
                        <button aria-label={`Editar ${material.name}`} className="bo-link-button" onClick={() => startEdit(material)} type="button">Editar</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <FormPanel
        error={feedback?.type === "error" ? feedback.message : null}
        onClose={() => {
          hidePanel();
          setFeedback(null);
        }}
        onSubmit={submit}
        open={panelOpen}
        pending={isPending}
        secondaryAction={editingMaterial ? {
          label: editingMaterial.is_active ? "Desativar" : "Reativar",
          onClick: () => {
            hidePanel();
            if (editingMaterial.is_active) setMaterialToDisable(editingMaterial);
            else toggle(editingMaterial);
          },
        } : null}
        submitLabel={editingId ? "Guardar" : "Criar material"}
        title={editingId ? "Editar material" : "Novo material"}
      >
        <div className="bo-form-grid">
          <MaterialField autoFocus className="bo-field-wide" error={fieldErrors.name} label="Nome" name="name" onChange={(value) => updateField("name", value)} required value={form.name} />
          <MaterialField className="bo-field-wide" decimal error={fieldErrors.consumptionPerM2} label="Consumo por m² (kg/m²)" name="consumptionPerM2" onChange={(value) => updateField("consumptionPerM2", value)} value={form.consumptionPerM2} />
          <MaterialField decimal error={fieldErrors.pricePerKg} label="Preço por kg (CHF)" name="pricePerKg" onChange={(value) => updateField("pricePerKg", value)} value={form.pricePerKg} />
          <MaterialField decimal error={fieldErrors.pricePerContainer} label="Preço por lata (CHF)" name="pricePerContainer" onChange={(value) => updateField("pricePerContainer", value)} value={form.pricePerContainer} />
        </div>
      </FormPanel>
      <ConfirmDialog
        confirmLabel="Desativar material"
        description="O material deixará de aparecer nas pesquisas de novos orçamentos. Os orçamentos existentes não serão alterados."
        onCancel={() => setMaterialToDisable(null)}
        onConfirm={() => materialToDisable && toggle(materialToDisable)}
        open={Boolean(materialToDisable)}
        pending={isPending}
        title="Desativar este material?"
      />
      <Toast feedback={panelOpen ? null : feedback} onDismiss={() => setFeedback(null)} />
    </div>
  );
}

function MaterialField({
  autoFocus = false,
  className,
  decimal = false,
  error,
  label,
  name,
  onChange,
  required = false,
  value,
}: {
  autoFocus?: boolean;
  className?: string;
  decimal?: boolean;
  error?: string;
  label: string;
  name: keyof MaterialForm;
  onChange: (value: string) => void;
  required?: boolean;
  value: string;
}) {
  const errorId = `material-${name}-error`;
  return (
    <label className={className}>
      {label}
      <input
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        className="bo-input"
        data-autofocus={autoFocus || undefined}
        inputMode={decimal ? "decimal" : undefined}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        value={value}
      />
      <FormFieldError id={errorId} message={error} />
    </label>
  );
}
