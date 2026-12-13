import { useCallback, useMemo, useState } from "react";
import DocumentPreviewModal from "../components/DocumentPreviewModal";
import { usePortalRefresh } from "../utils/usePortalRefresh";
import {
  downloadMaterialItem,
  downloadUnitMaterialsBundle,
  listMaterials,
  listUnits
} from "../services/portalApi";
import { downloadMaterialsCatalogPdf, groupMaterialsByUnit } from "../utils/materialsPdf";

function getFileBadge(fileName) {
  const parts = String(fileName || "").split(".");
  if (parts.length < 2) return "FILE";
  const ext = parts.pop().toUpperCase().slice(0, 5);
  return ext || "FILE";
}

export default function Materials({ profile }) {
  const [unitsList, setUnitsList] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [selectedUnitKey, setSelectedUnitKey] = useState(null); // null = show units first; "ALL" = all materials; or unit.name.toLowerCase()
  const [unitQuery, setUnitQuery] = useState("");
  const [materialQuery, setMaterialQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [bundleStatus, setBundleStatus] = useState(null);
  const [bundlingKey, setBundlingKey] = useState("");
  const [previewItem, setPreviewItem] = useState(null);

  const loadMaterialsData = useCallback(() => {
    Promise.all([listUnits(), listMaterials()]).then(([unitsRes, materialsRes]) => {
      setUnitsList(unitsRes.data || []);
      setMaterials(materialsRes.data || []);
      const err = materialsRes.error || unitsRes.error;
      if (err) setErrorMsg(err.message);
      setLoading(false);
    });
  }, []);

  usePortalRefresh(loadMaterialsData);

  const unitGroups = useMemo(
    () => groupMaterialsByUnit(unitsList, materials),
    [unitsList, materials]
  );

  const visibleUnitGroups = useMemo(() => {
    const q = unitQuery.trim().toLowerCase();
    if (!q) return unitGroups;
    return unitGroups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.code.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
    );
  }, [unitGroups, unitQuery]);

  const activeGroup = useMemo(() => {
    if (!selectedUnitKey || selectedUnitKey === "ALL") return null;
    return unitGroups.find((g) => g.name.toLowerCase() === selectedUnitKey) || null;
  }, [unitGroups, selectedUnitKey]);

  const filteredMaterials = useMemo(() => {
    const source =
      selectedUnitKey === "ALL"
        ? materials
        : activeGroup
          ? activeGroup.materials
          : [];
    const q = materialQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter((m) => {
      const unitName = m.unit?.trim() || "General";
      return (
        m.title.toLowerCase().includes(q) ||
        unitName.toLowerCase().includes(q) ||
        (m.description || "").toLowerCase().includes(q) ||
        (m.file_name || "").toLowerCase().includes(q)
      );
    });
  }, [selectedUnitKey, activeGroup, materials, materialQuery]);

  function openUnit(unitName) {
    setSelectedUnitKey(unitName.toLowerCase());
    setMaterialQuery("");
  }

  function backToUnits() {
    setSelectedUnitKey(null);
    setMaterialQuery("");
  }

  async function download(item) {
    setErrorMsg("");
    const { error } = await downloadMaterialItem(item, profile);
    if (error) setErrorMsg(error.message);
  }

  async function downloadUnitAll(groupName, items, key) {
    setErrorMsg("");
    setBundleStatus(null);
    setBundlingKey(key);
    const { error, count, failedCount } = await downloadUnitMaterialsBundle(
      groupName,
      items,
      profile,
      ({ completed, total }) => {
        setBundleStatus({
          type: "info",
          text: `Preparing ${groupName} ZIP (${completed}/${total} files)…`
        });
      }
    );
    setBundlingKey("");
    if (error) {
      setBundleStatus(null);
      setErrorMsg(error.message);
    } else {
      setBundleStatus({
        type: "success",
        text: `Downloaded ${count} ${count === 1 ? "file" : "files"} for ${groupName} as a ZIP bundle${
          failedCount ? ` (${failedCount} skipped)` : ""
        }.`
      });
    }
  }

  return (
    <main className="page">
      <header className="page-head page-head-row">
        <div>
          <p className="eyebrow">COURSE UNITS & STUDY LIBRARY</p>
          <h1>Learning materials</h1>
          <p className="muted">
            {selectedUnitKey === null
              ? "Choose a course unit first to search and download its materials."
              : selectedUnitKey === "ALL"
                ? "Browsing all course materials across every unit."
                : `Searching inside ${activeGroup?.code ? `${activeGroup.code} · ` : ""}${activeGroup?.name || "unit"}.`}
          </p>
        </div>
        <button
          type="button"
          className="button button-outline"
          disabled={loading || materials.length === 0}
          onClick={() => downloadMaterialsCatalogPdf(unitsList, materials)}
        >
          Download Materials List (PDF)
        </button>
      </header>

      {errorMsg && <p className="error">{errorMsg}</p>}
      {bundleStatus && (
        <p className={bundleStatus.type === "info" ? "muted" : bundleStatus.type}>
          {bundleStatus.text}
        </p>
      )}

      {selectedUnitKey === null ? (
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Course units ({unitGroups.length})</h2>
              <small className="muted">Pick a unit to view and search its uploaded files.</small>
            </div>
            {materials.length > 0 && (
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setSelectedUnitKey("ALL");
                  setMaterialQuery("");
                }}
              >
                Browse all {materials.length} materials →
              </button>
            )}
          </div>

          {unitGroups.length > 4 && (
            <div className="filter-bar single" style={{ marginTop: "12px" }}>
              <input
                type="search"
                value={unitQuery}
                onChange={(e) => setUnitQuery(e.target.value)}
                placeholder="Filter units by name or code…"
              />
            </div>
          )}

          {loading ? (
            <p className="muted">Loading course units…</p>
          ) : visibleUnitGroups.length === 0 ? (
            <p className="muted">
              {unitGroups.length === 0
                ? "No course units or materials have been published yet."
                : "No course units match your filter."}
            </p>
          ) : (
            <div className="unit-grid">
              {visibleUnitGroups.map((group) => {
                const unitKey = group.name.toLowerCase();
                const isBundling = bundlingKey === unitKey;
                return (
                  <article
                    key={group.id || group.name}
                    className="unit-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => openUnit(group.name)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openUnit(group.name);
                      }
                    }}
                  >
                    <div className="unit-card-top">
                      {group.code ? (
                        <span className="unit-code-badge">{group.code}</span>
                      ) : (
                        <span className="unit-code-badge muted-badge">UNIT</span>
                      )}
                      <span className="unit-count-badge">
                        {group.materials.length}{" "}
                        {group.materials.length === 1 ? "file" : "files"}
                      </span>
                    </div>
                    <h3>{group.name}</h3>
                    <p>
                      {group.description ||
                        (group.materials.length > 0
                          ? `Contains ${group.materials.length} downloadable resource${group.materials.length === 1 ? "" : "s"}.`
                          : "No materials uploaded in this unit yet.")}
                    </p>
                    <div className="unit-card-actions">
                      <span className="unit-card-cta">Open unit →</span>
                      {group.materials.length > 0 && (
                        <button
                          type="button"
                          className="button button-outline small"
                          disabled={Boolean(bundlingKey)}
                          onClick={(e) => {
                            e.stopPropagation();
                            downloadUnitAll(group.name, group.materials, unitKey);
                          }}
                        >
                          {isBundling
                            ? "Bundling…"
                            : `Download all (${group.materials.length})`}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="unit-toolbar">
            <button type="button" className="button button-outline small" onClick={backToUnits}>
              ← Back to all units
            </button>
            <div className="pill-tabs" style={{ margin: 0 }}>
              {unitGroups.map((g) => (
                <button
                  key={g.id || g.name}
                  type="button"
                  className={`pill ${selectedUnitKey === g.name.toLowerCase() ? "active" : ""}`}
                  onClick={() => openUnit(g.name)}
                >
                  {g.code ? `${g.code} · ` : ""}
                  {g.name} ({g.materials.length})
                </button>
              ))}
            </div>
          </div>

          {activeGroup && (
            <section className="day-reminder-banner">
              <div>
                <h2>
                  {activeGroup.code ? `${activeGroup.code} · ` : ""}
                  {activeGroup.name}
                </h2>
                <p>
                  {activeGroup.description ||
                    `${activeGroup.materials.length} material${activeGroup.materials.length === 1 ? "" : "s"} available in this unit.`}
                </p>
              </div>
              <div className="topbar-actions">
                <span className="status-badge upcoming">
                  {activeGroup.materials.length}{" "}
                  {activeGroup.materials.length === 1 ? "material" : "materials"}
                </span>
                {activeGroup.materials.length > 0 && (
                  <button
                    type="button"
                    className="button small"
                    disabled={Boolean(bundlingKey)}
                    onClick={() =>
                      downloadUnitAll(
                        activeGroup.name,
                        activeGroup.materials,
                        activeGroup.name.toLowerCase()
                      )
                    }
                  >
                    {bundlingKey === activeGroup.name.toLowerCase()
                      ? "Zipping…"
                      : `Download all (${activeGroup.materials.length})`}
                  </button>
                )}
              </div>
            </section>
          )}

          <section className="panel table-panel">
            <div className="filter-bar single">
              <input
                type="search"
                autoFocus
                value={materialQuery}
                onChange={(e) => setMaterialQuery(e.target.value)}
                placeholder={
                  activeGroup
                    ? `Search inside ${activeGroup.name} by title, description, or filename…`
                    : "Search across all materials by title, unit, or filename…"
                }
              />
            </div>

            {filteredMaterials.map((m) => (
              <article className="material-row" key={m.id}>
                <div className="file-icon">{getFileBadge(m.file_name)}</div>
                <div className="grow">
                  <b>{m.title}</b>
                  <small>
                    {m.unit || "General"} · {m.description || m.file_name} ·{" "}
                    {new Date(m.created_at).toLocaleDateString()}
                  </small>
                </div>
                <div className="material-actions">
                  <button
                    type="button"
                    className="button button-outline small"
                    onClick={() => setPreviewItem(m)}
                  >
                    View
                  </button>
                  <button
                    type="button"
                    className="button small"
                    onClick={() => download(m)}
                  >
                    Download
                  </button>
                </div>
              </article>
            ))}

            {!loading && filteredMaterials.length === 0 && (
              <p className="muted">
                {materialQuery.trim()
                  ? "No materials in this unit match your search."
                  : "No materials have been uploaded under this unit yet."}
              </p>
            )}
          </section>
        </>
      )}

      <DocumentPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onDownload={download}
      />
    </main>
  );
}
