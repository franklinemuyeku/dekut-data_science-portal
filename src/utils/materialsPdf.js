import {
  assemblePdfDocument,
  drawLine,
  drawRect,
  drawText,
  triggerPdfDownload,
  wrapText
} from "./pdfCore.js";

function getExtension(fileName) {
  const parts = String(fileName || "").split(".");
  if (parts.length < 2) return "FILE";
  return parts.pop().toUpperCase().slice(0, 6) || "FILE";
}

export function groupMaterialsByUnit(unitsList = [], materials = []) {
  const groupsMap = new Map();

  for (const unit of unitsList) {
    const cleanName = String(unit?.name || "").trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        id: unit.id || cleanName,
        name: cleanName,
        code: String(unit.code || "").trim(),
        description: String(unit.description || "").trim(),
        materials: []
      });
    }
  }

  for (const item of materials) {
    const byId = item.unit_id
      ? Array.from(groupsMap.values()).find((g) => g.id === item.unit_id)
      : null;
    const rawName = String(item.unit || "").trim() || "General";
    const key = rawName.toLowerCase();

    let target = byId || groupsMap.get(key);
    if (!target) {
      target = {
        id: item.unit_id || rawName,
        name: rawName,
        code: "",
        description: "",
        materials: []
      };
      groupsMap.set(key, target);
    }
    target.materials.push(item);
  }

  return Array.from(groupsMap.values())
    .map((group) => ({
      ...group,
      materials: [...group.materials].sort((a, b) =>
        String(a.title || "").localeCompare(String(b.title || ""))
      )
    }))
    .sort((a, b) => {
      const aGen = a.name.toLowerCase() === "general";
      const bGen = b.name.toLowerCase() === "general";
      if (aGen !== bGen) return aGen ? 1 : -1;
      const aLabel = a.code ? `${a.code} ${a.name}` : a.name;
      const bLabel = b.code ? `${b.code} ${b.name}` : b.name;
      return aLabel.localeCompare(bLabel);
    });
}

export function buildMaterialsCatalogPdfBytes(unitsList = [], materials = []) {
  const pageWidth = 595; // A4 Portrait
  const pageHeight = 842;
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const footerY = 30;
  const minBodyY = 58;

  const groups = groupMaterialsByUnit(unitsList, materials);
  const generatedAt = new Date().toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });

  const columns = [
    { key: "num", label: "#", x: margin + 8, maxChars: 4 },
    { key: "title", label: "MATERIAL TITLE", x: margin + 32, maxChars: 28 },
    { key: "file", label: "FILE", x: margin + 206, maxChars: 22 },
    { key: "description", label: "DESCRIPTION", x: margin + 344, maxChars: 20 },
    { key: "date", label: "UPLOADED", x: margin + 458, maxChars: 12 }
  ];

  const pages = [];

  function startPage() {
    const cmds = [];
    drawRect(cmds, margin, pageHeight - 88, contentWidth, 54, "0.08 0.33 0.18");
    drawRect(cmds, margin, pageHeight - 88, contentWidth, 3, "0.92 0.70 0.03");
    drawText(cmds, margin + 14, pageHeight - 55, "DATA SCIENCE AND ANALYTICS PORTAL", {
      font: "F2",
      size: 14.5,
      color: "1 1 1"
    });
    drawText(
      cmds,
      margin + 14,
      pageHeight - 73,
      `Course Materials Directory (Grouped by Unit)  |  ${materials.length} materials across ${groups.length} units  |  ${generatedAt}`,
      { font: "F1", size: 8.5, color: "0.88 0.96 0.90" }
    );
    return { cmds, cursorY: pageHeight - 102 };
  }

  let currentPage = startPage();

  function ensureSpace(neededHeight) {
    if (currentPage.cursorY - neededHeight < minBodyY) {
      pages.push(currentPage.cmds);
      currentPage = startPage();
    }
  }

  if (groups.length === 0) {
    drawText(currentPage.cmds, margin, currentPage.cursorY - 20, "No course materials have been uploaded yet.", {
      font: "F1",
      size: 11,
      color: "0.35 0.42 0.38"
    });
  } else {
    for (const group of groups) {
      const unitHeading = group.code ? `${group.code} - ${group.name}` : group.name;
      const countText = `${group.materials.length} material${group.materials.length === 1 ? "" : "s"}`;

      // Ensure unit banner + table header + at least 1 row stay together
      ensureSpace(72);

      const bannerBottom = currentPage.cursorY - 26;
      drawRect(currentPage.cmds, margin, bannerBottom, contentWidth, 26, "0.93 0.97 0.94");
      drawRect(currentPage.cmds, margin, bannerBottom, 4, 26, "0.92 0.70 0.03");
      drawText(currentPage.cmds, margin + 12, currentPage.cursorY - 17, unitHeading, {
        font: "F2",
        size: 10.5,
        color: "0.08 0.33 0.18"
      });
      drawText(currentPage.cmds, pageWidth - margin - 72, currentPage.cursorY - 17, countText, {
        font: "F2",
        size: 8.5,
        color: "0.35 0.44 0.39"
      });
      currentPage.cursorY = bannerBottom;

      if (group.materials.length === 0) {
        const emptyBottom = currentPage.cursorY - 22;
        drawText(currentPage.cmds, margin + 12, currentPage.cursorY - 15, "No files uploaded under this unit yet.", {
          font: "F1",
          size: 8.5,
          color: "0.45 0.52 0.48"
        });
        drawLine(currentPage.cmds, margin, emptyBottom, margin + contentWidth, emptyBottom);
        currentPage.cursorY = emptyBottom - 10;
        continue;
      }

      // Column headers for this unit table
      const colTop = currentPage.cursorY;
      const colBottom = colTop - 19;
      drawRect(currentPage.cmds, margin, colBottom, contentWidth, 19, "0.97 0.98 0.97");
      for (const col of columns) {
        drawText(currentPage.cmds, col.x, colTop - 13, col.label, {
          font: "F2",
          size: 7.5,
          color: "0.25 0.35 0.29"
        });
      }
      drawLine(currentPage.cmds, margin, colBottom, margin + contentWidth, colBottom, "0.78 0.85 0.80", 0.8);
      currentPage.cursorY = colBottom;

      group.materials.forEach((m, idx) => {
        const rowData = {
          num: String(idx + 1),
          title: m.title || "-",
          file: `[${getExtension(m.file_name)}] ${m.file_name || "-"}`,
          description: m.description || "-",
          date: m.created_at
            ? new Date(m.created_at).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric"
              })
            : "-"
        };

        const wrapped = {};
        let maxLines = 1;
        for (const col of columns) {
          const lines = wrapText(rowData[col.key], col.maxChars);
          wrapped[col.key] = lines;
          if (lines.length > maxLines) maxLines = lines.length;
        }

        const lineHeight = 11.5;
        const rowHeight = Math.max(20, maxLines * lineHeight + 8);
        ensureSpace(rowHeight);

        const rowBottom = currentPage.cursorY - rowHeight;
        if (idx % 2 === 1) {
          drawRect(currentPage.cmds, margin, rowBottom, contentWidth, rowHeight, "0.98 0.99 0.98");
        }

        const firstLineY = currentPage.cursorY - 12;
        for (const col of columns) {
          wrapped[col.key].forEach((line, lineIdx) => {
            drawText(currentPage.cmds, col.x, firstLineY - lineIdx * lineHeight, line, {
              font: col.key === "title" ? "F2" : "F1",
              size: 8.5,
              color: col.key === "num" ? "0.40 0.48 0.43" : "0.10 0.16 0.12"
            });
          });
        }

        drawLine(currentPage.cmds, margin, rowBottom, margin + contentWidth, rowBottom);
        currentPage.cursorY = rowBottom;
      });

      currentPage.cursorY -= 12;
    }
  }

  pages.push(currentPage.cmds);

  const totalPages = pages.length;
  pages.forEach((cmds, pageIdx) => {
    drawLine(cmds, margin, footerY + 14, margin + contentWidth, footerY + 14, "0.78 0.85 0.80", 0.8);
    drawText(cmds, margin, footerY, "DATA SCIENCE AND ANALYTICS PORTAL  |  DeKUT", {
      font: "F2",
      size: 8.5,
      color: "0.08 0.33 0.18"
    });
    drawText(cmds, pageWidth - margin - 58, footerY, `Page ${pageIdx + 1} of ${totalPages}`, {
      font: "F1",
      size: 8.5,
      color: "0.40 0.48 0.43"
    });
  });

  return assemblePdfDocument(pages, { pageWidth, pageHeight });
}

export function downloadMaterialsCatalogPdf(unitsList = [], materials = []) {
  const bytes = buildMaterialsCatalogPdfBytes(unitsList, materials);
  triggerPdfDownload(bytes, "dekut-ds-course-materials-by-unit.pdf");
}
