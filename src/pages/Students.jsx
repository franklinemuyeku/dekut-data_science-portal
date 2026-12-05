import { useEffect, useMemo, useState } from "react";
import {
  deleteApprovedStudent,
  insertApprovedStudents,
  listApprovedStudents
} from "../services/portalApi";
import {
  ADMISSION_NUMBER_EXAMPLE,
  SCHOOL_EMAIL_EXAMPLE,
  isAdminAdmission,
  isValidDataScienceAdmission,
  isValidSchoolEmail,
  normalizeAdmissionNumber,
  normalizeEmail,
  validateAdmissionNumber,
  validateSchoolEmail
} from "../utils/validation";

export default function Students() {
  const [rows, setRows] = useState([]);
  const [email, setEmail] = useState("");
  const [admission, setAdmission] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error } = await listApprovedStudents();
    setRows(data || []);
    if (error) setStatus({ type: "error", text: error.message });
  }

  useEffect(() => {
    load();
  }, []);

  async function add(e) {
    e.preventDefault();
    setStatus(null);

    const admissionError = validateAdmissionNumber(admission);
    if (admissionError) return setStatus({ type: "error", text: admissionError });

    if (email.trim()) {
      const emailError = validateSchoolEmail(email);
      if (emailError) return setStatus({ type: "error", text: emailError });
    }

    setBusy(true);
    const { error } = await insertApprovedStudents([
      {
        email: email.trim() ? normalizeEmail(email) : "",
        admission_number: normalizeAdmissionNumber(admission)
      }
    ]);
    setBusy(false);

    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({ type: "success", text: "Student added to the approved list." });
      setEmail("");
      setAdmission("");
      load();
    }
  }

  function handleCsvFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const cleanedLines = text
        .split(/\r?\n/)
        .map((line) => line.replace(/"/g, "").trim())
        .filter(Boolean)
        .filter((line, idx) => {
          if (idx !== 0) return true;
          const lower = line.toLowerCase();
          return !(lower.includes("admission") || lower.includes("email"));
        });
      setBulkText(cleanedLines.join("\n"));
      setStatus({
        type: "success",
        text: `Loaded ${cleanedLines.length} row${cleanedLines.length === 1 ? "" : "s"} from ${file.name}. Review and click "Add list".`
      });
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  async function addBulk(e) {
    e.preventDefault();
    setStatus(null);

    const lines = bulkText
      .split(/\r?\n/)
      .map((line) => line.replace(/"/g, "").trim())
      .filter(Boolean);

    if (lines.length === 0) {
      return setStatus({ type: "error", text: "Paste or upload at least one student line first." });
    }

    const entries = [];
    for (let i = 0; i < lines.length; i += 1) {
      const parts = lines[i].split(/[\s,;]+/).filter(Boolean);
      let cleanEmail = "";
      let cleanAdmission = "";

      if (parts.length === 1) {
        cleanAdmission = normalizeAdmissionNumber(parts[0]);
      } else if (parts.length === 2) {
        if (isValidDataScienceAdmission(parts[0])) {
          cleanAdmission = normalizeAdmissionNumber(parts[0]);
          cleanEmail = normalizeEmail(parts[1]);
        } else {
          cleanEmail = normalizeEmail(parts[0]);
          cleanAdmission = normalizeAdmissionNumber(parts[1]);
        }
      } else {
        return setStatus({
          type: "error",
          text: `Line ${i + 1} must contain an admission number (or admission number and optional email).`
        });
      }

      if (!isValidDataScienceAdmission(cleanAdmission)) {
        return setStatus({
          type: "error",
          text: `Line ${i + 1} has an invalid Data Science admission number: ${lines[i]}`
        });
      }
      if (cleanEmail && !isValidSchoolEmail(cleanEmail)) {
        return setStatus({
          type: "error",
          text: `Line ${i + 1} has an invalid @students.dkut.ac.ke email: ${cleanEmail}`
        });
      }
      entries.push({ email: cleanEmail, admission_number: cleanAdmission });
    }

    setBusy(true);
    const { error } = await insertApprovedStudents(entries);
    setBusy(false);

    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({
        type: "success",
        text: `Added ${entries.length} approved Data Science student${entries.length === 1 ? "" : "s"}.`
      });
      setBulkText("");
      load();
    }
  }

  async function remove(id) {
    if (
      !confirm(
        "Remove this student from the approved list?"
      )
    ) {
      return;
    }
    const { error } = await deleteApprovedStudent(id);
    if (error) setStatus({ type: "error", text: error.message });
    else setStatus({ type: "success", text: "Student removed from the approved list." });
    load();
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        (r.email || "").toLowerCase().includes(q) ||
        r.admission_number.toLowerCase().includes(q)
    );
  }, [rows, query]);

  return (
    <main className="page">
      <header className="page-head">
        <p className="eyebrow">ACCESS CONTROL</p>
        <h1>Approved Data Science students</h1>
        <p className="muted">
          Manage the approved admission list individually or import a student CSV file.
        </p>
      </header>

      <section className="panel">
        <h2>Add a student</h2>
        <p className="muted">
          Add Data Science admission numbers (<code>C041-01-XXXX/YYYY</code>, any year). Email is optional.
        </p>
        <form className="inline-form" onSubmit={add}>
          <div>
            <label>Admission number</label>
            <input
              required
              value={admission}
              onChange={(e) => setAdmission(e.target.value)}
              placeholder={ADMISSION_NUMBER_EXAMPLE}
            />
          </div>
          <div>
            <label>School email (optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={SCHOOL_EMAIL_EXAMPLE}
            />
          </div>
          <button className="button" disabled={busy}>
            Add student
          </button>
        </form>
        {status && <p className={status.type}>{status.text}</p>}
      </section>

      <section className="panel table-panel">
        <h2>Bulk add students (CSV or paste)</h2>
        <p className="muted">
          Upload a <code>.csv</code> file or paste one admission number per line (for example:{" "}
          <code>{ADMISSION_NUMBER_EXAMPLE}</code> or <code>{ADMISSION_NUMBER_EXAMPLE}, {SCHOOL_EMAIL_EXAMPLE}</code>).
        </p>
        <form onSubmit={addBulk}>
          <div style={{ marginBottom: "10px" }}>
            <input type="file" accept=".csv,text/csv,.txt" onChange={handleCsvFile} />
          </div>
          <textarea
            rows="4"
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={ADMISSION_NUMBER_EXAMPLE}
          />
          <div>
            <button className="button button-outline" disabled={busy}>
              {busy ? "Adding…" : "Add list"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel table-panel">
        <div className="panel-title">
          <h2>Approved list ({rows.length})</h2>
          <input
            className="search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by admission or email…"
          />
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Admission number</th>
                <th>Email</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const isMainAdmin = isAdminAdmission(r.admission_number);
                return (
                  <tr key={r.id}>
                    <td>{r.admission_number}</td>
                    <td>{r.email || "—"}</td>
                    <td>
                      {isMainAdmin ? (
                        <span className="status-badge upcoming">Designated Admin</span>
                      ) : (
                        <button className="text-button" onClick={() => remove(r.id)}>
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="muted">
            {rows.length === 0 ? "No students added yet." : "No matching students found."}
          </p>
        )}
      </section>
    </main>
  );
}
