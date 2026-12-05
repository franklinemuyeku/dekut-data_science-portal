import { WEEKDAYS } from "./validation.js";

function sanitizePdfText(value) {
  return String(value ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00b7/g, "|")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^\x20-\x7e]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text, maxChars) {
  const clean = String(text ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00b7/g, "|")
    .replace(/[^\x20-\x7e]/g, " ")
    .trim();
  if (!clean) return ["-"];

  const words = clean.split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
      }
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          const chunk = word.slice(i, i + maxChars);
          if (i + maxChars < word.length) lines.push(chunk);
          else current = chunk;
        }
      }
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : ["-"];
}

function buildPageStream(commands) {
  return commands.join("\n");
}

function drawText(commands, x, y, text, { font = "F1", size = 10, color = "0.09 0.16 0.24" } = {}) {
  commands.push(`BT /${font} ${size} Tf ${color} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${sanitizePdfText(text)}) Tj ET`);
}

function drawRect(commands, x, y, w, h, fillRgb) {
  commands.push(`${fillRgb} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
}

function drawLine(commands, x1, y1, x2, y2, strokeRgb = "0.85 0.89 0.93", width = 0.75) {
  commands.push(`${width} w ${strokeRgb} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
}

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

  // Build ordered rows from Monday to Friday.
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
    // Header banner
    drawRect(cmds, margin, pageHeight - 86, contentWidth, 52, "0.09 0.23 0.40");
    drawText(cmds, margin + 16, pageHeight - 55, "DATA SCIENCE AND ANALYTICS DeKUT", {
      font: "F2",
      size: 16,
      color: "1 1 1"
    });
    drawText(
      cmds,
      margin + 16,
      pageHeight - 73,
      `Default Weekly Timetable (Monday - Friday)  |  Generated: ${generatedAt}`,
      { font: "F1", size: 9.5, color: "0.82 0.90 0.98" }
    );

    // Table header bar
    const headerTop = pageHeight - 104;
    drawRect(cmds, margin, headerTop - 22, contentWidth, 22, "0.92 0.95 0.98");
    for (const col of columns) {
      drawText(cmds, col.x, headerTop - 15, col.label, {
        font: "F2",
        size: 8.5,
        color: "0.24 0.35 0.47"
      });
    }
    drawLine(cmds, margin, headerTop - 22, margin + contentWidth, headerTop - 22, "0.75 0.82 0.89", 1);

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
      drawRect(currentPage.cmds, margin, rowBottom, contentWidth, rowHeight, "0.97 0.98 0.99");
    }

    const firstLineY = currentPage.cursorY - 14;
    for (const col of columns) {
      wrapped[col.key].forEach((line, lineIdx) => {
        const isDayCol = col.key === "day" && line;
        drawText(currentPage.cmds, col.x, firstLineY - lineIdx * lineHeight, line, {
          font: isDayCol || (col.key === "title" && !row.isEmpty) ? "F2" : "F1",
          size: 9.5,
          color: row.isEmpty ? "0.45 0.52 0.60" : isDayCol ? "0.09 0.41 0.67" : "0.10 0.16 0.24"
        });
      });
    }

    drawLine(currentPage.cmds, margin, rowBottom, margin + contentWidth, rowBottom);
    currentPage.cursorY = rowBottom;
  });

  pages.push(currentPage.cmds);

  // Add footer "Alaric Lior Lab" and page numbers to every page.
  const totalPages = pages.length;
  pages.forEach((cmds, pageIdx) => {
    drawLine(cmds, margin, footerY + 14, margin + contentWidth, footerY + 14, "0.78 0.84 0.90", 0.8);
    drawText(cmds, margin, footerY, "Alaric Lior Lab", {
      font: "F2",
      size: 9.5,
      color: "0.17 0.29 0.42"
    });
    drawText(cmds, pageWidth - margin - 62, footerY, `Page ${pageIdx + 1} of ${totalPages}`, {
      font: "F1",
      size: 9,
      color: "0.42 0.50 0.58"
    });
  });

  // Assemble valid PDF 1.4 binary with exact byte offsets.
  const objects = [];
  const pageObjNums = [];
  const firstPageObjNum = 5;

  pages.forEach((cmds, i) => {
    const pageObjNum = firstPageObjNum + i * 2;
    const streamObjNum = pageObjNum + 1;
    pageObjNums.push(pageObjNum);

    const stream = buildPageStream(cmds);
    objects.push({
      num: pageObjNum,
      body: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamObjNum} 0 R >>`
    });
    objects.push({
      num: streamObjNum,
      body: `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`
    });
  });

  const allObjects = [
    { num: 1, body: "<< /Type /Catalog /Pages 2 0 R >>" },
    { num: 2, body: `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageObjNums.length} >>` },
    { num: 3, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>" },
    { num: 4, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>" },
    ...objects
  ].sort((a, b) => a.num - b.num);

  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let byteOffset = 0;

  function pushText(str) {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    byteOffset += bytes.length;
  }

  pushText("%PDF-1.4\n");

  for (const obj of allObjects) {
    offsets.push(byteOffset);
    pushText(`${obj.num} 0 obj\n${obj.body}\nendobj\n`);
  }

  const xrefStart = byteOffset;
  pushText(`xref\n0 ${allObjects.length + 1}\n`);
  pushText("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i += 1) {
    pushText(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushText(
    `trailer\n<< /Size ${allObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  );

  const output = new Uint8Array(byteOffset);
  let pos = 0;
  for (const chunk of chunks) {
    output.set(chunk, pos);
    pos += chunk.length;
  }
  return output;
}

export function downloadTimetablePdf(lessons = []) {
  const bytes = buildTimetablePdfBytes(lessons);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "dekut-ds-weekly-timetable.pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
