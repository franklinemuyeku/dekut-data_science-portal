import {
  assemblePdfDocument,
  drawLine,
  drawRect,
  drawText,
  triggerPdfDownload,
  wrapText
} from "./pdfCore.js";
import { WEEKDAYS } from "./validation.js";

export function buildTimetablePdfBytes(lessons = []) {
  const pageWidth = 842; // A4 Landscape
  const pageHeight = 595;
  const margin = 38;
  const contentWidth = pageWidth - margin * 2;
  const footerY = 30;
  const minBodyY = 58;

  const columns = [
    { key: "day", label: "DAY", x: margin + 8, width: 78, maxChars: 11 },
    { key: "time", label: "TIME", x: margin + 90, width: 82, maxChars: 13 },
    { key: "title", label: "LESSON / UNIT", x: margin + 178, width: 190, maxChars: 33 },
    { key: "lecturer", label: "LECTURER", x: margin + 374, width: 120, maxChars: 20 },
    { key: "venue", label: "VENUE", x: margin + 500, width: 120, maxChars: 20 },
    { key: "description", label: "DETAILS", x: margin + 626, width: 134, maxChars: 24 }
  ];

  const rows = [];
  for (const day of WEEKDAYS) {
    const dayLessons = lessons
      .filter((l) => l.day_of_week === day)
      .sort((a, b) => `${a.start_time || ""}`.localeCompare(`${b.start_time || ""}`));

    if (dayLessons.length === 0) {
      rows.push({
        day,
        time: "-",
        title: "No classes scheduled",
        lecturer: "-",
        venue: "-",
        description: "-",
        isEmpty: true
      });
    } else {
      dayLessons.forEach((l, idx) => {
        rows.push({
          day: idx === 0 ? day : "",
          time: `${(l.start_time || "").slice(0, 5)} - ${(l.end_time || "").slice(0, 5)}`,
          title: l.title || "-",
          lecturer: l.lecturer || "TBA",
          venue: l.venue || "TBA",
          description: l.description || "-",
          isEmpty: false
        });
      });
    }
  }

  const generatedAt = new Date().toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });

  const pages = [];

  function startPage() {
    const cmds = [];
    drawRect(cmds, margin, pageHeight - 86, contentWidth, 52, "0.08 0.33 0.18");
    drawRect(cmds, margin, pageHeight - 86, contentWidth, 3, "0.92 0.70 0.03");
    drawText(cmds, margin + 16, pageHeight - 55, "DATA SCIENCE AND ANALYTICS PORTAL", {
      font: "F2",
      size: 16,
      color: "1 1 1"
    });
    drawText(
      cmds,
      margin + 16,
      pageHeight - 73,
      `Default Weekly Timetable (Monday - Friday)  |  Generated: ${generatedAt}`,
      { font: "F1", size: 9.5, color: "0.88 0.96 0.90" }
    );

    const headerTop = pageHeight - 104;
    drawRect(cmds, margin, headerTop - 22, contentWidth, 22, "0.94 0.97 0.95");
    for (const col of columns) {
      drawText(cmds, col.x, headerTop - 15, col.label, {
        font: "F2",
        size: 8.5,
        color: "0.08 0.33 0.18"
      });
    }
    drawLine(cmds, margin, headerTop - 22, margin + contentWidth, headerTop - 22, "0.75 0.82 0.78", 1);

    return { cmds, cursorY: headerTop - 24 };
  }

  let currentPage = startPage();

  rows.forEach((row, index) => {
    const wrapped = {};
    let maxLines = 1;
    for (const col of columns) {
      const lines = wrapText(row[col.key], col.maxChars);
      wrapped[col.key] = lines;
      if (lines.length > maxLines) maxLines = lines.length;
    }

    const lineHeight = 13;
    const rowHeight = Math.max(24, maxLines * lineHeight + 10);

    if (currentPage.cursorY - rowHeight < minBodyY) {
      pages.push(currentPage.cmds);
      currentPage = startPage();
    }

    const rowBottom = currentPage.cursorY - rowHeight;
    if (index % 2 === 1) {
      drawRect(currentPage.cmds, margin, rowBottom, contentWidth, rowHeight, "0.97 0.99 0.98");
    }

    const firstLineY = currentPage.cursorY - 14;
    for (const col of columns) {
      wrapped[col.key].forEach((line, lineIdx) => {
        const isDayCol = col.key === "day" && line;
        drawText(currentPage.cmds, col.x, firstLineY - lineIdx * lineHeight, line, {
          font: isDayCol || (col.key === "title" && !row.isEmpty) ? "F2" : "F1",
          size: 9.5,
          color: row.isEmpty ? "0.45 0.52 0.48" : isDayCol ? "0.08 0.33 0.18" : "0.10 0.16 0.12"
        });
      });
    }

    drawLine(currentPage.cmds, margin, rowBottom, margin + contentWidth, rowBottom);
    currentPage.cursorY = rowBottom;
  });

  pages.push(currentPage.cmds);

  const totalPages = pages.length;
  pages.forEach((cmds, pageIdx) => {
    drawLine(cmds, margin, footerY + 14, margin + contentWidth, footerY + 14, "0.78 0.85 0.80", 0.8);
    drawText(cmds, margin, footerY, "Alaric Lior Lab", {
      font: "F2",
      size: 9.5,
      color: "0.08 0.33 0.18"
    });
    drawText(cmds, pageWidth - margin - 62, footerY, `Page ${pageIdx + 1} of ${totalPages}`, {
      font: "F1",
      size: 9,
      color: "0.40 0.48 0.43"
    });
  });

  return assemblePdfDocument(pages, { pageWidth, pageHeight });
}

export function downloadTimetablePdf(lessons = []) {
  const bytes = buildTimetablePdfBytes(lessons);
  triggerPdfDownload(bytes, "dekut-ds-weekly-timetable.pdf");
}
