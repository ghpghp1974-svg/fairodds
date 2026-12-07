/**
 * csv.ts — CSV export helper.
 *
 * Записва UTF-8 BOM за правилно четене на кирилица в Excel, ';' разделител,
 * изважда файла като download чрез Blob + anchor.
 */

export type CsvRow = (string | number | null | undefined)[];

function escapeCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  // Ако съдържа разделител, кавички или нов ред → загради в кавички + удвой кавичките
  if (/[;"\n\r]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

/** Генерира CSV низ от заглавия и редове. */
export function buildCsv(headers: string[], rows: CsvRow[]): string {
  const lines = [headers.map(escapeCell).join(";")];
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(";"));
  }
  return lines.join("\r\n");
}

/** Записва CSV файла като download в браузъра. */
export function downloadCsv(filename: string, headers: string[], rows: CsvRow[]): void {
  if (typeof window === "undefined") return;
  const csv = buildCsv(headers, rows);
  // Префикс BOM за Excel
  const bom = "\uFEFF";
  const blob = new Blob([bom + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Записва JSON файла като download в браузъра. */
export function downloadJson(filename: string, data: unknown): void {
  if (typeof window === "undefined") return;
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".json") ? filename : `${filename}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Копира текст в clipboard. Връща true при успех. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === "undefined" || !navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Парсва CSV текст в двумерен масив от стрингове.
 * Автоматично разпознава разделител (; , \t |).
 * Поддръжка: кавички, нови редове в кавички.
 */
export function parseCsvText(text: string): string[][] {
  // Детекция на разделител от първия ред
  const firstLine = text.split(/\r?\n/)[0] ?? "";
  let delimiter = ";";
  if (firstLine.includes(";")) delimiter = ";";
  else if (firstLine.includes(",")) delimiter = ",";
  else if (firstLine.includes("\t")) delimiter = "\t";
  else if (firstLine.includes("|")) delimiter = "|";

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = "";
      } else if (char === '\n' || char === '\r') {
        if (char === '\r' && text[i + 1] === '\n') i++;
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c !== "")) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = "";
      } else {
        currentCell += char;
      }
    }
  }
  // Last cell
  if (currentCell !== "" || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c !== "")) {
      rows.push(currentRow);
    }
  }
  return rows;
}

/**
 * Чете файл като текст. Връща Promise<string>.
 */
export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsText(file, "utf-8");
  });
}
