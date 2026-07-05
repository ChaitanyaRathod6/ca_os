import { SHEET_ID, PUB_SHEET_ID } from '../config/sheets';

export async function fetchSheetCsv(gid) {
  const urls = [
    `/api/sheets?gid=${gid}`,
    `https://docs.google.com/spreadsheets/d/e/${PUB_SHEET_ID}/pub?gid=${gid}&single=true&output=csv`,
  ];

  for (const url of urls) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) continue;
      const text = await resp.text();
      if (text && text.trim()) return text;
    } catch {
      continue;
    }
  }

  console.warn(`[sheets] Failed to fetch gid=${gid} from all sources`);
  return null;
}

export function parseCsv(csvText) {
  if (!csvText || !csvText.trim()) return [];

  const lines = splitCSVRows(csvText.trim());
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    if (values.length === 0) continue;

    const row = {};
    headers.forEach((h, idx) => {
      row[h] = idx < values.length ? values[idx] : '';
    });
    row._row = i + 1;
    rows.push(row);
  }

  return rows;
}

function splitCSVRows(text) {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      current += ch;
      if (ch === '"' && i + 1 < normalized.length && normalized[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
        current += ch;
      } else if (ch === '\n') {
        rows.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  if (current) rows.push(current);
  return rows;
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}