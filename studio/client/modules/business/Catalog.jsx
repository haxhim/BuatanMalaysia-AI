import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Package, Pencil, Plus, Store, Trash2, X } from "lucide-react";
import { decimal, makeId, rm } from "./model";
import { catalogError, productInput } from "./catalog-data.js";
import "./catalog.css";

function Visibility({ t }) {
  return (
    <p className="bc-visibility">
      <Store size={14} aria-hidden="true" />
      {t("Cashiers at published POS counters can see product names and prices.")}
    </p>
  );
}

export function ProductPicker({ catalog, disabled, t }) {
  const { products, selected, select } = catalog;
  if (!selected) return null;
  return (
    <label className="bc-picker">
      <Package size={17} aria-hidden="true" />
      <span>{selected.name}</span>
      <b>{rm(selected.priceSen)}</b>
      <ChevronDown size={16} aria-hidden="true" />
      <select value={selected.id} aria-label={t("Choose product")} disabled={disabled}
        onChange={(event) => select(event.target.value)}>
        {products.map((item) => (
          <option value={item.id} key={item.id}>{item.name} · {rm(item.priceSen)}</option>
        ))}
      </select>
    </label>
  );
}

export default function Catalog({ library, catalog, disabled, t }) {
  const [action, setAction] = useState(null);
  const { products, selected, select, damaged } = catalog;
  return (
    <section className="bc-catalog" aria-label={t("Product catalog")}>
      <div className="bc-heading">
        <i><Package size={23} strokeWidth={1.8} /></i>
        <div>
          <h3>{t("Product catalog")} <span>{products.length}</span></h3>
          <p>{library.loading ? t("Loading…") : selected ? t("Choose a product to use across your business tools.")
            : t("Add your first product to use it across your business tools.")}</p>
        </div>
      </div>
      {selected && <div className="bc-controls">
        <ProductPicker {...{ catalog, disabled, t }} />
        <button type="button" aria-label={t("Edit product")} title={t("Edit product")} disabled={disabled}
          onClick={() => setAction({ item: selected })}><Pencil size={16} /></button>
        <button type="button" className="bc-delete" aria-label={t("Delete product")} title={t("Delete product")}
          disabled={disabled} onClick={() => setAction({ item: selected, remove: true })}><Trash2 size={16} /></button>
      </div>}
      <button type="button" className="bm-primary bc-add" disabled={disabled || damaged || library.loading}
        onClick={() => setAction({})}><Plus size={17} />{t("Add product")}</button>
      <div className="bc-meta">
        {selected?.description && <p className="bc-description" title={selected.description}>{selected.description}</p>}
        <Visibility t={t} />
      </div>
      {library.error && <button type="button" onClick={library.retry}>{t("Retry")}</button>}
      {damaged && <p className="bm-error" role="alert">{t(catalogError)}</p>}
      {action && <ProductDialog {...{ library, select, disabled, t, ...action }} close={() => setAction(null)} />}
    </section>
  );
}

function ProductDialog({ library, select, disabled, t, item, remove, close }) {
  const dialog = useRef(null);
  const writing = useRef(false);
  const title = useId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(() => ({
    name: item?.name ?? "", description: item?.description ?? "",
    price: item ? decimal(item.priceSen) : "",
  }));
  const locked = disabled || saving;
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    node.querySelector(remove ? "[data-cancel]" : "input")?.focus();
    return () => node.close();
  }, [remove]);

  function input(key) {
    return {
      value: draft[key],
      onChange: (event) => {
        setError("");
        setDraft({ ...draft, [key]: event.target.value });
      },
    };
  }
  async function submit(event) {
    event.preventDefault();
    if (locked || writing.current) return;
    const parsed = remove ? { item: null } : productInput(draft, item?.id ?? makeId());
    if (parsed.error) return setError(parsed.error);
    writing.current = true;
    setSaving(true);
    try {
      await library.change(item, parsed.item);
      select(parsed.item?.id || library.items.find(p => p.id !== item.id)?.id || "");
      close();
    } catch (error) {
      setError(error.message || "Could not save. Your draft is still here.");
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return (
    <dialog className="bc-dialog" ref={dialog} aria-labelledby={title}
      onCancel={(event) => { event.preventDefault(); if (!locked) close(); }}>
      <form noValidate onSubmit={submit}>
        <div className="bm-line">
          <h3 id={title}>{remove ? t("Delete product") : item ? t("Edit product") : t("Add product")}</h3>
          <button aria-label={t("Close")} disabled={locked} type="button" onClick={close}><X size={18} /></button>
        </div>
        {remove ? <div className="bm-confirm">
          <strong>{item.name} · {rm(item.priceSen)}</strong>
          <p>{t("Remove this product from the shared catalog? Existing records and saved marketing projects will stay.")}</p>
        </div> : <fieldset disabled={locked}>
          <label className="bm-wide">{t("Product name")}
            <input required maxLength={100} autoComplete="off" placeholder={t("Pandan layer cake")} {...input("name")} />
          </label>
          <label className="bm-wide">{t("Price (RM)")}
            <input required inputMode="decimal" maxLength={14} placeholder={t("0.00")} {...input("price")} />
          </label>
          <label className="bm-wide">{t("Description")}
            <textarea rows={4} maxLength={450} aria-label={t("Description")} {...input("description")} />
          </label>
          <div className="bc-hint bm-wide"><small>{t("Use product details only. Leave out personal or confidential information.")}</small>
            <small>{draft.description.length}/450</small></div>
        </fieldset>}
        <Visibility t={t} />
        {error && <p role="alert" className="bm-error">{t(error)}</p>}
        <div className="bm-footer">
          <button type="button" data-cancel="" disabled={locked} onClick={close}>{t("Cancel")}</button>
          <button type="submit" disabled={locked} className={remove ? "bm-danger" : "bm-primary"}>
            {remove ? <Trash2 size={15} /> : <Check size={16} />}
            {remove ? t("Delete product") : t("Save product")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
