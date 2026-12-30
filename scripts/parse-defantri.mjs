import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function decodeHtml(str) {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

function cleanText(html, stripMath = false) {
  let s = html;
  if (stripMath) {
    s = s.replace(/<mjx-container[\s\S]*?<\/mjx-container>/gi, ' ');
  }
  return decodeHtml(
    s
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/?(?:p|div|span|b|strong|i|em|u|sup|sub|font|li|ol|ul|blockquote)[^>]*>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

const SKIP_RE =
  /perhatikan\s+(?:gambar|tabel|diagram|grafik|bagan|peta|denah|ilustrasi|foto|infografis)|gambar\s+(?:berikut|di\s+(?:atas|bawah|samping))|tabel\s+(?:berikut|di\s+(?:atas|bawah))/i;

export function parseDefantriHtml(rawHtml, sourceLabel) {
  // Split by question blocks marked by <h4> or <h3> or "No. X" heading before quiz options.
  const headingRe = /<h[34][^>]*>\s*(\d+)\.\s*(?:Contoh\s+|Latihan\s+|TO\s+)?Soal\s+[^<]*<\/h[34]>([\s\S]*?)(?=<h[34][^>]*>\s*\d+\.\s*(?:Contoh\s+|Latihan\s+|TO\s+)?Soal|<div[^>]*class=["']?post-footer|<div[^>]*id=["']?comments|$)/gi;

  const items = [];
  let hm;
  while ((hm = headingRe.exec(rawHtml)) !== null) {
    const block = hm[2];

    const firstLabel = block.search(/<label\b/i);
    if (firstLabel < 0) continue;

    const stemHtml = block.slice(0, firstLabel);
    if (/<img\b|<table\b|<svg\b|<mjx-container\b/i.test(stemHtml)) continue;

    const stem = cleanText(stemHtml);
    if (stem.length < 20 || stem.length > 680) continue;
    if (SKIP_RE.test(stem)) continue;

    const labelRe = /<label\b[^>]*>([\s\S]*?)<\/label>/gi;
    const opts = [];
    let correctText = null;
    let lm;
    while ((lm = labelRe.exec(block)) !== null) {
      const lHtml = lm[1];
      const inputMatch = lHtml.match(/<input[^>]*type=["']?radio["']?[^>]*value=["']?([^"'\s>]+)["']?[^>]*>/i);
      if (!inputMatch) continue;
      if (/<img\b|<table\b|<svg\b/i.test(lHtml)) {
        correctText = null;
        opts.length = 0;
        break;
      }

      const rawOpt = lHtml.replace(/<input[^>]*>/gi, '');
      // Check if option body has MathJax beyond just the leading (A)-(E) label.
      const withoutLeadingMjx = rawOpt.replace(/^\s*(?:<div[^>]*>\s*)?<mjx-container[\s\S]*?<\/mjx-container>/i, '');
      if (/<mjx-container\b/i.test(withoutLeadingMjx)) {
        correctText = null;
        opts.length = 0;
        break;
      }

      let text = cleanText(rawOpt, true);
      text = text.replace(/^\(?[A-E]\)?[.)]\s*/i, '').trim();
      if (!text || text.length > 260) continue;

      opts.push(text);
      if (/^correct$/i.test(inputMatch[1])) {
        correctText = text;
      }
    }

    if (!correctText || opts.length < 4) continue;
    const uniqueOpts = [...new Set(opts)];
    if (!uniqueOpts.includes(correctText) || uniqueOpts.length < 4) continue;

    // Keep 4 options: correct + first 3 distinct distractors.
    const distractors = uniqueOpts.filter((o) => o !== correctText).slice(0, 3);
    const finalOpts = [correctText, ...distractors];
    // Deterministic rotation based on prompt length so correct answer isn't always index 0.
    const shift = stem.length % 4;
    const rotated = finalOpts.map((_, idx) => finalOpts[(idx + shift) % 4]);

    items.push({
      prompt: stem,
      options: rotated,
      correctAnswer: correctText,
      sourceLabel,
    });
  }

  return items;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const manifestPath = process.argv[2];
  if (!manifestPath) {
    console.error('Usage: node scripts/parse-defantri.mjs <manifest.json>');
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const outDir = path.join(process.cwd(), 'imports', 'semester2-bank');
  fs.mkdirSync(outDir, { recursive: true });

  let total = 0;
  for (const entry of manifest) {
    const rawJson = JSON.parse(fs.readFileSync(entry.file, 'utf8'));
    const items = parseDefantriHtml(rawJson.rawHtml || '', entry.sourceLabel);
    if (items.length > 0) {
      fs.writeFileSync(
        path.join(outDir, entry.outName),
        JSON.stringify(items, null, 2)
      );
      total += items.length;
    }
    console.log(`${entry.outName}: ${items.length} soal bersih`);
  }
  console.log(`TOTAL DEFANTRI PARSED: ${total} soal`);
}
