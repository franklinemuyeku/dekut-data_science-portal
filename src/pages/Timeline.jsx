import { useState } from "react";
import TimelineBlock from "../components/TimelineBlock";

export default function Timeline({ profile }) {
  const [filterType, setFilterType] = useState("ALL");

  return (
    <main className="page">
      <header className="page-head">
        <p className="eyebrow">DATA SCIENCE COMMUNITY FEED</p>
        <h1>Group Timeline</h1>
        <p className="muted">
          Share study notes, photos, videos, helpful links, and files with Data Science classmates. Only the admin can delete posted items.
        </p>
      </header>

      <div className="pill-tabs" style={{ marginBottom: "18px" }}>
        {[
          { key: "ALL", label: "All posts" },
          { key: "MEDIA", label: "Photos & Media" },
          { key: "LINKS", label: "Links" },
          { key: "FILES", label: "Files & Docs" }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`pill ${filterType === tab.key ? "active" : ""}`}
            onClick={() => setFilterType(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <TimelineBlock profile={profile} filterType={filterType} />
    </main>
  );
}
