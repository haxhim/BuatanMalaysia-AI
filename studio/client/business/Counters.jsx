import React, { useState } from "react";
import {
  ArrowUpRight, Boxes, Cable, ChevronDown, CirclePlus, LockKeyhole,
  MonitorSmartphone, PackageOpen, Settings2, ShieldCheck, Store,
} from "lucide-react";
import { api, Busy, Err, LoadError, useLoad, useStudio } from "../ui";
import "./counters.css";

const ringgit = new Intl.NumberFormat("en-MY", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function RegisterArt() {
  return (
    <svg viewBox="0 0 182 136" className="bc-register" aria-hidden="true">
      <ellipse cx="91" cy="119" rx="65" ry="8" fill="#073e32" opacity=".55" />
      <g fill="#ddff9d">
        <path d="M24 26q0 14-14 14 14 0 14 14 0-14 14-14-14 0-14-14M156 56q0 10-10 10 10 0 10 10 0-10 10-10-10 0-10-10" />
        <circle cx="47" cy="14" r="3" />
      </g>
      <g stroke="#063f36" strokeWidth="2.6" strokeLinejoin="round">
        <rect x="35" y="94" width="116" height="24" rx="6" fill="#63d9aa" />
        <path d="M35 98l13-49q1-5 7-5h76q6 0 7 5l13 49z" fill="#deff99" />
        <path d="M79 108h28m-46-53h63" strokeLinecap="round" strokeWidth="5" />
        <path d="M68 55V12l7 5 7-5 7 5 7-5 7 5 7-5 7 5v38z" fill="#fffef7" />
        <path d="M79 28h26M79 36h11m9 0h6" strokeLinecap="round" />
        {[0, 1].map(row => [0, 1, 2].map(col => (
          <rect key={row * 3 + col} x={55 + 19 * col - 2 * row} y={66 + 14 * row}
            width="14" height="9" rx="3" fill="white" />
        )))}
        <rect x="113" y="66" width="19" height="23" rx="4" fill="#ffb86e" />
        <path d="m118 77 4 4 6-8" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function CatalogPreview({ products, t }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <aside className="bc-panel bc-preview">
      <div className="bc-title">
        <Boxes size={19} />
        <h3>{t("Catalog preview")}</h3>
        <span>{products.length}</span>
      </div>
      {products.length ? (
        <>
          <p>{t("Edit names and prices in Overview.")}</p>
          <ul>
            {products.slice(0, expanded ? products.length : 5).map(product => (
              <li key={product.id}>
                <span className="bc-initial" aria-hidden="true">
                  {Array.from(product.name.trim())[0]?.toUpperCase()}
                </span>
                <div>
                  <strong>{product.name}</strong>
                  {product.description && <small>{product.description}</small>}
                </div>
                <b>RM {ringgit.format(product.priceSen / 100)}</b>
              </li>
            ))}
          </ul>
          {products.length > 5 && (
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
              {expanded ? t("Show fewer products") : t("Show all products")}
              <ChevronDown size={16} />
            </button>
          )}
        </>
      ) : (
        <div className="bc-empty">
          <PackageOpen size={31} />
          <strong>{t("No products yet")}</strong>
          <p>{t("Add products in Overview to make them available at linked counters.")}</p>
        </div>
      )}
      <div className="bc-access">
        <ShieldCheck size={19} />
        <p>{t("Every signed-in cashier at a new counter can see product names and prices from Overview. Stock they add and sales they record stay private to their account.")}</p>
      </div>
    </aside>
  );
}

export default function Counters({ path, integration, products = [] }) {
  const { t, refresh } = useStudio();
  const loaded = useLoad(path + "pos");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (loaded.error) return <LoadError {...loaded} />;
  if (!loaded.data) return <Busy />;
  const { counters } = loaded.data;

  async function create(event) {
    event.preventDefault();
    if (busy) return;
    const name = new FormData(event.currentTarget).get("name").trim();
    if (!name) return;
    setBusy(true);
    setError(null);
    try {
      await api("projects", "POST", { integration, name, modulePos: true, deploy: true });
      loaded.reload();
      await refresh();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bm-business bc-pos" aria-label={t("Point of sale")}>
      <div className="bc-layout">
        <div className="bc-main">
          <div className="bc-panel bc-create">
            <div className="bc-hero">
              <div>
                <h3>{t("Point of sale")}</h3>
                <p>{t("Give each location its own link. Open the counter and create a cashier account to start selling.")}</p>
              </div>
              <RegisterArt />
            </div>
            <form onSubmit={create}>
              <label>
                {t("Counter name")}
                <input name="name" maxLength={100} placeholder={t("Melaka branch")}
                  required pattern=".*\S.*" disabled={busy} />
              </label>
              <button className="bm-primary" disabled={busy}>
                <CirclePlus size={17} />
                {busy ? t("Publishing counter…") : t("Create and publish POS")}
              </button>
            </form>
            <Err error={error} />
          </div>

          <section className="bc-panel">
            <div className="bc-title">
              <Store size={18} />
              <h3>{t("Your counters")}</h3>
              <span>{counters.length}</span>
            </div>
            {counters.length ? (
              <ul>
                {counters.map(c => (
                  <li key={c.id} className="bc-counter">
                    <div className="bc-info">
                      <div>
                        <strong>{c.name}</strong>
                        <span className={c.published ? "bc-live" : "bc-offline"}>
                          {c.published ? t("Published") : t("Offline")}
                        </span>
                      </div>
                      <small>
                        {c.linked ? <Cable size={14} /> : <LockKeyhole size={14} />}
                        {c.linked ? t("Linked to Overview") : t("Private catalog only")}
                      </small>
                    </div>
                    <div className="bc-links">
                      <a href={"#/project/" + c.id + "/deploy"}>
                        <Settings2 size={15} />{t("Manage deployment")}
                      </a>
                      {c.published ? (
                        <a target="_blank" rel="noreferrer" className="bc-open" href={"/apps/" + c.deployment + "/"}>
                          {t("Open counter")} <ArrowUpRight size={16} />
                        </a>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="bc-empty">
                <MonitorSmartphone size={30} />
                <strong>{t("Create your first counter")}</strong>
                <p>{t("Enter a counter name above. Its link will appear here after publishing.")}</p>
              </div>
            )}
          </section>
          <p className="bc-host">
            {t("Keep the device and app host running. You can pause Studio or stop a counter in Account settings.")}{" "}
            <a href="#/settings">{t("Account settings")} <ArrowUpRight size={13} /></a>
          </p>
        </div>
        <CatalogPreview products={products} t={t} />
      </div>
    </section>
  );
}
