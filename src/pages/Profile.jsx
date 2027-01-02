import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  getMyProfilePhoto,
  getStudentAccount,
  saveStudentAccount,
  uploadMyProfilePhoto
} from "../services/portalApi";
import { findSeededStudent } from "../utils/studentRoster";
import { usePortalRefresh } from "../utils/usePortalRefresh";
import { extractAdmissionYear, isAdminAdmission } from "../utils/validation";

const EMPTY_ACCOUNT = {
  email: "",
  phone_number: "",
  location: "",
  year_of_study: "",
  campus_group: "BSc Data Science & Analytics",
  emergency_contact: "",
  bio: ""
};

export default function Profile({ profile }) {
  const [account, setAccount] = useState(EMPTY_ACCOUNT);
  const [photoRecord, setPhotoRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [photoStatus, setPhotoStatus] = useState(null);
  const photoInputRef = useRef(null);

  const cleanAdmission = String(profile?.admission_number || "").trim().toUpperCase();
  const fullStudentName =
    String(profile?.full_name || "").trim() ||
    findSeededStudent(cleanAdmission)?.full_name ||
    profile?.first_name ||
    cleanAdmission ||
    "Student";
  const intakeYear = extractAdmissionYear(cleanAdmission);
  const isMainAdmin = profile?.role === "admin" && isAdminAdmission(cleanAdmission);
  const initials =
    fullStudentName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("") || "DS";
  const activePhotoUrl =
    photoRecord?.status === "active" && photoRecord?.signed_url ? photoRecord.signed_url : null;

  const loadProfileData = useCallback(async () => {
    if (!cleanAdmission) {
      setLoading(false);
      return;
    }
    const [acctRes, photoRes] = await Promise.all([
      getStudentAccount(cleanAdmission, profile),
      getMyProfilePhoto(cleanAdmission)
    ]);
    if (acctRes?.data) {
      setAccount({
        email: acctRes.data.email || "",
        phone_number: acctRes.data.phone_number || "",
        location: acctRes.data.location || "",
        year_of_study: acctRes.data.year_of_study || "",
        campus_group: acctRes.data.campus_group || "BSc Data Science & Analytics",
        emergency_contact: acctRes.data.emergency_contact || "",
        bio: acctRes.data.bio || "",
        updated_at: acctRes.data.updated_at || null
      });
    }
    setPhotoRecord(photoRes?.data || null);
    setLoading(false);
  }, [cleanAdmission, profile]);

  usePortalRefresh(loadProfileData);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoStatus(null);
    setPhotoBusy(true);
    const { data, compressionInfo, error } = await uploadMyProfilePhoto(file, profile);
    setPhotoBusy(false);
    if (error) {
      setPhotoStatus({ type: "error", text: error.message });
    } else {
      setPhotoRecord(data);
      const sizeNote =
        compressionInfo && compressionInfo.compressedBytes < compressionInfo.originalBytes
          ? ` (compressed to ${Math.max(1, Math.round(compressionInfo.compressedBytes / 1024))} KB)`
          : "";
      setPhotoStatus({
        type: "success",
        text: `Profile photo updated & synced to your dashboard${sizeNote}!`
      });
    }
  }

  async function handleSaveAccount(e) {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    const { data, localOnly, error } = await saveStudentAccount(account, profile);
    setSaving(false);
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      if (data) {
        setAccount((prev) => ({ ...prev, ...data }));
      }
      setStatus({
        type: "success",
        text: localOnly
          ? "Personal account details saved on this device. Run the short SQL update in Supabase to sync across all devices."
          : "Your personal account details have been saved!"
      });
    }
  }

  return (
    <main className="page">
      <header className="page-head page-head-row">
        <div>
          <p className="eyebrow">PERSONAL STUDENT ACCOUNT</p>
          <h1>My Profile &amp; Account</h1>
          <p className="muted">
            View your registered DeKUT Data Science identity, manage your profile picture, and save optional contact &amp; hostel details.
          </p>
        </div>
        <Link className="button button-outline small" to="/dashboard">
          ← Back to Dashboard
        </Link>
      </header>

      <section className="panel profile-hero-card">
        <div className="profile-hero-left">
          <div className="profile-avatar-lg">
            {activePhotoUrl ? (
              <img src={activePhotoUrl} alt={fullStudentName} className="welcome-avatar-img" />
            ) : (
              <span className="welcome-avatar-fallback" style={{ fontSize: "1.9rem" }}>
                {initials}
              </span>
            )}
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handlePhotoUpload}
          />
          <button
            type="button"
            className="button small"
            disabled={photoBusy}
            onClick={() => photoInputRef.current?.click()}
          >
            {photoBusy ? "Uploading…" : activePhotoUrl ? "Change Profile Photo" : "Upload Profile Photo"}
          </button>
        </div>

        <div className="profile-hero-details">
          <div className="profile-badge-row">
            <span className="status-badge live">
              {isMainAdmin ? "PORTAL ADMIN" : "DATA SCIENCE STUDENT"}
            </span>
            {intakeYear && <span className="status-badge soon">Intake {intakeYear}</span>}
          </div>
          <h2>{fullStudentName}</h2>
          <p className="profile-adm-line">
            Admission No: <strong>{cleanAdmission || "—"}</strong>
          </p>

          <div className="profile-summary-grid">
            <div>
              <small>Phone Number</small>
              <b>{account.phone_number || "Not added yet"}</b>
            </div>
            <div>
              <small>Hostel / Location</small>
              <b>{account.location || "Not added yet"}</b>
            </div>
            <div>
              <small>Year / Group</small>
              <b>{account.year_of_study || "Not added yet"}</b>
            </div>
            <div>
              <small>Contact Email</small>
              <b>{account.email || "Not added yet"}</b>
            </div>
          </div>

          {photoStatus && (
            <p className={photoStatus.type} style={{ marginTop: "10px", marginBottom: 0 }}>
              {photoStatus.text}
            </p>
          )}
          {photoRecord?.status === "rejected" && (
            <p className="error" style={{ marginTop: "10px", marginBottom: 0 }}>
              <strong>Profile photo removed by Admin:</strong>{" "}
              {photoRecord.rejection_reason || "Deemed irrelevant — please upload a clear personal photo."}
            </p>
          )}
        </div>
      </section>

      <div className="content-grid" style={{ marginTop: "18px" }}>
        <section className="panel">
          <h2>Edit Personal Information</h2>
          <p className="muted" style={{ marginTop: "-6px", marginBottom: "14px", fontSize: "0.86rem" }}>
            Your name and admission number are linked from the official class list. Add or update your personal details below anytime.
          </p>
          {loading ? (
            <p className="muted">Loading your account details…</p>
          ) : (
            <form onSubmit={handleSaveAccount}>
              <div className="two-inputs">
                <div>
                  <label>Phone number</label>
                  <input
                    type="tel"
                    value={account.phone_number}
                    onChange={(e) => setAccount({ ...account, phone_number: e.target.value })}
                    placeholder="e.g. +254 712 345 678"
                  />
                </div>
                <div>
                  <label>Email address (optional)</label>
                  <input
                    type="email"
                    value={account.email}
                    onChange={(e) => setAccount({ ...account, email: e.target.value })}
                    placeholder="e.g. name@students.dkut.ac.ke"
                  />
                </div>
              </div>

              <div className="two-inputs">
                <div>
                  <label>Location / Hostel / Residence</label>
                  <input
                    type="text"
                    value={account.location}
                    onChange={(e) => setAccount({ ...account, location: e.target.value })}
                    placeholder="e.g. DeKUT Hostels, Bomas, Skuta, Nyeri Town"
                  />
                </div>
                <div>
                  <label>Year of study / Class group</label>
                  <input
                    type="text"
                    value={account.year_of_study}
                    onChange={(e) => setAccount({ ...account, year_of_study: e.target.value })}
                    placeholder="e.g. DS 1.1 / Year 1 Sem 1"
                  />
                </div>
              </div>

              <div className="two-inputs">
                <div>
                  <label>Course / Cohort</label>
                  <input
                    type="text"
                    value={account.campus_group}
                    onChange={(e) => setAccount({ ...account, campus_group: e.target.value })}
                    placeholder="BSc Data Science & Analytics"
                  />
                </div>
                <div>
                  <label>Emergency / Next-of-kin contact (optional)</label>
                  <input
                    type="text"
                    value={account.emergency_contact}
                    onChange={(e) => setAccount({ ...account, emergency_contact: e.target.value })}
                    placeholder="e.g. Guardian +254 7XX XXX XXX"
                  />
                </div>
              </div>

              <label>Bio / Study interests / Notes about yourself</label>
              <textarea
                rows="3"
                value={account.bio}
                onChange={(e) => setAccount({ ...account, bio: e.target.value })}
                placeholder="e.g. Passionate about Python, Machine Learning & Basketball. Available for group study!"
              />

              <button type="submit" className="button" disabled={saving}>
                {saving ? "Saving…" : "Save Personal Details"}
              </button>
              {account.updated_at && (
                <small className="muted" style={{ display: "block", marginTop: "8px" }}>
                  Last updated: {new Date(account.updated_at).toLocaleString()}
                </small>
              )}
              {status && <p className={status.type}>{status.text}</p>}
            </form>
          )}
        </section>

        <section className="panel dashboard-block">
          <h2>Account Overview</h2>
          <div className="manage-list">
            <div className="manage-row">
              <div>
                <b>Registered Full Name</b>
                <small>{fullStudentName}</small>
              </div>
              <span className="status-badge upcoming">Verified</span>
            </div>
            <div className="manage-row">
              <div>
                <b>Admission Number</b>
                <small>{cleanAdmission}</small>
              </div>
              <span className="status-badge upcoming">DS Student</span>
            </div>
            <div className="manage-row">
              <div>
                <b>Profile Picture</b>
                <small>
                  {activePhotoUrl
                    ? "Active — visible on your dashboard"
                    : photoRecord?.status === "rejected"
                      ? "Removed by Admin — please re-upload"
                      : "No photo uploaded yet"}
                </small>
              </div>
              <span className={`status-badge ${activePhotoUrl ? "live" : "soon"}`}>
                {activePhotoUrl ? "Uploaded" : "Pending"}
              </span>
            </div>
            <div className="manage-row">
              <div>
                <b>Personal Bio</b>
                <small>{account.bio || "Add a short bio or your study interests on the left."}</small>
              </div>
            </div>
            {account.emergency_contact && (
              <div className="manage-row">
                <div>
                  <b>Emergency Contact</b>
                  <small>{account.emergency_contact}</small>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
