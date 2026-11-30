// Генератор отчётов по ГОСТ 7.32-2017: титульный лист, содержание, разделы, рисунки, таблицы, листинги.
// Контент отчёта — массив блоков (см. функцию block), сам файл отчёта — reports/build/labN.js.
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, BorderStyle,
  AlignmentType, HeadingLevel, PageBreak, Footer, PageNumber, TableOfContents, LineRuleType, VerticalAlign,
} = require("docx");

const CM = 567; // 1 см в twip
const FONT = "Times New Roman";
const MONO = "Courier New";
const PT14 = 28; // размер в полупунктах

const STUDENT = "А. С. Баландин";
const TEACHER = "Э. Р. Городецкий";
const DISCIPLINE = "Тестирование и отладка программного обеспечения";

// «**жирный**» и «`код`» внутри абзаца
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), font: MONO, size: 24, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}

const body = (text, opts = {}) =>
  new Paragraph({
    children: runs(text),
    alignment: opts.align ?? AlignmentType.JUSTIFIED,
    indent: { firstLine: opts.noIndent ? 0 : Math.round(1.25 * CM) },
    keepNext: opts.keepNext,
  });

const centered = (text, opts = {}) =>
  new Paragraph({
    alignment: AlignmentType.CENTER,
    indent: { firstLine: 0 },
    children: [new TextRun({ text, bold: opts.bold, allCaps: opts.caps, size: opts.size })],
    spacing: opts.spacing,
  });

function imageSize(file) {
  const buf = fs.readFileSync(file);
  if (buf.toString("ascii", 1, 4) === "PNG") return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), type: "png" };
  // JPEG: ищем маркер SOF
  let i = 2;
  while (i < buf.length) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7), type: "jpg" };
    i += 2 + len;
  }
  throw new Error("unknown image " + file);
}

class Report {
  constructor({ number, title, out }) {
    this.number = number;
    this.title = title;
    this.out = out;
    this.children = [];
    this.fig = 0;
    this.tab = 0;
    this.lst = 0;
    this.appendix = 0;
    this.appLetter = null;
    this.appCount = 0;
  }

  // номер очередного объекта: в основной части сквозной, в приложении — «А.1», «А.2»
  num(kind) {
    if (this.appLetter) {
      this.appCount += 1;
      return `${this.appLetter}.${this.appCount}`;
    }
    this[kind] += 1;
    return String(this[kind]);
  }

  // --- структурные элементы ---
  structural(text) {
    // ВВЕДЕНИЕ / ЗАКЛЮЧЕНИЕ капсом, остальное — как есть; всё с новой страницы, по центру, полужирным
    this.children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        pageBreakBefore: true,
        indent: { firstLine: 0 },
        children: [new TextRun({ text, bold: true })],
        spacing: { after: 240 },
      }),
    );
  }
  section(text) {
    this.children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        pageBreakBefore: true,
        indent: { firstLine: Math.round(1.25 * CM) },
        children: [new TextRun({ text, bold: true })],
        spacing: { after: 240 },
        keepNext: true,
      }),
    );
  }
  subsection(text) {
    this.children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        indent: { firstLine: Math.round(1.25 * CM) },
        children: [new TextRun({ text, bold: true })],
        spacing: { before: 240, after: 120 },
        keepNext: true,
      }),
    );
  }
  p(text, opts) {
    this.children.push(body(text, opts));
  }
  list(items) {
    for (const it of items) this.children.push(body("– " + it));
  }
  numbered(items) {
    items.forEach((it, i) => this.children.push(body(`${i + 1}) ${it}`)));
  }

  // --- рисунок: подпись «Рисунок N – Название» под ним по центру ---
  figure(file, caption, widthCm = 16) {
    const n = this.num("fig");
    const { w, h, type } = imageSize(file);
    const maxW = widthCm * 37.8; // px при 96 dpi
    const scale = maxW / w;
    let W = Math.round(w * scale);
    let H = Math.round(h * scale);
    const maxH = 21 * 37.8;
    if (H > maxH) {
      W = Math.round((W * maxH) / H);
      H = Math.round(maxH);
    }
    this.children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        indent: { firstLine: 0 },
        keepNext: true,
        spacing: { before: 120 },
        children: [new ImageRun({ data: fs.readFileSync(file), transformation: { width: W, height: H }, type })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        indent: { firstLine: 0 },
        spacing: { after: 120 },
        children: [new TextRun({ text: `Рисунок ${n} – ${caption}` })],
      }),
    );
    return n;
  }
  nextFig() {
    return this.fig + 1;
  }
  nextTab() {
    return this.tab + 1;
  }
  nextLst() {
    return this.lst + 1;
  }

  // --- таблица: название над ней слева без отступа, строки не переносятся ---
  table(caption, header, rows, widthsCm, opts = {}) {
    const n = this.num("tab");
    const total = widthsCm.reduce((a, b) => a + b, 0);
    const widths = widthsCm.map((w) => Math.round(w * CM));
    const size = opts.size ?? 24;
    const border = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
    const borders = { top: border, bottom: border, left: border, right: border };
    const cell = (text, i, bold) =>
      new TableCell({
        width: { size: widths[i], type: WidthType.DXA },
        borders,
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 30, bottom: 30, left: 70, right: 70 },
        children: String(text)
          .split("\n")
          .map(
            (line) =>
              new Paragraph({
                indent: { firstLine: 0 },
                alignment: opts.alignCols?.[i] ?? AlignmentType.LEFT,
                spacing: { line: 240, lineRule: LineRuleType.AUTO },
                keepNext: true,
                children: runs(line, { size, bold }),
              }),
          ),
      });
    this.children.push(
      new Paragraph({
        indent: { firstLine: 0 },
        keepNext: true,
        spacing: { before: 120 },
        children: [new TextRun({ text: `Таблица ${n} – ${caption}` })],
      }),
      new Table({
        width: { size: Math.round(total * CM), type: WidthType.DXA },
        columnWidths: widths,
        rows: [
          new TableRow({ cantSplit: true, children: header.map((h, i) => cell(h, i, true)) }),
          ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, i, false)) })),
        ],
      }),
      new Paragraph({ indent: { firstLine: 0 }, spacing: { after: 60 }, children: [] }),
    );
    return n;
  }

  // --- листинг: «Листинг N – Название», моноширинный шрифт, одинарный интервал ---
  listing(caption, code, opts = {}) {
    const n = this.num("lst");
    this.children.push(
      new Paragraph({
        indent: { firstLine: 0 },
        keepNext: true,
        spacing: { before: 120 },
        children: [new TextRun({ text: `Листинг ${n} – ${caption}` })],
      }),
    );
    const lines = code.replace(/\t/g, "    ").replace(/\s+$/, "").split("\n");
    lines.forEach((line, i) =>
      this.children.push(
        new Paragraph({
          indent: { firstLine: 0 },
          alignment: AlignmentType.LEFT,
          spacing: { line: 240, lineRule: LineRuleType.AUTO, after: i === lines.length - 1 ? 160 : 0 },
          keepLines: true,
          children: [new TextRun({ text: line || " ", font: MONO, size: opts.size ?? 20 })],
        }),
      ),
    );
    return n;
  }

  // формула по центру, номер справа в круглых скобках: (1)
  formula(text) {
    this.frm = (this.frm || 0) + 1;
    this.children.push(
      new Paragraph({
        indent: { firstLine: 0 },
        spacing: { before: 120, after: 120 },
        tabStops: [{ type: "center", position: Math.round(8.25 * CM) }, { type: "right", position: Math.round(16.5 * CM) }],
        children: [new TextRun({ text: "\t" }), new TextRun({ text, italics: true }), new TextRun({ text: `\t(${this.frm})` })],
      }),
    );
    return this.frm;
  }
  where(text) {
    this.children.push(body(text, { noIndent: true }));
  }

  appendixStart(title) {
    const letter = "АБВГДЕЖИКЛМНПРСТУФХЦШЩЭЮЯ"[this.appendix];
    this.appendix += 1;
    this.appLetter = letter;
    this.appCount = 0;
    this.children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        pageBreakBefore: true,
        indent: { firstLine: 0 },
        children: [new TextRun({ text: `Приложение ${letter}`, bold: true })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        indent: { firstLine: 0 },
        spacing: { after: 240 },
        children: [new TextRun({ text: title, bold: true })],
      }),
    );
    return letter;
  }

  sources(list) {
    this.structural("Список использованных источников");
    list.forEach((s, i) => this.children.push(body(`${i + 1}. ${s}`)));
  }

  titlePage() {
    const empty = (n) => Array.from({ length: n }, () => new Paragraph({ indent: { firstLine: 0 }, children: [] }));
    const line = (left, right) =>
      new Paragraph({
        indent: { firstLine: 0 },
        tabStops: [{ type: "right", position: Math.round(16.5 * CM) }],
        children: [new TextRun(left), new TextRun("\t" + right)],
      });
    return [
      centered("Министерство науки и высшего образования Российской Федерации"),
      centered("Федеральное государственное бюджетное образовательное учреждение"),
      centered("высшего образования"),
      centered("«КУБАНСКИЙ ГОСУДАРСТВЕННЫЙ УНИВЕРСИТЕТ»", { bold: true }),
      centered("(ФГБОУ ВО «КубГУ»)"),
      ...empty(1),
      centered("Факультет компьютерных технологий и прикладной математики"),
      centered("Кафедра вычислительных технологий"),
      ...empty(4),
      centered("ОТЧЁТ", { bold: true }),
      centered(`о выполнении лабораторной работы № ${this.number}`),
      centered(`«${this.title}»`, { bold: true }),
      centered(`Дисциплина: ${DISCIPLINE}`),
      ...empty(3),
      line("Работу выполнил ____________________", STUDENT),
      line("Группа ФИ 41/2, 4 курс", ""),
      new Paragraph({
        indent: { firstLine: 0 },
        alignment: AlignmentType.JUSTIFIED,
        children: [new TextRun("Направление подготовки: 02.03.02 Фундаментальная информатика и информационные технологии")],
      }),
      ...empty(1),
      line("Преподаватель ____________________", TEACHER),
      ...empty(3),
      centered("Краснодар"),
      centered("2026"),
    ];
  }

  async save() {
    const tocTitle = new Paragraph({
      alignment: AlignmentType.CENTER,
      pageBreakBefore: true,
      indent: { firstLine: 0 },
      spacing: { after: 240 },
      children: [new TextRun({ text: "Содержание", bold: true })],
    });
    const doc = new Document({
      features: { updateFields: true },
      styles: {
        default: {
          document: {
            run: { font: FONT, size: PT14 },
            paragraph: { spacing: { line: 360, lineRule: LineRuleType.AUTO, before: 0, after: 0 } },
          },
        },
        paragraphStyles: [
          {
            id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
            run: { font: FONT, size: PT14, bold: true, color: "000000" },
            paragraph: { outlineLevel: 0, spacing: { line: 360 } },
          },
          {
            id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
            run: { font: FONT, size: PT14, bold: true, color: "000000" },
            paragraph: { outlineLevel: 1, spacing: { line: 360 } },
          },
        ],
      },
      sections: [
        {
          properties: {
            page: {
              size: { width: 11906, height: 16838 },
              margin: { left: 30 * 56.7, right: 15 * 56.7, top: 20 * 56.7, bottom: 20 * 56.7, footer: 10 * 56.7 },
            },
            titlePage: true,
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  indent: { firstLine: 0 },
                  children: [new TextRun({ children: [PageNumber.CURRENT] })],
                }),
              ],
            }),
            first: new Footer({ children: [new Paragraph({ children: [] })] }),
          },
          children: [
            ...this.titlePage(),
            tocTitle,
            new TableOfContents("Содержание", { hyperlink: true, headingStyleRange: "1-2" }),
            ...this.children,
          ],
        },
      ],
    });
    fs.mkdirSync(path.dirname(this.out), { recursive: true });
    fs.writeFileSync(this.out, await Packer.toBuffer(doc));
    console.log("saved", this.out);
  }
}

module.exports = { Report, STUDENT, TEACHER };
