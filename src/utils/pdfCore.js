export function sanitizePdfText(value) {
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

export function wrapText(text, maxChars) {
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
          const chunk = word.slice(i, i + maxChars);
          if (i + maxChars < word.length) lines.push(chunk);
          else current = chunk;
        }
      }
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        current = "";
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

export function drawText(
  commands,
  x,
  y,
  text,
  { font = "F1", size = 10, color = "0.09 0.16 0.24" } = {}
) {
  commands.push(
    `BT /${font} ${size} Tf ${color} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${sanitizePdfText(text)}) Tj ET`
  );
}

export function drawRect(commands, x, y, w, h, fillRgb) {
  commands.push(`${fillRgb} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
}

export function drawLine(commands, x1, y1, x2, y2, strokeRgb = "0.85 0.89 0.93", width = 0.75) {
  commands.push(
    `${width} w ${strokeRgb} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`
  );
}

export function assemblePdfDocument(pages, { pageWidth, pageHeight }) {
  const objects = [];
  const pageObjNums = [];
  const firstPageObjNum = 5;

  pages.forEach((cmds, i) => {
    const pageObjNum = firstPageObjNum + i * 2;
    const streamObjNum = pageObjNum + 1;
    pageObjNums.push(pageObjNum);

    const stream = cmds.join("\n");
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
    {
      num: 2,
      body: `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageObjNums.length} >>`
    },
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

export function triggerPdfDownload(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
