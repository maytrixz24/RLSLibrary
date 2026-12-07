import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(root, "seed-assets");
const outputDir = path.join(root, "public", "library");

const books = [
  {
    key: "photographic-memory",
    source: "photographic-memory.txt",
    filename: "Photographic_Memory_Is_It_Talent_or_Skill.pdf",
    title: "Photographic Memory: Is It Talent or Skill?",
    subtitle: "The science of remembering, the limits of the mind, and the art of learning better",
    note: "Original RLSlibrary educational publication. This online reading copy is reflowed from the supplied final PDF text; original pagination, diagrams and complex page artwork may differ.",
    palette: { navy: "#101B35", burgundy: "#76243D", gold: "#D8AA53" },
    notesPanels: true
  },
  {
    key: "ez-ai-usage",
    source: "ez-ai-usage.txt",
    filename: "EZ_AI_usage.pdf",
    title: "EZ AI usage",
    subtitle: "A practical guide to getting more from artificial intelligence",
    note: "Original RLSlibrary educational publication. This online reading copy is reflowed from the supplied final PDF text; original pagination, diagrams and complex page artwork may differ.",
    palette: { navy: "#142B3A", burgundy: "#315C57", gold: "#C9A45C" },
    notesPanels: false
  },
  {
    key: "world-of-bitcoin",
    source: "the-world-of-bitcoin.txt",
    filename: "The_World_of_Bitcoin.pdf",
    title: "The World of Bitcoin",
    subtitle: "A beginner's guide to Bitcoin, cryptography and the blockchain",
    note: "Original RLSlibrary educational publication. This online reading copy is reflowed from the supplied final PDF text; original pagination, diagrams and complex page artwork may differ.",
    palette: { navy: "#101B35", burgundy: "#76351F", gold: "#E49A38" },
    notesPanels: false
  }
,
  {
    key: "nz-law-2026",
    source: "nz-law.txt",
    filename: "Foundations_of_Aotearoa_New_Zealand_Law_2026.pdf",
    title: "Foundations of Aotearoa New Zealand Law 2026",
    subtitle: "A Beginner's Textbook · First Edition",
    note: "First Edition, November 2026. Independent educational guide. It is not legal advice; the current legislation, judgments and official sources should be checked before relying on any legal proposition.",
    palette: { navy: "#15313B", burgundy: "#315C57", gold: "#C9A45C" },
    notesPanels: false
  },
  {
    key: "usdjpy",
    source: "usdjpy.txt",
    filename: "Become_a_Pro_Trader_in_USDJPY.pdf",
    title: "Become a Pro Trader in USDJPY",
    subtitle: "USDJPY Field Guide · Research-Led Edition",
    note: "Research-led educational field guide. This is not financial advice, a signal service or a promise of profit. FX trading involves material risk. Use a demo environment and verify broker contract specifications and current market data.",
    palette: { navy: "#101B35", burgundy: "#76351F", gold: "#E49A38" },
    notesPanels: false
  }
];

const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = { top: 62, right: 58, bottom: 58, left: 58 };

function normalizeText(value) {
  return value
    .replace(/\r/g, "")
    .replace(/\u0000/g, "")
    .replace(/[\u2022\u25CF\u25AA\u25E6\u00B7]/g, "-")
    .replace(/[\u2192\u2794]/g, "->")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\u0009\u000A\u000D\u0020-\u007E\u00A0-\u00FF]/g, "");
}

function isPartHeading(text) {
  return /^PART\s+(?:[IVXLCDM]+|\d+)\b/i.test(text);
}

function isChapterHeading(text) {
  return /\bCHAPTER\s+0*\d+\b/i.test(text) ||
    /^CHAPTER\s+/i.test(text) ||
    /^\d{2}\s*\|\s+/.test(text);
}

function makeBlocks(content) {
  const raw = content
    .split(/\n{2,}/)
    .map((block) => block.split("\n").map((line) => line.trim()).filter(Boolean))
    .filter((lines) => lines.length > 0);

  const blocks = [];
  for (let i = 0; i < raw.length; i += 1) {
    const lines = [...raw[i]];
    const first = (lines[0] || "").trim();

    // Keep takeaways and their exercise together, rather than orphaning
    // a short heading at the foot of a page.
    if (/^TAKEAWAYS$/i.test(first)) {
      const combined = [...lines];
      let j = i + 1;
      if (raw[j] && raw[j].every(line => /^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line))) {
        combined.push(...raw[j]);
        j += 1;
      }
      if (raw[j] && /^TRY THIS$/i.test(raw[j][0] || "")) {
        combined.push("TRY THIS");
        const inlineExercise = raw[j].slice(1);
        if (inlineExercise.length > 0) {
          // Most source extracts keep the TRY THIS heading and its text
          // in one paragraph block. Do not consume the next chapter.
          combined.push(...inlineExercise);
        } else if (raw[j + 1] &&
          !isPartHeading(raw[j + 1][0] || "") &&
          !isChapterHeading(raw[j + 1][0] || "")) {
          combined.push(...raw[j + 1]);
          j += 1;
        }
        j += 1;
      }
      blocks.push(combined);
      i = j - 1;
      continue;
    }

    // Short source notes are attached to the paragraph they support so they
    // do not become isolated citation-only pages.
    const joined = lines.join(" ");
    const words = joined.split(/\s+/).filter(Boolean).length;
    const citationLead =
      /^\d{1,3}\s*(?:Source note:|[A-Z][A-Za-z&.'’ -]{2,80},\s*(?:["'“]|[A-Z]))/.test(first) ||
      /^(?:https?:\/\/|www\.|hash\/)/i.test(first) ||
      /\bdoi\.org\//i.test(joined) ||
      /^(?:OWASP|NIST|BIS|Bank of Japan|Ministry of Finance|Bitcoin Developer Reference|Bitcoin Improvement Proposals)\b/i.test(first) && words <= 45 ||
      /^(?:Source|Reference|Retrieved|Accessed):?\s/i.test(first);
    if (citationLead && words <= 80 && blocks.length > 0) {
      blocks[blocks.length - 1].push("Source note: " + joined);
      continue;
    }

    blocks.push(lines);
  }
  return blocks;
}


function classifyHeading(lines) {
  const first = lines[0] || "";
  if (isPartHeading(first)) return "part";
  if (isChapterHeading(first)) return "chapter";
  return "body";
}

function headingLabel(lines) {
  const first = lines[0] || "";
  const second = lines[1] || "";
  if (isPartHeading(first)) return first;
  if (isChapterHeading(first)) return first;
  return second ? first : first;
}

function collectContents(blocks) {
  const entries = [];
  for (const lines of blocks) {
    const kind = classifyHeading(lines);
    if (kind === "part" || kind === "chapter") {
      entries.push({ kind, label: headingLabel(lines) });
    }
  }
  return entries;
}

function drawCover(doc, book) {
  const { navy, burgundy, gold } = book.palette;
  const w = PAGE.width, h = PAGE.height;
  // Cover elements use fixed coordinates. Temporarily lift the body-frame
  // boundary and restore the text cursor so a low footer line cannot create
  // an accidental second page.
  const previousState = {
    x: doc.x,
    y: doc.y,
    margins: doc.page.margins,
    maxY: doc.page.maxY
  };
  doc.page.margins = { top: 0, right: 0, bottom: 0, left: 0 };
  doc.page.maxY = () => h - 4;
  doc.rect(0, 0, w, h).fill(navy);

  // Restrained editorial artwork: orbital rings and a network of connected nodes.
  doc.save();
  doc.opacity(0.28).lineWidth(0.8).strokeColor(gold);
  [105, 170, 238].forEach((radius, index) => {
    doc.circle(w - 35, 300, radius - index * 7).stroke();
  });
  const nodes = [
    [95, 260], [160, 195], [238, 225], [310, 155], [390, 235],
    [470, 170], [115, 390], [205, 440], [330, 390], [430, 450]
  ];
  const links = [[0,1],[1,2],[2,3],[3,4],[4,5],[0,6],[6,7],[7,8],[8,9],[2,7],[4,8]];
  doc.lineWidth(1.1).strokeColor(gold);
  for (const [a,b] of links) {
    doc.moveTo(nodes[a][0], nodes[a][1]).lineTo(nodes[b][0], nodes[b][1]).stroke();
  }
  doc.opacity(0.9).fillColor(gold);
  for (const [x,y] of nodes) doc.circle(x,y,3.2).fill();
  doc.restore();

  doc.save().opacity(0.35).fillColor(burgundy).circle(75, 650, 180).fill().restore();
  doc.save().opacity(0.2).fillColor(gold).circle(490, 95, 145).fill().restore();

  doc.fillColor(gold).font("Helvetica-Bold").fontSize(8.5)
    .text("RLSLIBRARY  /  READ. LEARN. SMART.", 58, 74, { characterSpacing: 1.1 });
  doc.fillColor("#FFFFFF").font("Times-Bold").fontSize(book.title.length > 33 ? 27 : 31)
    .text(book.title, 58, 150, { width: 465, align: "left", lineGap: 5 });
  doc.fillColor(gold).font("Times-Italic").fontSize(14)
    .text(book.subtitle, 60, doc.y + 18, { width: 420, lineGap: 4 });
  doc.fillColor("#E4E8F0").font("Helvetica").fontSize(8.5)
    .text("AN ORIGINAL RLSlibrary BOOK  •  2026 EDITION", 58, h - 74, { characterSpacing: 0.7 });
  doc.fillColor("#FFFFFF").font("Helvetica").fontSize(8)
    .text("KNOWLEDGE IS MEANT TO BE REVISITED.", 58, h - 56, {
      lineBreak: false, height: 10
    });
  doc.page.margins = previousState.margins;
  doc.page.maxY = previousState.maxY;
  doc.x = previousState.x;
  doc.y = previousState.y;
}

function drawFurniture(doc, book, pageNumber) {
  const w = PAGE.width, h = PAGE.height;
  // Fixed-position header/footer text must not use the body text area's
  // bottom limit, otherwise PDFKit tries to auto-create another page
  // while handling the pageAdded event.
  const previousX = doc.x;
  const previousY = doc.y;
  const previousMargins = doc.page.margins;
  const previousMaxY = doc.page.maxY;
  doc.page.margins = { top: 0, right: 0, bottom: 0, left: 0 };
  doc.page.maxY = () => h - 4;
  doc.save();
  doc.strokeColor("#D9DDE4").lineWidth(0.55)
    .moveTo(MARGIN.left, 42).lineTo(w - MARGIN.right, 42).stroke();
  doc.fillColor("#667080").font("Helvetica").fontSize(7.2)
    .text("RLSLIBRARY  /  READ. LEARN. SMART.", MARGIN.left, 29, {
      lineBreak: false, height: 10
    });
  doc.text(book.title.toUpperCase(), MARGIN.left, h - 30, {
    width: w - MARGIN.left - MARGIN.right - 40, lineBreak: false, ellipsis: true, height: 10
  });
  doc.text(String(pageNumber), w - MARGIN.right - 28, h - 30, {
    width: 28, align: "right", lineBreak: false, height: 10
  });
  doc.restore();
  doc.page.margins = previousMargins;
  doc.page.maxY = previousMaxY;
  // Critical: PDFKit's text() updates doc.x/doc.y even with explicit x/y.
  // Without restoring them, the next body paragraph starts at the footer.
  doc.x = previousX;
  doc.y = previousY;
}

function addNotesPanel(doc) {
  const x = MARGIN.left;
  const y = PAGE.height - 111;
  const width = PAGE.width - MARGIN.left - MARGIN.right;
  const previousX = doc.x;
  const previousY = doc.y;
  doc.save();
  doc.lineWidth(0.8).strokeColor("#76243D").fillColor("#FCFAF8");
  doc.roundedRect(x, y, width, 45, 4).fillAndStroke();
  doc.fillColor("#76243D").font("Helvetica-Bold").fontSize(8)
    .text("NOTES", x + 9, y + 7, { lineBreak: false, height: 10 });
  doc.restore();
  // The Notes panel is positioned independently of body text flow.
  doc.x = previousX;
  doc.y = previousY;
}


function addBodyBlock(doc, lines, book) {
  const kind = classifyHeading(lines);
  const first = lines[0] || "";
  const rest = lines.slice(1);
  const width = PAGE.width - MARGIN.left - MARGIN.right;

  if (kind === "part") {
    doc.addPage();
    doc.fillColor(book.palette.burgundy).font("Helvetica-Bold").fontSize(8.5)
      .text(first.toUpperCase(), MARGIN.left, doc.y, { characterSpacing: 0.8 });
    if (rest.length) {
      doc.moveDown(0.45);
      doc.fillColor(book.palette.navy).font("Times-Bold").fontSize(19)
        .text(rest.join(" "), { width, lineGap: 3 });
    } else {
      doc.moveDown(0.6);
    }
    return { partOpen: true };
  }

  if (kind === "chapter") {
    if (!doc._partOpen) doc.addPage({ margins: book.notesPanels ? { ...MARGIN, bottom: 126 } : MARGIN });
    doc._partOpen = false;
    const chapterPage = doc._rlsPageNumber;
    doc.moveDown(0.15);
    doc.fillColor(book.palette.burgundy).font("Helvetica-Bold").fontSize(9)
      .text(first.toUpperCase(), { width, characterSpacing: 0.3 });
    if (rest.length) {
      doc.moveDown(0.35);
      doc.fillColor(book.palette.navy).font("Times-Italic").fontSize(11)
        .text(rest.join(" "), { width, lineGap: 2 });
    }
    if (book.notesPanels) {
      doc.page.margins.bottom = 126;
      addNotesPanel(doc);
    }
    doc.moveDown(0.85);
    return { partOpen: false, page: chapterPage };
  }

  doc._partOpen = false;
  const joined = lines.join("\n");

  if (/^TAKEAWAYS$/i.test(first)) {
    const tryIndex = lines.findIndex(line => /^TRY THIS$/i.test(line));
    const takeawayLines = lines.slice(1, tryIndex === -1 ? undefined : tryIndex);
    const exerciseLines = tryIndex === -1 ? [] : lines.slice(tryIndex + 1);
    const estimatedHeight = 38 +
      takeawayLines.reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 92)) * 14, 0) +
      (exerciseLines.length ? 48 + exerciseLines.join(" ").length / 90 * 12 : 0);
    if (doc.y + estimatedHeight > doc.page.maxY() - 6) doc.addPage();

    doc.moveDown(0.35);
    doc.fillColor(book.palette.burgundy).font("Helvetica-Bold").fontSize(9.2)
      .text("TAKEAWAYS", { width });
    for (const line of takeawayLines) {
      const item = line.replace(/^[-*•]\s*/, "").replace(/^\d+[.)]\s*/, "");
      if (!item) continue;
      doc.fillColor("#20242B").font("Times-Roman").fontSize(9.5)
        .text("• " + item, { width, indent: 8, hanging: 3, lineGap: 1.3 });
    }
    if (exerciseLines.length) {
      doc.moveDown(0.25);
      doc.fillColor(book.palette.burgundy).font("Helvetica-Bold").fontSize(8.2)
        .text("TRY THIS", { width });
      doc.fillColor("#20242B").font("Times-Italic").fontSize(9.3)
        .text(exerciseLines.join(" "), { width, lineGap: 1.5 });
    }
    doc.moveDown(0.4);
    return { partOpen: false };
  }

  const shortHeading = lines.length === 1 && first.length <= 88 &&
    first === first.toUpperCase() && /[A-Z]/.test(first) &&
    !/[.!?]$/.test(first);

  if (shortHeading) {
    doc.moveDown(0.45);
    doc.fillColor(book.palette.burgundy).font("Times-Bold").fontSize(12.2)
      .text(first, { width, lineGap: 2 });
    doc.moveDown(0.25);
    return { partOpen: false };
  }

  const listLike = lines.length > 1 && lines.every(line => /^[-*]\s+/.test(line) || /^\d+[.)]\s+/.test(line));
  const paragraph = listLike ? joined : lines.join(" ").replace(/\s+/g, " ");
  doc.fillColor("#20242B").font("Times-Roman").fontSize(10.5)
    .text(paragraph, {
      width,
      align: "justify",
      lineGap: 2.2,
      paragraphGap: 3,
      indent: listLike ? 10 : 0
    });
  doc.moveDown(0.4);
  return { partOpen: false };
}

async function buildBook(book) {
  const sourcePath = path.join(seedDir, book.source);
  if (!fs.existsSync(sourcePath)) throw new Error(`Missing source text: ${sourcePath}`);
  let content = normalizeText(fs.readFileSync(sourcePath, "utf8"));
  if (book.notesPanels) content = content.replace(/^\s*NOTES\s*$/gim, "");
  const blocks = makeBlocks(content);
  const contents = collectContents(blocks);
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const outPath = path.join(outputDir, book.filename);

  const doc = new PDFDocument({
    size: "A4",
    margins: MARGIN,
    bufferPages: true,
    compress: true,
    info: {
      Title: book.title,
      Author: "RLSlibrary Editorial",
      Subject: book.subtitle,
      Keywords: "RLSlibrary, original educational publication"
    }
  });

  let pageNumber = 1;
  doc._rlsPageNumber = 1;
  doc.on("pageAdded", () => {
    pageNumber += 1;
    doc._rlsPageNumber = pageNumber;
    drawFurniture(doc, book, pageNumber);
  });

  const stream = fs.createWriteStream(outPath);
  doc.pipe(stream);
  drawCover(doc, book);

  // Contents page. Page numbers are added after the body has been typeset.
  doc.addPage();
  const contentsPage = pageNumber - 1;
  doc.fillColor(book.palette.navy).font("Times-Bold").fontSize(22)
    .text("Contents", MARGIN.left, 75);
  doc.fillColor("#667080").font("Times-Italic").fontSize(9)
    .text("A guide to the book", MARGIN.left, 106);
  const contentsY = 142;

  // A compact publication notice before the main text.
  doc.addPage();
  doc.fillColor(book.palette.burgundy).font("Helvetica-Bold").fontSize(9)
    .text("PUBLICATION AND READING NOTE", MARGIN.left, 74);
  doc.moveDown(0.8);
  doc.fillColor("#20242B").font("Times-Roman").fontSize(10.5)
    .text(book.note, { width: PAGE.width - MARGIN.left - MARGIN.right, align: "justify", lineGap: 3 });
  doc.moveDown(1);
  doc.fillColor("#20242B").font("Times-Roman").fontSize(10.5)
    .text("This reading copy has been prepared for the RLSlibrary public bookshelf. Page breaks and page numbers may differ from the supplied source edition.", {
      width: PAGE.width - MARGIN.left - MARGIN.right, align: "justify", lineGap: 3
    });

  // Main text: chapter and part headings receive a deliberate hierarchy.
  doc._partOpen = false;
  let partOpen = false;
  const chapterPages = [];
  const partPages = [];
  for (const lines of blocks) {
    const kind = classifyHeading(lines);
    if (kind === "chapter") {
      doc._partOpen = partOpen;
      const currentChapter = headingLabel(lines).replace(/\s+/g, " ").slice(0, 120);
      const result = addBodyBlock(doc, lines, book);
      chapterPages.push({ label: currentChapter, page: result.page || pageNumber });
      partOpen = false;
      doc._partOpen = result.partOpen;
      continue;
    }
    if (kind === "part") {
      const currentPart = headingLabel(lines).replace(/\s+/g, " ").slice(0, 120);
      const result = addBodyBlock(doc, lines, book);
      partPages.push({ label: currentPart, page: pageNumber });
      partOpen = true;
      doc._partOpen = result.partOpen;
      continue;
    }
    const result = addBodyBlock(doc, lines, book);
    if (result.partOpen) partOpen = true;
  }

  // Fill the reserved contents page with correct page numbers after all pagination is known.
  doc.switchToPage(contentsPage);
  let y = contentsY;
  const x = MARGIN.left;
  const right = PAGE.width - MARGIN.right;
  for (const entry of contents) {
    if (y > PAGE.height - 84) break;
    const match = entry.kind === "chapter"
      ? chapterPages.find(item => item.label === entry.label)
      : partPages.find(item => item.label === entry.label);
    const label = entry.label.length > 66 ? entry.label.slice(0, 63) + "..." : entry.label;
    doc.fillColor(entry.kind === "part" ? book.palette.burgundy : "#20242B")
      .font(entry.kind === "part" ? "Helvetica-Bold" : "Times-Roman")
      .fontSize(entry.kind === "part" ? 8.8 : 8.6)
      .text(label, x + (entry.kind === "chapter" ? 13 : 0), y, {
        width: right - x - 46, lineBreak: false, ellipsis: true
      });
    const page = match?.page;
    if (page) {
      doc.fillColor("#667080").font("Helvetica").fontSize(8)
        .text(String(page), right - 34, y, { width: 28, align: "right", lineBreak: false });
    }
    y += entry.kind === "part" ? 18 : 15;
  }

  const pageCount = doc.bufferedPageRange().count;
  const maximumReasonablePages = Math.max(140, Math.ceil(wordCount / 65) + 40);
  if (pageCount > maximumReasonablePages) {
    throw new Error(
      `Pagination quality gate failed for ${book.title}: ${pageCount} pages for ${wordCount} words (limit ${maximumReasonablePages}). Check page cursor and paragraph flow.`
    );
  }

  doc.end();
  await new Promise((resolve, reject) => {
    stream.once("finish", resolve);
    stream.once("error", reject);
    doc.once("error", reject);
  });
  console.log(
    `Generated public/library/${book.filename} (${fs.statSync(outPath).size} bytes; ${pageCount} pages; ${wordCount} words; ${chapterPages.length} chapters)`
  );
}

fs.mkdirSync(outputDir, { recursive: true });
for (const book of books) await buildBook(book);
