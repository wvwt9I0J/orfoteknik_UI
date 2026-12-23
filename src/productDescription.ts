export type ParsedDescription = {
  lead: string;
  highlights: string[];
  sections: Array<{ heading?: string; paragraphs: string[] }>;
  technicalBullets: string[];
  boxContents: string[];
  quickSpecs: Array<{ label: string; value: string }>;
};

const cleanNoise = (text: string) =>
  text
    .replace(/\s*KARŞILAŞTIRMA TABLOSU\s*$/i, '')
    .replace(/\s*KUTU İÇERİĞİ\s*$/i, '')
    .replace(/\[\d+\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

const extractQuickSpecs = (title: string, combined: string): Array<{ label: string; value: string }> => {
  const specs: Array<{ label: string; value: string }> = [];
  const source = `${title} ${combined}`;

  const sensorMatch = source.match(/(\d+(?:\/\d+(?:\.\d+)?)?\s*inç\s*CMOS)/i);
  if (sensorMatch) specs.push({ label: 'Sensör', value: sensorMatch[1] });

  const mpMatch = source.match(/(\d{2,3})\s*MP\b/i);
  if (mpMatch) specs.push({ label: 'Çözünürlük', value: `${mpMatch[1]} MP` });

  const videoMatch = source.match(/(4K\/\d+\s*fps(?:\s*HDR)?|8K\s*çözünürl[üu][ğg]e|2\.7K\s*Dikey)/i);
  if (videoMatch) specs.push({ label: 'Video', value: videoMatch[1] });

  const apertureMatch = source.match(/(f\/\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?)/i);
  if (apertureMatch) specs.push({ label: 'Diyafram', value: apertureMatch[1].replace(',', '.') });

  if (/(lens|objektif|f\/|tele|geniş\s*açı|kamera|makine|film)/i.test(source)) {
    const focalMatch = source.match(/(\d{2,3}(?:-\d{2,3})?\s*mm)\b/i);
    if (focalMatch) specs.push({ label: 'Odak', value: focalMatch[1] });
  }

  const storageMatch = source.match(/(\d+\s*GB\s*dahili\s*depolama)/i);
  if (storageMatch) specs.push({ label: 'Depolama', value: storageMatch[1].replace(/dahili depolama/i, 'Dahili') });

  const flightMatch = source.match(/(\d{2})\s*dakikaya\s*kadar\s*(?:uçuş|süre)/i);
  if (flightMatch) specs.push({ label: 'Uçuş Süresi', value: `${flightMatch[1]} dk` });

  const expMatch = source.match(/(\d{2})\s*Poz\b/i);
  if (expMatch) specs.push({ label: 'Film', value: `${expMatch[1]} Poz` });

  const warrantyMatch = source.match(/\(([^)]*Garantili)\)/i);
  if (warrantyMatch) specs.push({ label: 'Garanti', value: warrantyMatch[1] });

  return specs.slice(0, 6);
};

export function parseProductDescription(title: string, rawLines: string[]): ParsedDescription {
  const cleanedLines = rawLines.map(cleanNoise).filter(Boolean);
  const combined = cleanedLines.join('\n');
  const quickSpecs = extractQuickSpecs(title, combined);

  const technicalBullets: string[] = [];
  const boxContents: string[] = [];
  const highlights: string[] = [];
  const sections: Array<{ heading?: string; paragraphs: string[] }> = [];

  if (!cleanedLines.length) {
    return { lead: '', highlights, sections, technicalBullets, boxContents, quickSpecs };
  }

  // Case A: Vendor text packed with mid-dot bullets (·) like Ayex / accessories
  if (combined.includes('·')) {
    let working = combined;
    const boxSplit = working.split(/Kutu\s+İçeriği\s*:?/i);
    if (boxSplit.length > 1) {
      boxContents.push(
        ...boxSplit[1]
          .split('·')
          .map((s) => s.trim())
          .filter((s) => s.length > 2),
      );
      working = boxSplit[0];
    }

    const techSplit = working.split(/Teknik\s+(?:Özellikleri?|Ayrıntılar)\s*:?/i);
    if (techSplit.length > 1) {
      for (let i = 1; i < techSplit.length; i++) {
        technicalBullets.push(
          ...techSplit[i]
            .split('·')
            .map((s) => s.trim())
            .filter((s) => s.length > 2),
        );
      }
      working = techSplit[0];
    }

    const prose = working.replace(/\s+/g, ' ').trim();
    const sentences = prose.match(/[^.!?]+[.!?]+/g) || (prose ? [prose] : []);
    const lead = sentences.slice(0, 2).join(' ').trim();
    const rest = sentences.slice(2).join(' ').trim();
    if (rest) {
      sections.push({ heading: 'Genel bakış', paragraphs: [rest] });
    }
    return { lead, highlights: technicalBullets.slice(0, 5), sections, technicalBullets, boxContents, quickSpecs };
  }

  // Case B: Multiple short clean lines (like Kodak Fun Saver)
  if (cleanedLines.length >= 4) {
    const lead = cleanedLines.slice(0, 2).join(' ');
    const bullets = cleanedLines.slice(2, 8);
    const remaining = cleanedLines.slice(8);
    if (remaining.length) {
      const grouped: string[] = [];
      for (let i = 0; i < remaining.length; i += 3) {
        grouped.push(remaining.slice(i, i + 3).join(' '));
      }
      sections.push({ heading: 'Detaylı bilgi', paragraphs: grouped });
    }
    return { lead, highlights: bullets, sections, technicalBullets, boxContents, quickSpecs };
  }

  // Case C: Giant single vendor text blob (like DJI Mini 5 Pro / Lito X1)
  const sentences = combined
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);

  const lead = sentences.slice(0, 2).join(' ');
  const bodySentences = sentences.slice(2);

  // Pull crisp factual sentences for quick highlights
  for (const s of bodySentences) {
    if (highlights.length >= 5) break;
    if (s.length <= 155 && /(\d|cmos|hdr|fps|km|gb|mah|mm|f\/|iso|lidAR|wi-fi|bluetooth|gram|gr\b)/i.test(s)) {
      highlights.push(s);
    }
  }

  // Group remaining sentences cleanly into short readable 2-sentence paragraphs
  const chunkSize = 2;
  let currentParagraphs: string[] = [];
  for (let i = 0; i < bodySentences.length; i += chunkSize) {
    const chunk = bodySentences.slice(i, i + chunkSize).join(' ').trim();
    if (chunk) currentParagraphs.push(chunk);
    if (currentParagraphs.length === 3) {
      sections.push({ paragraphs: currentParagraphs });
      currentParagraphs = [];
    }
  }
  if (currentParagraphs.length) {
    sections.push({ paragraphs: currentParagraphs });
  }

  return { lead, highlights, sections, technicalBullets, boxContents, quickSpecs };
}