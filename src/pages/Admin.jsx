import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  clearUsageLogs,
  createAnnouncement,
  createAssignment,
  createExamAnnouncement,
  createLesson,
  createUnit,
  deleteStudentReview,
  deleteUsageLog,
  fetchFestiveSettings,
  getCachedFestiveSettings,
  getPushSubscriberCount,
  listAnnouncements,
  listApprovedStudents,
  listAssignments,
  listExamAnnouncements,
  listLessons,
  listAllProfilePhotos,
  listMaterials,
  listStudentReviews,
  listTimelinePosts,
  listUnits,
  listUsageLogs,
  markStudentReviewStatus,
  rejectStudentProfilePhoto,
  removeAnnouncement,
  removeAssignment,
  removeExamAnnouncement,
  removeLesson,
  removeMaterialItem,
  removeTimelinePost,
  removeUnit,
  runScheduledPushNow,
  testAdminPushBroadcast,
  updateAnnouncement,
  updateAssignment,
  updateExamAnnouncement,
  updateFestiveSettings,
  updateLesson,
  updateMaterialItem,
  updateUnit,
  uploadMaterialItem
} from "../services/portalApi";
import {
  HOLIDAY_SELECT_OPTIONS,
  HOLIDAY_THEMES,
  resolveActiveHoliday
} from "../utils/holidays";
import {
  getInstallAndAlertState,
  subscribeInstallAndAlertState
} from "../services/portalNotifications";
import { downloadTimetablePdf } from "../utils/timetablePdf";
import { downloadMaterialsCatalogPdf } from "../utils/materialsPdf";
import { buildAdminInsights } from "../utils/ecosystemInsights";
import { WEEKDAYS, getLocalDateString } from "../utils/validation";

const EMPTY_LESSON = {
  title: "",
  day_of_week: "Monday",
  lecturer: "",
  start_time: "",
  end_time: "",
  venue: "",
  description: ""
};
const EMPTY_ASSIGNMENT = {
  title: "",
  unit: "",
  lecturer: "",
  due_date: "",
  due_time: "",
  instructions: ""
};
const EMPTY_UNIT = { name: "", code: "", description: "" };
const EMPTY_MATERIAL = { title: "", unit_id: "", unit: "", description: "" };
const EMPTY_NOTICE = { title: "", body: "" };
const EMPTY_EXAM_NOTICE = {
  exam_type: "CAT",
  unit: "",
  title: "",
  exam_date: "",
  start_time: "",
  venue: "",
  notes: ""
};

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

export default function Admin() {
  const [lesson, setLesson] = useState(EMPTY_LESSON);
  const [editingLessonId, setEditingLessonId] = useState(null);
  const lessonFormRef = useRef(null);
  const [assignment, setAssignment] = useState(EMPTY_ASSIGNMENT);
  const [assignmentUnitCustom, setAssignmentUnitCustom] = useState(false);
  const [editingAssignmentItem, setEditingAssignmentItem] = useState(null);
  const assignmentFormRef = useRef(null);
  const [assignmentFile, setAssignmentFile] = useState(null);
  const [notice, setNotice] = useState(EMPTY_NOTICE);
  const [editingNoticeId, setEditingNoticeId] = useState(null);
  const noticeFormRef = useRef(null);
  const [examNotice, setExamNotice] = useState(EMPTY_EXAM_NOTICE);
  const [editingExamId, setEditingExamId] = useState(null);
  const examFormRef = useRef(null);
  const [unitForm, setUnitForm] = useState(EMPTY_UNIT);
  const [editingUnitId, setEditingUnitId] = useState(null);
  const unitFormRef = useRef(null);
  const [material, setMaterial] = useState(EMPTY_MATERIAL);
  const [editingMaterialItem, setEditingMaterialItem] = useState(null);
  const materialFormRef = useRef(null);
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState(null);
  const [usageStatus, setUsageStatus] = useState(null);
  const [pushTestStatus, setPushTestStatus] = useState(null);
  const [festiveSettings, setFestiveSettings] = useState(() => getCachedFestiveSettings());
  const [festiveStatus, setFestiveStatus] = useState(null);
  const [pwaState, setPwaState] = useState(() => getInstallAndAlertState());
  const [busy, setBusy] = useState("");

  const [lessons, setLessons] = useState([]);
  const [units, setUnits] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [notices, setNotices] = useState([]);
  const [examNotices, setExamNotices] = useState([]);
  const [timelinePosts, setTimelinePosts] = useState([]);
  const [profilePhotos, setProfilePhotos] = useState([]);
  const [photoModStatus, setPhotoModStatus] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [studentCount, setStudentCount] = useState(0);
  const [pushDevices, setPushDevices] = useState(0);
  const [usageLogs, setUsageLogs] = useState([]);

  async function loadAll({ preserveSuccess = false } = {}) {
    const [
      lessonsRes,
      unitsRes,
      assignmentsRes,
      materialsRes,
      noticesRes,
      examNoticesRes,
      timelineRes,
      reviewsRes,
      studentsRes,
      usageRes,
      pushRes,
      festiveRes,
      photosRes
    ] = await Promise.all([
      listLessons(),
      listUnits(),
      listAssignments(),
      listMaterials(),
      listAnnouncements(),
      listExamAnnouncements(),
      listTimelinePosts(),
      listStudentReviews(),
      listApprovedStudents(),
      listUsageLogs(),
      getPushSubscriberCount(),
      fetchFestiveSettings(),
      listAllProfilePhotos()
    ]);
    setLessons(lessonsRes.data || []);
    setUnits(unitsRes.data || []);
    setAssignments(assignmentsRes.data || []);
    setMaterials(materialsRes.data || []);
    setNotices(noticesRes.data || []);
    setExamNotices(examNoticesRes.data || []);
    setTimelinePosts(timelineRes.data || []);
    setReviews(reviewsRes.data || []);
    setStudentCount((studentsRes.data || []).length);
    setPushDevices(pushRes.data || 0);
    setUsageLogs(usageRes.data || []);
    if (festiveRes?.data) {
      setFestiveSettings(festiveRes.data);
    }
    setProfilePhotos(photosRes?.data || []);

    const firstError =
      lessonsRes.error ||
      unitsRes.error ||
      assignmentsRes.error ||
      materialsRes.error ||
      noticesRes.error ||
      examNoticesRes.error ||
      timelineRes.error ||
      reviewsRes.error ||
      studentsRes.error ||
      usageRes.error;
    if (firstError) {
      setStatus({ type: "error", text: firstError.message });
    } else if (!preserveSuccess) {
      setStatus(null);
    }
  }

  useEffect(() => {
    loadAll({ preserveSuccess: true });
    return subscribeInstallAndAlertState(setPwaState);
  }, []);

  async function handleTestPush() {
    setPushTestStatus(null);
    setBusy("push_test");
    const { data, error } = await testAdminPushBroadcast();
    setBusy("");
    if (error) {
      setPushTestStatus({
        type: "error",
        text: `Push failed: ${error.message}`
      });
    } else {
      setPushTestStatus({
        type: "success",
        text: `Sent to ${data?.sent || 0} device(s)${data?.failed ? `, failed: ${data.failed}` : ""}${data?.errors?.length ? ` (${data.errors.join("; ")})` : ""}.`
      });
    }
    await loadAll({ preserveSuccess: true });
  }

  async function saveFestiveControl(nextPartial) {
    const nextConfig = { ...festiveSettings, ...nextPartial };
    setFestiveSettings(nextConfig);
    setFestiveStatus(null);
    setBusy("festive");
    const { data, localOnly, error } = await updateFestiveSettings(nextConfig);
    setBusy("");
    if (error) {
      setFestiveStatus({ type: "error", text: error.message });
    } else {
      if (data) setFestiveSettings(data);
      const activePreview = resolveActiveHoliday(data || nextConfig, new Date());
      setFestiveStatus({
        type: "success",
        text: !nextConfig.enabled
          ? "Holiday visuals & festive greetings turned OFF across the portal."
          : `${activePreview?.label || "Holiday"} visuals turned ON${
              nextConfig.popupsEnabled ? " with playful pop-up jokes" : " (pop-ups muted)"
            }.${localOnly ? " Run the short SQL update to sync globally for all students." : ""}`
      });
    }
  }

  async function handleRunScheduledPush() {
    setPushTestStatus(null);
    setBusy("push_sched");
    const { data, error } = await runScheduledPushNow();
    setBusy("");
    if (error) {
      setPushTestStatus({
        type: "error",
        text: `Scheduled check failed: ${error.message}`
      });
    } else {
      setPushTestStatus({
        type: "success",
        text: `Scheduled check ran (${data?.checkedAtEat || "today"}): dispatched ${data?.dispatched || 0} upcoming reminder notification(s).`
      });
    }
  }

  async function saveLesson(e) {
    e.preventDefault();
    setStatus(null);
    if (lesson.end_time <= lesson.start_time) {
      return setStatus({ type: "error", text: "End time must be after start time." });
    }
    setBusy("lesson");
    const { error } = editingLessonId
      ? await updateLesson(editingLessonId, lesson)
      : await createLesson(lesson);
    setBusy("");
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({
        type: "success",
        text: editingLessonId ? "Timetable slot updated." : "Lesson published successfully."
      });
      setLesson(EMPTY_LESSON);
      setEditingLessonId(null);
      await loadAll({ preserveSuccess: true });
    }
  }

  function startEditLesson(item) {
    setEditingLessonId(item.id);
    setLesson({
      title: item.title || "",
      day_of_week: item.day_of_week || "Monday",
      lecturer: item.lecturer || "",
      start_time: (item.start_time || "").slice(0, 5),
      end_time: (item.end_time || "").slice(0, 5),
      venue: item.venue || "",
      description: item.description || ""
    });
    lessonFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEditLesson() {
    setEditingLessonId(null);
    setLesson(EMPTY_LESSON);
  }

  function getUnitLabel(u) {
    return u.code ? `${u.code} · ${u.name}` : u.name;
  }

  async function saveUnit(e) {
    e.preventDefault();
    setStatus(null);
    if (!unitForm.name.trim()) {
      return setStatus({ type: "error", text: "Enter a unit name first." });
    }
    setBusy("unit");
    const { data, error } = editingUnitId
      ? await updateUnit(editingUnitId, unitForm)
      : await createUnit(unitForm);
    setBusy("");
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      const created = Array.isArray(data) ? data[0] : data;
      setStatus({
        type: "success",
        text: editingUnitId
          ? `Unit "${unitForm.name.trim()}" updated.`
          : `Unit "${unitForm.name.trim()}" created.`
      });
      setEditingUnitId(null);
      setUnitForm(EMPTY_UNIT);
      if (created?.id) {
        setMaterial((prev) => ({ ...prev, unit_id: created.id, unit: created.name }));
      }
      await loadAll({ preserveSuccess: true });
    }
  }

  function startEditUnit(unitItem) {
    setEditingUnitId(unitItem.id);
    setUnitForm({
      name: unitItem.name || "",
      code: unitItem.code || "",
      description: unitItem.description || ""
    });
    unitFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEditUnit() {
    setEditingUnitId(null);
    setUnitForm(EMPTY_UNIT);
  }

  async function handleDeleteUnit(unitItem) {
    if (!confirm(`Delete unit "${unitItem.name}"? Existing materials will stay under General.`)) return;
    const { error } = await removeUnit(unitItem.id);
    if (error) setStatus({ type: "error", text: error.message });
    else {
      setStatus({ type: "success", text: `Unit "${unitItem.name}" deleted.` });
      await loadAll({ preserveSuccess: true });
    }
  }

  function selectUnitForUpload(unitItem) {
    setMaterial((prev) => ({
      ...prev,
      unit_id: unitItem.id,
      unit: unitItem.name
    }));
    materialFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function startEditMaterial(item) {
    const matchedUnit = units.find(
      (u) =>
        u.id === item.unit_id ||
        u.name.trim().toLowerCase() === (item.unit || "").trim().toLowerCase()
    );
    setEditingMaterialItem(item);
    setMaterial({
      title: item.title || "",
      unit_id: matchedUnit ? matchedUnit.id : "",
      unit: matchedUnit ? matchedUnit.name : item.unit || "",
      description: item.description || ""
    });
    setFile(null);
    materialFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEditMaterial() {
    setEditingMaterialItem(null);
    setMaterial(EMPTY_MATERIAL);
    setFile(null);
  }

  async function saveMaterial(e) {
    e.preventDefault();
    setStatus(null);
    if (!editingMaterialItem && !file) {
      return setStatus({ type: "error", text: "Choose a file first." });
    }

    const selectedUnit = units.find((u) => u.id === material.unit_id);
    const payload = {
      ...material,
      unit: selectedUnit ? selectedUnit.name : material.unit
    };

    setBusy("material");
    const { error } = editingMaterialItem
      ? await updateMaterialItem(editingMaterialItem, payload, file)
      : await uploadMaterialItem(payload, file);
    setBusy("");

    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({
        type: "success",
        text: editingMaterialItem
          ? file
            ? "Material details updated and new file uploaded."
            : "Material details updated."
          : "Material uploaded and published."
      });
      setEditingMaterialItem(null);
      setMaterial((prev) => ({ ...EMPTY_MATERIAL, unit_id: prev.unit_id, unit: prev.unit }));
      setFile(null);
      e.target.reset();
      await loadAll({ preserveSuccess: true });
    }
  }

  async function saveNotice(e) {
    e.preventDefault();
    setStatus(null);
    setBusy("notice");
    const { error } = editingNoticeId
      ? await updateAnnouncement(editingNoticeId, notice)
      : await createAnnouncement(notice);
    setBusy("");
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({
        type: "success",
        text: editingNoticeId ? "Announcement updated." : "Announcement published."
      });
      setEditingNoticeId(null);
      setNotice(EMPTY_NOTICE);
      await loadAll({ preserveSuccess: true });
    }
  }

  function startEditNotice(item) {
    setEditingNoticeId(item.id);
    setNotice({
      title: item.title || "",
      body: item.body || ""
    });
    noticeFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEditNotice() {
    setEditingNoticeId(null);
    setNotice(EMPTY_NOTICE);
  }

  async function saveExamNotice(e) {
    e.preventDefault();
    setStatus(null);
    setBusy("exam_notice");
    const { error } = editingExamId
      ? await updateExamAnnouncement(editingExamId, examNotice)
      : await createExamAnnouncement(examNotice);
    setBusy("");
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({
        type: "success",
        text: editingExamId
          ? `${examNotice.exam_type} announcement updated.`
          : `${examNotice.exam_type} special announcement published to Dashboard.`
      });
      setEditingExamId(null);
      setExamNotice(EMPTY_EXAM_NOTICE);
      await loadAll({ preserveSuccess: true });
    }
  }

  function startEditExam(item) {
    setEditingExamId(item.id);
    setExamNotice({
      exam_type: item.exam_type || "CAT",
      unit: item.unit || "",
      title: item.title || "",
      exam_date: item.exam_date || "",
      start_time: String(item.start_time || "").slice(0, 5),
      venue: item.venue || "",
      notes: item.notes || ""
    });
    examFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEditExam() {
    setEditingExamId(null);
    setExamNotice(EMPTY_EXAM_NOTICE);
  }

  async function deleteExamNotice(id) {
    if (!confirm("Delete this CAT / Exam announcement?")) return;
    const { error } = await removeExamAnnouncement(id);
    if (error) setStatus({ type: "error", text: error.message });
    else {
      setStatus({ type: "success", text: "CAT / Exam announcement deleted." });
      await loadAll({ preserveSuccess: true });
    }
  }

  async function deleteTimelinePostItem(post) {
    if (!confirm("Delete this Group Timeline post?")) return;
    const { error } = await removeTimelinePost(post);
    if (error) setStatus({ type: "error", text: error.message });
    else {
      setStatus({ type: "success", text: "Timeline post deleted." });
      await loadAll({ preserveSuccess: true });
    }
  }

  async function saveAssignment(e) {
    e.preventDefault();
    setStatus(null);
    setBusy("assignment");
    const { error } = editingAssignmentItem
      ? await updateAssignment(editingAssignmentItem, assignment, assignmentFile)
      : await createAssignment(assignment, assignmentFile);
    setBusy("");
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({
        type: "success",
        text: editingAssignmentItem ? "Assignment updated." : "Assignment reminder posted."
      });
      setEditingAssignmentItem(null);
      setAssignment(EMPTY_ASSIGNMENT);
      setAssignmentUnitCustom(false);
      setAssignmentFile(null);
      e.target.reset();
      await loadAll({ preserveSuccess: true });
    }
  }

  function startEditAssignment(item) {
    const unitLabels = new Set(units.map((u) => getUnitLabel(u)));
    const hasCustomUnit = Boolean(item.unit && !unitLabels.has(item.unit));
    setEditingAssignmentItem(item);
    setAssignmentUnitCustom(hasCustomUnit);
    setAssignment({
      title: item.title || "",
      unit: item.unit || "",
      lecturer: item.lecturer || "",
      due_date: item.due_date || "",
      due_time: String(item.due_time || "").slice(0, 5),
      instructions: item.instructions || ""
    });
    setAssignmentFile(null);
    assignmentFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEditAssignment() {
    setEditingAssignmentItem(null);
    setAssignment(EMPTY_ASSIGNMENT);
    setAssignmentUnitCustom(false);
    setAssignmentFile(null);
  }

  async function deleteAssignment(item) {
    if (!confirm(`Delete assignment "${item.title}"?`)) return;
    const { error } = await removeAssignment(item);
    if (error) return setStatus({ type: "error", text: error.message });
    setStatus({ type: "success", text: "Assignment deleted." });
    await loadAll({ preserveSuccess: true });
  }

  async function deleteLesson(id) {
    if (!confirm("Delete this lesson from the timetable?")) return;
    const { error } = await removeLesson(id);
    if (error) setStatus({ type: "error", text: error.message });
    else {
      setStatus({ type: "success", text: "Lesson deleted." });
      await loadAll({ preserveSuccess: true });
    }
  }

  async function deleteMaterial(item) {
    if (!confirm(`Delete "${item.title}" and its file?`)) return;
    const { error } = await removeMaterialItem(item);
    if (error) return setStatus({ type: "error", text: error.message });
    setStatus({ type: "success", text: "Material deleted." });
    await loadAll({ preserveSuccess: true });
  }

  async function deleteNotice(id) {
    if (!confirm("Delete this announcement?")) return;
    const { error } = await removeAnnouncement(id);
    if (error) setStatus({ type: "error", text: error.message });
    else {
      setStatus({ type: "success", text: "Announcement deleted." });
      await loadAll({ preserveSuccess: true });
    }
  }

  async function handleClearLogs() {
    if (usageLogs.length === 0) return;
    if (!confirm("Delete all login and download usage logs?")) return;
    setUsageStatus(null);
    const { error } = await clearUsageLogs(usageLogs.map((u) => u.id));
    if (error) {
      setUsageStatus({ type: "error", text: error.message });
      setStatus({ type: "error", text: error.message });
    } else {
      setUsageLogs([]);
      const msg = "All login and usage logs deleted.";
      setUsageStatus({ type: "success", text: msg });
      setStatus({ type: "success", text: msg });
      await loadAll({ preserveSuccess: true });
    }
  }

  async function handleDeleteSingleLog(id) {
    const { error } = await deleteUsageLog(id);
    if (error) setStatus({ type: "error", text: error.message });
    else {
      setStatus({ type: "success", text: "Log entry deleted." });
      await loadAll({ preserveSuccess: true });
    }
  }

  async function toggleReviewStatus(review) {
    const next = review.status === "reviewed" ? "new" : "reviewed";
    const { error } = await markStudentReviewStatus(review.id, next);
    if (error) setStatus({ type: "error", text: error.message });
    else await loadAll({ preserveSuccess: true });
  }

  async function handleDeleteReview(id) {
    if (!confirm("Delete this student review / request?")) return;
    const { error } = await deleteStudentReview(id);
    if (error) setStatus({ type: "error", text: error.message });
    else {
      setStatus({ type: "success", text: "Review deleted." });
      await loadAll({ preserveSuccess: true });
    }
  }

  async function downloadUsageCsv() {
    if (usageLogs.length === 0) {
      const msg = "No usage records available to download yet.";
      setUsageStatus({ type: "error", text: msg });
      return setStatus({ type: "error", text: msg });
    }
    setStatus(null);
    setUsageStatus(null);
    const exportedIds = usageLogs.map((u) => u.id);
    const headers = ["Timestamp", "First Name", "Admission Number", "Role", "Event", "Details"];
    const rows = usageLogs.map((u) => [
      new Date(u.created_at).toISOString(),
      u.first_name || "",
      u.admission_number,
      u.role,
      u.event_type,
      u.details || ""
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dekut-ds-portal-usage-${getLocalDateString()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setBusy("usage_export");
    const { error } = await clearUsageLogs(exportedIds);
    setBusy("");
    if (error) {
      const msg = `Usage CSV downloaded, but failed to clear old records: ${error.message}`;
      setUsageStatus({ type: "error", text: msg });
      setStatus({ type: "error", text: msg });
    } else {
      setUsageLogs([]);
      const msg = "Usage CSV downloaded and all recorded logs have been cleared for fresh tracking.";
      setUsageStatus({ type: "success", text: msg });
      setStatus({ type: "success", text: msg });
      await loadAll({ preserveSuccess: true });
    }
  }

  async function handleRefuteProfilePhoto(photoItem) {
    const customReason = window.prompt(
      `Remove ${photoItem.full_name || photoItem.admission_number}'s profile photo? Enter a reason to alert the student:`,
      "Improper or irrelevant profile photo — please upload a clear personal photo."
    );
    if (customReason === null) return;
    setPhotoModStatus(null);
    setBusy(`photo_${photoItem.admission_number}`);
    const { error } = await rejectStudentProfilePhoto(photoItem, customReason);
    setBusy("");
    if (error) {
      setPhotoModStatus({ type: "error", text: error.message });
    } else {
      setPhotoModStatus({
        type: "success",
        text: `Removed ${photoItem.admission_number}'s profile photo and alerted the student to upload a new one.`
      });
      await loadAll({ preserveSuccess: true });
    }
  }

  return (
    <main className="page">
      <header className="page-head">
        <p className="eyebrow">PORTAL CONTROL CENTRE</p>
        <h1>Administrator dashboard</h1>
        <p className="muted">
          Manage weekly timetable slots, course units, materials, assignments, class notices, and student reviews.
        </p>
      </header>

      <div className="stats-row">
        <div className="stat-card">
          <span>Weekly Classes</span>
          <strong>{lessons.length}</strong>
        </div>
        <div className="stat-card">
          <span>Materials & Assignments</span>
          <strong>{materials.length + assignments.length}</strong>
        </div>
        <a className="stat-card interactive" href="#student-reviews">
          <span>Student Reviews</span>
          <strong>{reviews.length}</strong>
        </a>
        <Link className="stat-card interactive" to="/students">
          <span>Approved Students →</span>
          <strong>{studentCount}</strong>
        </Link>
        <div className="stat-card">
          <span>Push Alert Devices</span>
          <strong>{pushDevices}</strong>
        </div>
      </div>

      {status && <p className={status.type}>{status.text}</p>}

      <section className="panel table-panel" style={{ marginTop: "16px" }}>
        <div className="panel-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: "4px" }}>
              PORTAL CELEBRATIONS &amp; KENYA HOLIDAYS
            </p>
            <h2>Holiday Visuals &amp; Pop-up Jokes Control</h2>
            <small className="muted">
              Toggle festive visuals ON or OFF, switch between Christmas, New Year, Valentine&apos;s Day, Easter, Madaraka Day, Mashujaa Day, Jamhuri Day, Labour Day &amp; Eid, and control playful pop-ups.
            </small>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className={`button small ${festiveSettings.enabled ? "" : "button-outline"}`}
              disabled={busy === "festive"}
              onClick={() => saveFestiveControl({ enabled: !festiveSettings.enabled })}
            >
              {festiveSettings.enabled ? "✨ Effects: ON (Click to Turn OFF)" : "Effects: OFF (Click to Turn ON)"}
            </button>
            <button
              type="button"
              className={`button small ${festiveSettings.popupsEnabled ? "button-outline" : "button-outline"}`}
              disabled={busy === "festive" || !festiveSettings.enabled}
              onClick={() => saveFestiveControl({ popupsEnabled: !festiveSettings.popupsEnabled })}
            >
              {festiveSettings.popupsEnabled ? "😂 Pop-up Jokes: ON" : "Pop-up Jokes: OFF"}
            </button>
          </div>
        </div>

        <div className="holiday-admin-row">
          <div style={{ flex: "1 1 260px" }}>
            <label htmlFor="holiday-picker" style={{ marginTop: "8px" }}>
              Select active holiday theme
            </label>
            <select
              id="holiday-picker"
              value={festiveSettings.holidayKey}
              disabled={busy === "festive"}
              onChange={(e) =>
                saveFestiveControl({ holidayKey: e.target.value, enabled: true })
              }
            >
              {HOLIDAY_SELECT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="holiday-quick-pills" aria-label="Quick holiday toggles">
            {HOLIDAY_SELECT_OPTIONS.filter((opt) => opt.id !== "auto").map((opt) => {
              const info = HOLIDAY_THEMES[opt.id];
              const isSelected = festiveSettings.enabled && festiveSettings.holidayKey === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`pill ${isSelected ? "active" : ""}`}
                  disabled={busy === "festive"}
                  onClick={() => saveFestiveControl({ enabled: true, holidayKey: opt.id })}
                >
                  {info?.emoji} {info?.label}
                </button>
              );
            })}
          </div>
        </div>

        {festiveStatus && (
          <p className={festiveStatus.type} style={{ marginTop: "10px", marginBottom: 0 }}>
            {festiveStatus.text}
          </p>
        )}
      </section>

      {(() => {
        const insights = buildAdminInsights({
          usageLogs,
          materials,
          assignments,
          examAnnouncements: examNotices,
          lessons,
          reviews,
          approvedStudentCount: studentCount
        });
        return (
          <section className="panel table-panel" style={{ marginTop: "16px" }}>
            <div className="panel-title">
              <div>
                <p className="eyebrow" style={{ marginBottom: "4px" }}>
                  AGGREGATED ADMINISTRATIVE INSIGHTS
                </p>
                <h2>Cohort Engagement, Clash Alerts &amp; Review Themes</h2>
                <small className="muted">
                  Privacy-conscious summary of adoption, downloads, recurring student feedback topics, and schedule overlaps.
                </small>
              </div>
              <span className="status-badge live">
                {insights.adoptionRate}% Active ({insights.activeUsersCount}/{studentCount})
              </span>
            </div>

            {insights.clashes.allClashes.length > 0 && (
              <div className="clash-alert-box" role="alert" style={{ marginTop: "10px" }}>
                <strong>⚠ Schedule Overlaps Found ({insights.clashes.allClashes.length}):</strong>{" "}
                {insights.clashes.allClashes[0].summary}
              </div>
            )}

            <div className="two-inputs" style={{ marginTop: "12px" }}>
              <div className="insight-card-box">
                <h3>Recurring Student Review Themes</h3>
                {insights.feedbackThemes.length === 0 ? (
                  <p className="muted">No student feedback submitted yet.</p>
                ) : (
                  <ul className="insight-list">
                    {insights.feedbackThemes.map((tItem) => (
                      <li key={tItem.theme}>
                        <span>{tItem.theme}</span>
                        <strong>{tItem.count}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="insight-card-box">
                <h3>Most Downloaded Materials</h3>
                {insights.topDownloads.length === 0 ? (
                  <p className="muted">No download records in current log window yet.</p>
                ) : (
                  <ul className="insight-list">
                    {insights.topDownloads.map((dl) => (
                      <li key={dl.name}>
                        <span>{dl.name}</span>
                        <strong>{dl.count}×</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        );
      })()}

      <section className="panel table-panel" style={{ marginTop: "16px" }}>
        <div className="panel-title">
          <div>
            <h2>Closed-app phone push notifications</h2>
            <small className="muted">
              VAPID Public Key:{" "}
              <strong>{pwaState.webPushConfigured ? "Configured ✓" : "Missing VITE_WEB_PUSH_PUBLIC_KEY ✕"}</strong>
              {" · "}Subscribed devices: <strong>{pushDevices}</strong>
            </small>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="button small"
              disabled={busy === "push_test"}
              onClick={handleTestPush}
            >
              {busy === "push_test" ? "Sending…" : "Send Test Closed-App Push"}
            </button>
            <button
              type="button"
              className="button button-outline small"
              disabled={busy === "push_sched"}
              onClick={handleRunScheduledPush}
            >
              {busy === "push_sched" ? "Checking…" : "Run Scheduled Check"}
            </button>
          </div>
        </div>
        {!pwaState.webPushConfigured && (
          <p className="error" style={{ marginTop: "8px", marginBottom: 0 }}>
            Phones only receive notifications while the app is open until <code>VITE_WEB_PUSH_PUBLIC_KEY</code> is added in Cloudflare Pages / <code>.env</code> and <code>send-push</code> is deployed on Supabase.
          </p>
        )}
        {pushTestStatus && (
          <p className={pushTestStatus.type} style={{ marginTop: "8px", marginBottom: 0 }}>
            {pushTestStatus.text}
          </p>
        )}
      </section>

      <section id="student-reviews" className="panel table-panel" style={{ marginTop: "16px" }}>
        <div className="panel-title">
          <div>
            <h2>
              Student reviews & change requests ({reviews.length})
              {reviews.some((r) => r.status === "new") && (
                <span className="status-badge live" style={{ marginLeft: "10px" }}>
                  {reviews.filter((r) => r.status === "new").length} New
                </span>
              )}
            </h2>
            <small className="muted">
              Messages submitted by students about reviews and requested changes.
            </small>
          </div>
          <button
            type="button"
            className="button button-outline small"
            onClick={() => loadAll()}
          >
            Refresh
          </button>
        </div>
        {reviews.length === 0 ? (
          <p className="muted">No student reviews or change requests yet.</p>
        ) : (
          <div className="manage-list">
            {reviews.map((r) => (
              <div className="manage-row" key={r.id}>
                <div>
                  <b>
                    [{r.category}] {r.subject}
                  </b>
                  <small>
                    From <strong>{r.admission_number}</strong> ·{" "}
                    {new Date(r.created_at).toLocaleString()} ·{" "}
                    <span className={`status-badge ${r.status === "new" ? "live" : "past"}`}>
                      {r.status === "new" ? "New" : "Reviewed"}
                    </span>
                  </small>
                  <p style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>{r.message}</p>
                </div>
                <div className="topbar-actions">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => toggleReviewStatus(r)}
                  >
                    {r.status === "reviewed" ? "Mark new" : "Mark reviewed"}
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => handleDeleteReview(r.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="admin-grid">
        <section className="panel" ref={lessonFormRef}>
          <h2>{editingLessonId ? "Edit timetable slot" : "Add weekly timetable slot (Mon–Fri)"}</h2>
          <form onSubmit={saveLesson}>
            <label>Day of week</label>
            <select
              value={lesson.day_of_week}
              onChange={(e) => setLesson({ ...lesson, day_of_week: e.target.value })}
            >
              {WEEKDAYS.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
            <label>Quick-pick registered unit (optional — fills lesson title)</label>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  setLesson({ ...lesson, title: e.target.value });
                }
              }}
            >
              <option value="">-- Choose a unit to fill title --</option>
              {units.map((u) => {
                const label = getUnitLabel(u);
                async function handleRefuteProfilePhoto(photoItem) {
    const customReason = window.prompt(
      `Remove ${photoItem.full_name || photoItem.admission_number}'s profile photo? Enter a reason to alert the student:`,
      "Improper or irrelevant profile photo — please upload a clear personal photo."
    );
    if (customReason === null) return;
    setPhotoModStatus(null);
    setBusy(`photo_${photoItem.admission_number}`);
    const { error } = await rejectStudentProfilePhoto(photoItem, customReason);
    setBusy("");
    if (error) {
      setPhotoModStatus({ type: "error", text: error.message });
    } else {
      setPhotoModStatus({
        type: "success",
        text: `Removed ${photoItem.admission_number}'s profile photo and alerted the student to upload a new one.`
      });
      await loadAll({ preserveSuccess: true });
    }
  }

  return (
                  <option key={u.id} value={label}>
                    {label}
                  </option>
                );
              })}
            </select>
            <label>Lesson / unit title</label>
            <input
              required
              value={lesson.title}
              onChange={(e) => setLesson({ ...lesson, title: e.target.value })}
              placeholder="e.g. CDS 2201 · Machine Learning"
            />
            <label>Lecturer</label>
            <input
              required
              value={lesson.lecturer}
              onChange={(e) => setLesson({ ...lesson, lecturer: e.target.value })}
              placeholder="e.g. Dr. Grace Wanjiku"
            />
            <div className="two-inputs">
              <div>
                <label>Start time</label>
                <input
                  type="time"
                  required
                  value={lesson.start_time}
                  onChange={(e) => setLesson({ ...lesson, start_time: e.target.value })}
                />
              </div>
              <div>
                <label>End time</label>
                <input
                  type="time"
                  required
                  value={lesson.end_time}
                  onChange={(e) => setLesson({ ...lesson, end_time: e.target.value })}
                />
              </div>
            </div>
            <label>Venue</label>
            <input
              value={lesson.venue}
              onChange={(e) => setLesson({ ...lesson, venue: e.target.value })}
              placeholder="e.g. Resource Centre Lab 2 / Online"
            />
            <label>Additional details</label>
            <textarea
              value={lesson.description}
              onChange={(e) => setLesson({ ...lesson, description: e.target.value })}
            />
            <div className="topbar-actions" style={{ justifyContent: "flex-start" }}>
              <button className="button" disabled={busy === "lesson"}>
                {busy === "lesson"
                  ? "Saving…"
                  : editingLessonId
                    ? "Save changes"
                    : "Add to weekly timetable"}
              </button>
              {editingLessonId && (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={cancelEditLesson}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel" ref={assignmentFormRef}>
          <h2>{editingAssignmentItem ? "Edit assignment reminder" : "Post assignment reminder"}</h2>
          <form onSubmit={saveAssignment}>
            <label>Assignment title</label>
            <input
              required
              value={assignment.title}
              onChange={(e) => setAssignment({ ...assignment, title: e.target.value })}
              placeholder="e.g. CAT 1 Regression Problem Set"
            />
            <div className="two-inputs">
              <div>
                <label>Unit / course</label>
                <select
                  value={assignmentUnitCustom ? "__CUSTOM__" : assignment.unit}
                  onChange={(e) => {
                    if (e.target.value === "__CUSTOM__") {
                      setAssignmentUnitCustom(true);
                      setAssignment({ ...assignment, unit: "" });
                    } else {
                      setAssignmentUnitCustom(false);
                      setAssignment({ ...assignment, unit: e.target.value });
                    }
                  }}
                >
                  <option value="">General / No specific unit</option>
                  {units.map((u) => {
                    const label = getUnitLabel(u);
                    async function handleRefuteProfilePhoto(photoItem) {
    const customReason = window.prompt(
      `Remove ${photoItem.full_name || photoItem.admission_number}'s profile photo? Enter a reason to alert the student:`,
      "Improper or irrelevant profile photo — please upload a clear personal photo."
    );
    if (customReason === null) return;
    setPhotoModStatus(null);
    setBusy(`photo_${photoItem.admission_number}`);
    const { error } = await rejectStudentProfilePhoto(photoItem, customReason);
    setBusy("");
    if (error) {
      setPhotoModStatus({ type: "error", text: error.message });
    } else {
      setPhotoModStatus({
        type: "success",
        text: `Removed ${photoItem.admission_number}'s profile photo and alerted the student to upload a new one.`
      });
      await loadAll({ preserveSuccess: true });
    }
  }

  return (
                      <option key={u.id} value={label}>
                        {label}
                      </option>
                    );
                  })}
                  <option value="__CUSTOM__">+ Type custom unit name...</option>
                </select>
                {assignmentUnitCustom && (
                  <input
                    style={{ marginTop: "6px" }}
                    value={assignment.unit}
                    onChange={(e) => setAssignment({ ...assignment, unit: e.target.value })}
                    placeholder="e.g. CDS 2104 · Statistical Learning"
                  />
                )}
              </div>
              <div>
                <label>Lecturer (optional)</label>
                <input
                  value={assignment.lecturer}
                  onChange={(e) => setAssignment({ ...assignment, lecturer: e.target.value })}
                  placeholder="e.g. Dr. Grace Wanjiku"
                />
              </div>
            </div>
            <div className="two-inputs">
              <div>
                <label>Due date</label>
                <input
                  type="date"
                  required
                  value={assignment.due_date}
                  onChange={(e) => setAssignment({ ...assignment, due_date: e.target.value })}
                />
              </div>
              <div>
                <label>Due time (optional)</label>
                <input
                  type="time"
                  value={assignment.due_time}
                  onChange={(e) => setAssignment({ ...assignment, due_time: e.target.value })}
                />
              </div>
            </div>
            <label>Instructions / reminder</label>
            <textarea
              rows="3"
              value={assignment.instructions}
              onChange={(e) => setAssignment({ ...assignment, instructions: e.target.value })}
              placeholder="Explain what to submit and where..."
            />
            <label>
              {editingAssignmentItem
                ? "Replace attachment (optional — leave empty to keep current)"
                : "Attach assignment photo or PDF (optional)"}
            </label>
            {editingAssignmentItem?.file_name && (
              <small className="muted" style={{ display: "block", marginBottom: "6px" }}>
                Current file: <strong>{editingAssignmentItem.file_name}</strong>
              </small>
            )}
            <input
              type="file"
              accept="image/*,.pdf,application/pdf"
              onChange={(e) => setAssignmentFile(e.target.files?.[0] || null)}
            />
            {assignmentFile && (
              <small className="muted" style={{ display: "block", marginBottom: "8px" }}>
                Attached: <strong>{assignmentFile.name}</strong> ({formatFileSize(assignmentFile.size)})
              </small>
            )}
            <div className="topbar-actions" style={{ justifyContent: "flex-start" }}>
              <button className="button" disabled={busy === "assignment"}>
                {busy === "assignment"
                  ? "Saving…"
                  : editingAssignmentItem
                    ? "Save changes"
                    : "Post assignment reminder"}
              </button>
              {editingAssignmentItem && (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={cancelEditAssignment}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel" ref={unitFormRef}>
          <h2>{editingUnitId ? "Edit course unit" : "Create a course unit"}</h2>
          <form onSubmit={saveUnit}>
            <label>Unit name</label>
            <input
              required
              value={unitForm.name}
              onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
              placeholder="e.g. Intro to Data Science"
            />
            <label>Unit code (optional)</label>
            <input
              value={unitForm.code}
              onChange={(e) => setUnitForm({ ...unitForm, code: e.target.value })}
              placeholder="e.g. CDS 2101"
            />
            <label>Description (optional)</label>
            <textarea
              rows="3"
              value={unitForm.description}
              onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })}
              placeholder="Brief overview of what students will find in this unit..."
            />
            <div className="topbar-actions" style={{ justifyContent: "flex-start" }}>
              <button className="button" disabled={busy === "unit"}>
                {busy === "unit"
                  ? "Saving…"
                  : editingUnitId
                    ? "Save unit changes"
                    : "Create unit"}
              </button>
              {editingUnitId && (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={cancelEditUnit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel" ref={materialFormRef}>
          <h2>{editingMaterialItem ? "Edit course material" : "Upload course material"}</h2>
          <form onSubmit={saveMaterial}>
            <label>Course unit</label>
            <select
              value={material.unit_id}
              onChange={(e) => {
                const chosen = units.find((u) => u.id === e.target.value);
                setMaterial({
                  ...material,
                  unit_id: e.target.value,
                  unit: chosen ? chosen.name : ""
                });
              }}
            >
              <option value="">General (no specific unit)</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code ? `${u.code} · ` : ""}
                  {u.name}
                </option>
              ))}
            </select>
            <label>Material title</label>
            <input
              required
              value={material.title}
              onChange={(e) => setMaterial({ ...material, title: e.target.value })}
              placeholder="e.g. Week 1 Introduction Slides"
            />
            <label>Description</label>
            <textarea
              value={material.description}
              onChange={(e) => setMaterial({ ...material, description: e.target.value })}
            />
            <label>
              {editingMaterialItem
                ? "Replace file (optional — leave empty to keep current file)"
                : "Attach file (PDF, DOCX, PPTX, IPYNB, CSV, ZIP)"}
            </label>
            {editingMaterialItem && (
              <small className="muted" style={{ display: "block" }}>
                Current file: <strong>{editingMaterialItem.file_name}</strong>
              </small>
            )}
            <label
              className={`dropzone ${dragOver ? "dragover" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) setFile(dropped);
              }}
            >
              <input
                type="file"
                className="sr-file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {file ? (
                <span>
                  <strong>{file.name}</strong> ({formatFileSize(file.size)})
                </span>
              ) : (
                <span>
                  {editingMaterialItem
                    ? "Drop a new file here or click to replace"
                    : "Drop a file here or click to browse"}
                </span>
              )}
            </label>
            <div className="topbar-actions" style={{ justifyContent: "flex-start" }}>
              <button className="button" disabled={busy === "material"}>
                {busy === "material"
                  ? "Saving…"
                  : editingMaterialItem
                    ? file
                      ? "Save & re-upload"
                      : "Save changes"
                    : "Upload and publish"}
              </button>
              {editingMaterialItem && (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={cancelEditMaterial}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel admin-panel-wide" ref={noticeFormRef}>
          <h2>{editingNoticeId ? "Edit class change / announcement" : "Post class change / announcement"}</h2>
          <form onSubmit={saveNotice}>
            <label>Tag a unit (optional — prepends unit to title)</label>
            <select
              value=""
              onChange={(e) => {
                if (!e.target.value) return;
                setNotice((prev) => ({
                  ...prev,
                  title: prev.title.includes(e.target.value)
                    ? prev.title
                    : `${e.target.value}: ${prev.title}`.replace(/:\s*$/, " — ")
                }));
              }}
            >
              <option value="">-- Choose a unit (optional) --</option>
              {units.map((u) => {
                const label = getUnitLabel(u);
                async function handleRefuteProfilePhoto(photoItem) {
    const customReason = window.prompt(
      `Remove ${photoItem.full_name || photoItem.admission_number}'s profile photo? Enter a reason to alert the student:`,
      "Improper or irrelevant profile photo — please upload a clear personal photo."
    );
    if (customReason === null) return;
    setPhotoModStatus(null);
    setBusy(`photo_${photoItem.admission_number}`);
    const { error } = await rejectStudentProfilePhoto(photoItem, customReason);
    setBusy("");
    if (error) {
      setPhotoModStatus({ type: "error", text: error.message });
    } else {
      setPhotoModStatus({
        type: "success",
        text: `Removed ${photoItem.admission_number}'s profile photo and alerted the student to upload a new one.`
      });
      await loadAll({ preserveSuccess: true });
    }
  }

  return (
                  <option key={u.id} value={label}>
                    {label}
                  </option>
                );
              })}
            </select>
            <label>Announcement title</label>
            <input
              required
              value={notice.title}
              onChange={(e) => setNotice({ ...notice, title: e.target.value })}
              placeholder="e.g. Monday CDS 2104 moved to Lab 1"
            />
            <label>Message</label>
            <textarea
              required
              rows="5"
              value={notice.body}
              onChange={(e) => setNotice({ ...notice, body: e.target.value })}
              placeholder="Share rescheduled times, room changes, or class cancellations..."
            />
            <div className="topbar-actions" style={{ justifyContent: "flex-start" }}>
              <button className="button" disabled={busy === "notice"}>
                {busy === "notice"
                  ? "Saving…"
                  : editingNoticeId
                    ? "Save announcement changes"
                    : "Publish announcement"}
              </button>
              {editingNoticeId && (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={cancelEditNotice}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel admin-panel-wide" ref={examFormRef}>
          <h2>{editingExamId ? "Edit CAT / Exam announcement" : "Post CAT / Exam special announcement"}</h2>
          <p className="muted" style={{ marginTop: "-6px", marginBottom: "12px", fontSize: "0.86rem" }}>
            Appears exclusively in the CATs &amp; Exams block on the student dashboard and sends early arrival reminders before start time.
          </p>
          <form onSubmit={saveExamNotice}>
            <div className="two-inputs">
              <div>
                <label>Assessment type</label>
                <select
                  value={examNotice.exam_type}
                  onChange={(e) => setExamNotice({ ...examNotice, exam_type: e.target.value })}
                >
                  <option value="CAT">CAT</option>
                  <option value="EXAM">EXAM</option>
                </select>
              </div>
              <div>
                <label>Course unit</label>
                <select
                  value={examNotice.unit}
                  onChange={(e) => setExamNotice({ ...examNotice, unit: e.target.value })}
                >
                  <option value="">General / No specific unit</option>
                  {examNotice.unit &&
                    !units.some((u) => getUnitLabel(u) === examNotice.unit) && (
                      <option value={examNotice.unit}>{examNotice.unit}</option>
                    )}
                  {units.map((u) => {
                    const label = getUnitLabel(u);
                    async function handleRefuteProfilePhoto(photoItem) {
    const customReason = window.prompt(
      `Remove ${photoItem.full_name || photoItem.admission_number}'s profile photo? Enter a reason to alert the student:`,
      "Improper or irrelevant profile photo — please upload a clear personal photo."
    );
    if (customReason === null) return;
    setPhotoModStatus(null);
    setBusy(`photo_${photoItem.admission_number}`);
    const { error } = await rejectStudentProfilePhoto(photoItem, customReason);
    setBusy("");
    if (error) {
      setPhotoModStatus({ type: "error", text: error.message });
    } else {
      setPhotoModStatus({
        type: "success",
        text: `Removed ${photoItem.admission_number}'s profile photo and alerted the student to upload a new one.`
      });
      await loadAll({ preserveSuccess: true });
    }
  }

  return (
                      <option key={u.id} value={label}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
            <label>CAT / Exam title</label>
            <input
              required
              value={examNotice.title}
              onChange={(e) => setExamNotice({ ...examNotice, title: e.target.value })}
              placeholder="e.g. CAT 1 Written Sit-In / Main Semester Exam"
            />
            <div className="two-inputs">
              <div>
                <label>Date</label>
                <input
                  type="date"
                  required
                  value={examNotice.exam_date}
                  onChange={(e) => setExamNotice({ ...examNotice, exam_date: e.target.value })}
                />
              </div>
              <div>
                <label>Start time</label>
                <input
                  type="time"
                  required
                  value={examNotice.start_time}
                  onChange={(e) => setExamNotice({ ...examNotice, start_time: e.target.value })}
                />
              </div>
            </div>
            <label>Venue / Room (optional)</label>
            <input
              value={examNotice.venue}
              onChange={(e) => setExamNotice({ ...examNotice, venue: e.target.value })}
              placeholder="e.g. Main Hall / Resource Centre Lab 2"
            />
            <label>Special instructions (optional)</label>
            <textarea
              rows="3"
              value={examNotice.notes}
              onChange={(e) => setExamNotice({ ...examNotice, notes: e.target.value })}
              placeholder="e.g. Carry student ID & scientific calculator. Arrive 20 minutes early."
            />
            <div className="topbar-actions" style={{ justifyContent: "flex-start" }}>
              <button className="button" disabled={busy === "exam_notice"}>
                {busy === "exam_notice"
                  ? "Saving…"
                  : editingExamId
                    ? `Save ${examNotice.exam_type} changes`
                    : `Publish ${examNotice.exam_type} announcement`}
              </button>
              {editingExamId && (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={cancelEditExam}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
      </div>

      <section className="panel table-panel">
        <div className="panel-title">
          <div>
            <h2>Portal usage ({usageLogs.length})</h2>
            <small className="muted">
              Tracks sign-ins and material downloads. Downloading the CSV clears saved records so new ones start fresh.
            </small>
          </div>
          <div className="topbar-actions">
            <button type="button" className="button button-outline small" onClick={() => loadAll()}>
              Refresh
            </button>
            <button
              type="button"
              className="button small"
              disabled={usageLogs.length === 0 || busy === "usage_export"}
              onClick={downloadUsageCsv}
            >
              {busy === "usage_export" ? "Exporting & Clearing…" : "Download Usage (CSV)"}
            </button>
            <button
              type="button"
              className="button button-outline small"
              disabled={usageLogs.length === 0}
              onClick={handleClearLogs}
              style={{ color: "#b42318", borderColor: "#f0b7b2" }}
            >
              Delete login logs
            </button>
          </div>
        </div>
        {usageStatus && <p className={usageStatus.type}>{usageStatus.text}</p>}
        {usageLogs.length === 0 ? (
          <p className="muted">
            No usage recorded yet. Entries appear when an admission number signs in or a file is downloaded.
          </p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>First Name</th>
                  <th>Admission Number</th>
                  <th>Role</th>
                  <th>Event</th>
                  <th>Details</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {usageLogs.map((u) => (
                  <tr key={u.id}>
                    <td>{new Date(u.created_at).toLocaleString()}</td>
                    <td>{u.first_name || "—"}</td>
                    <td>{u.admission_number}</td>
                    <td>{u.role}</td>
                    <td>{u.event_type}</td>
                    <td>{u.details || "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => handleDeleteSingleLog(u.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel table-panel">
        <div className="panel-title">
          <h2>Default weekly timetable ({lessons.length})</h2>
          <button
            type="button"
            className="button button-outline small"
            onClick={() => downloadTimetablePdf(lessons)}
          >
            Download Timetable (PDF)
          </button>
        </div>
        {lessons.length === 0 ? (
          <p className="muted">No weekly lessons published yet.</p>
        ) : (
          <div className="manage-list">
            {lessons.map((l) => (
              <div className="manage-row" key={l.id}>
                <div>
                  <b>{l.title}</b>
                  <small>
                    {l.day_of_week} · {l.start_time?.slice(0, 5)}–{l.end_time?.slice(0, 5)} ·{" "}
                    {l.lecturer || "Lecturer TBA"} · {l.venue || "Venue TBA"}
                  </small>
                </div>
                <div className="topbar-actions">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => startEditLesson(l)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => deleteLesson(l.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel table-panel">
        <h2>Posted assignments ({assignments.length})</h2>
        {assignments.length === 0 ? (
          <p className="muted">No assignments posted yet.</p>
        ) : (
          <div className="manage-list">
            {assignments.map((a) => (
              <div className="manage-row" key={a.id}>
                <div>
                  <b>{a.title}</b>
                  <small>
                    {a.unit || "General"}
                    {a.lecturer ? ` · ${a.lecturer}` : ""} · Due {a.due_date}
                    {a.due_time ? ` ${a.due_time.slice(0, 5)}` : ""}
                    {a.file_name ? ` · ${a.file_name}` : ""}
                  </small>
                </div>
                <div className="topbar-actions">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => startEditAssignment(a)}
                  >
                    Edit
                  </button>
                  <button className="text-button" onClick={() => deleteAssignment(a)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel table-panel">
        <h2>Course units ({units.length})</h2>
        {units.length === 0 ? (
          <p className="muted">No units created yet. Create a unit like "Intro to Data Science" above.</p>
        ) : (
          <div className="manage-list">
            {units.map((u) => {
              const count = materials.filter(
                (m) =>
                  m.unit_id === u.id ||
                  (m.unit || "").trim().toLowerCase() === u.name.trim().toLowerCase()
              ).length;
              async function handleRefuteProfilePhoto(photoItem) {
    const customReason = window.prompt(
      `Remove ${photoItem.full_name || photoItem.admission_number}'s profile photo? Enter a reason to alert the student:`,
      "Improper or irrelevant profile photo — please upload a clear personal photo."
    );
    if (customReason === null) return;
    setPhotoModStatus(null);
    setBusy(`photo_${photoItem.admission_number}`);
    const { error } = await rejectStudentProfilePhoto(photoItem, customReason);
    setBusy("");
    if (error) {
      setPhotoModStatus({ type: "error", text: error.message });
    } else {
      setPhotoModStatus({
        type: "success",
        text: `Removed ${photoItem.admission_number}'s profile photo and alerted the student to upload a new one.`
      });
      await loadAll({ preserveSuccess: true });
    }
  }

  return (
                <div className="manage-row" key={u.id}>
                  <div>
                    <b>
                      {u.code ? `${u.code} · ` : ""}
                      {u.name}
                    </b>
                    <small>
                      {count} material{count === 1 ? "" : "s"}
                      {u.description ? ` · ${u.description}` : ""}
                    </small>
                  </div>
                  <div className="topbar-actions">
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => selectUnitForUpload(u)}
                    >
                      Upload here
                    </button>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => startEditUnit(u)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => handleDeleteUnit(u)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel table-panel">
        <div className="panel-title">
          <h2>Published materials ({materials.length})</h2>
          <button
            type="button"
            className="button button-outline small"
            disabled={materials.length === 0}
            onClick={() => downloadMaterialsCatalogPdf(units, materials)}
          >
            Download Materials List (PDF)
          </button>
        </div>
        {materials.length === 0 ? (
          <p className="muted">No materials uploaded yet.</p>
        ) : (
          <div className="manage-list">
            {materials.map((m) => (
              <div className="manage-row" key={m.id}>
                <div>
                  <b>{m.title}</b>
                  <small>
                    {m.unit || "General"} · {m.file_name}
                  </small>
                </div>
                <div className="topbar-actions">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => startEditMaterial(m)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => deleteMaterial(m)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel table-panel">
        <h2>Published announcements ({notices.length})</h2>
        {notices.length === 0 ? (
          <p className="muted">No announcements published yet.</p>
        ) : (
          <div className="manage-list">
            {notices.map((n) => (
              <div className="manage-row" key={n.id}>
                <div>
                  <b>{n.title}</b>
                  <small>{new Date(n.created_at).toLocaleString()}</small>
                </div>
                <div className="topbar-actions">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => startEditNotice(n)}
                  >
                    Edit
                  </button>
                  <button className="text-button" onClick={() => deleteNotice(n.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel table-panel">
        <h2>Published CATs &amp; Exams announcements ({examNotices.length})</h2>
        {examNotices.length === 0 ? (
          <p className="muted">No CAT or Exam announcements published yet.</p>
        ) : (
          <div className="manage-list">
            {examNotices.map((ex) => (
              <div className="manage-row" key={ex.id}>
                <div>
                  <b>
                    [{ex.exam_type}] {ex.title}
                  </b>
                  <small>
                    {ex.unit ? `${ex.unit} · ` : ""}
                    {ex.exam_date} at {String(ex.start_time || "").slice(0, 5)}
                    {ex.venue ? ` · ${ex.venue}` : ""}
                  </small>
                </div>
                <div className="topbar-actions">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => startEditExam(ex)}
                  >
                    Edit
                  </button>
                  <button className="text-button" onClick={() => deleteExamNotice(ex.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel table-panel">
        <h2>Group Timeline posts ({timelinePosts.length})</h2>
        {timelinePosts.length === 0 ? (
          <p className="muted">No group timeline posts yet.</p>
        ) : (
          <div className="manage-list">
            {timelinePosts.map((post) => (
              <div className="manage-row" key={post.id}>
                <div>
                  <b>
                    {post.author_name || "Member"} ({post.author_admission})
                  </b>
                  <small>
                    {new Date(post.created_at).toLocaleString()}
                    {post.media_name ? ` · Media: ${post.media_name}` : ""}
                    {post.link_url ? ` · Link: ${post.link_url}` : ""}
                  </small>
                  {post.body && (
                    <p style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>{post.body}</p>
                  )}
                </div>
                <button className="text-button" onClick={() => deleteTimelinePostItem(post)}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section id="profile-photos-moderation" className="panel table-panel">
        <div className="panel-title">
          <div>
            <h2>Student profile pictures ({profilePhotos.length})</h2>
            <small className="muted">
              Uploaded photos go live immediately. Review them below and refute/delete any irrelevant photo to alert the student to change it.
            </small>
          </div>
          <button
            type="button"
            className="button button-outline small"
            onClick={() => loadAll({ preserveSuccess: true })}
          >
            Refresh
          </button>
        </div>
        {photoModStatus && <p className={photoModStatus.type}>{photoModStatus.text}</p>}
        {profilePhotos.length === 0 ? (
          <p className="muted">No student profile pictures uploaded yet.</p>
        ) : (
          <div className="admin-photo-grid">
            {profilePhotos.map((p) => (
              <article className="admin-photo-card" key={p.admission_number}>
                {p.signed_url ? (
                  <a href={p.signed_url} target="_blank" rel="noreferrer">
                    <img
                      src={p.signed_url}
                      alt={p.full_name || p.admission_number}
                      className="admin-photo-thumb"
                    />
                  </a>
                ) : (
                  <div className="admin-photo-thumb placeholder">No preview</div>
                )}
                <div className="admin-photo-meta">
                  <b>{p.full_name || "Student"}</b>
                  <small>{p.admission_number}</small>
                  <small>Updated {new Date(p.updated_at).toLocaleString()}</small>
                </div>
                <button
                  type="button"
                  className="text-button"
                  disabled={busy === `photo_${p.admission_number}`}
                  onClick={() => handleRefuteProfilePhoto(p)}
                >
                  {busy === `photo_${p.admission_number}` ? "Removing…" : "Refute & Alert Student"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
