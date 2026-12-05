import { useEffect, useMemo, useState } from "react";
import { downloadMaterialItem, listMaterials, listUnits } from "../services/portalApi";

function getFileBadge(fileName) {
  const parts = String(fileName || "").split(".");
  if (parts.length < 2) return "FILE";
  const ext = parts.pop().toUpperCase().slice(0, 5);
  return ext || "FILE";
}

export default function Materials({ profile }) {
  const [unitsList, setUnitsList] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [query, setQuery] = useState("");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    Promise.all([listUnits(), listMaterials()]).then(([unitsRes, materialsRes]) => {
      setUnitsList(unitsRes.data || []);
      setMaterials(materialsRes.data || []);
      const err = materialsRes.error || unitsRes.error;
      if (err) setErrorMsg(err.message);
      setLoading(false);
    });
  }, []);

  const unitTabs = useMemo(() => {
    const map = new Map();
    unitsList.forEach((u) => {
      map.set(u.name.trim(), u);
    });
    materials.forEach((m) => {
      const name = m.unit?.trim() || "General";
      if (!map.has(name)) {
        map.set(name, { id: m.unit_id || name, name, code: "", description: "" });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [unitsList, materials]);

  const activeUnit = useMemo(
    () => unitTabs.find((u) => u.name === unitFilter) || null,
    [unitTabs, unitFilter]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials.filter((m) => {
      const unitName = m.unit?.trim() || "General";
      if (unitFilter !== "ALL" && unitName.toLowerCase() !== unitFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        unitName.toLowerCase().includes(q) ||
        (m.description || "").toLowerCase().includes(q) ||
        (m.file_name || "").toLowerCase().includes(q)
      );
    });
  }, [materials, query, unitFilter]);

  async function download(item) {
    setErrorMsg("");
    const { error } = await downloadMaterialItem(item, profile);
    if (error) setErrorMsg(error.message);
  }

  return (
    <main className="page">
      <header className="page-head">
        <p className="eyebrow">COURSE UNITS & STUDY LIBRARY</p>
        <h1>Learning materials</h1>
        <p className="muted">
          Select a unit to view all lecture notes, slides, datasets, notebooks, and revision files for that unit.
        </p>
      </header>

      <div className="pill-tabs">
        <button
          type="button"
          className={`pill ${unitFilter === "ALL" ? "active" : ""}`}
          onClick={() => setUnitFilter("ALL")}
        >
          All units ({materials.length})
        </button>
        {unitTabs.map((u) => {
          const count = materials.filter(
            (m) => (m.unit?.trim() || "General").toLowerCase() === u.name.toLowerCase()
          ).length;
          return (
            <button
              key={u.id || u.name}
              type="button"
              className={`pill ${unitFilter === u.name ? "active" : ""}`}
              onClick={() => setUnitFilter(u.name)}
            >
              {u.code ? `${u.code} · ` : ""}
              {u.name} ({count})
            </button>
          );
        })}
      </div>

      {activeUnit && (activeUnit.code || activeUnit.description) && (
        <section className="day-reminder-banner">
          <div>
            <h2>
              {activeUnit.code ? `${activeUnit.code} · ` : ""}
              {activeUnit.name}
            </h2>
            {activeUnit.description && <p>{activeUnit.description}</p>}
          </div>
        </section>
      )}

      <section className="panel table-panel">
        <div className="filter-bar single">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, unit, or filename…"
          />
        </div>

        {loading && <p className="muted">Loading materials…</p>}
        {errorMsg && <p className="error">{errorMsg}</p>}

        {filtered.map((m) => (
          <article className="material-row" key={m.id}>
            <div className="file-icon">{getFileBadge(m.file_name)}</div>
            <div className="grow">
              <b>{m.title}</b>
              <small>
                {m.unit || "General"} · {m.description || m.file_name} ·{" "}
                {new Date(m.created_at).toLocaleDateString()}
              </small>
            </div>
            <button className="button button-outline small" onClick={() => download(m)}>
              Download
            </button>
          </article>
        ))}

        {!loading && !errorMsg && filtered.length === 0 && (
          <p className="muted">
            {materials.length === 0
              ? "No materials have been uploaded yet."
              : unitFilter !== "ALL"
                ? `No materials uploaded under "${unitFilter}" yet.`
                : "No materials match your search."}
          </p>
        )}
      </section>
    </main>
  );
}
