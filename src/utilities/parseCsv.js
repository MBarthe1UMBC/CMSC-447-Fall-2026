export function parseCsv(text) {
  const lines = [];
  let row = [];
  let value = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        value += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(value);
      value = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(value);
      lines.push(row);
      row = [];
      value = '';
    } else {
      value += char;
    }
  }

  if (value !== '' || row.length > 0) {
    row.push(value);
    lines.push(row);
  }

  const filledLines = lines.filter((line) => line.some((cell) => cell.trim() !== ''));
  if (filledLines.length === 0) {
    return [];
  }

  const headers = filledLines[0].map((header) => header.trim());
  return filledLines.slice(1).map((line) =>
    Object.fromEntries(headers.map((header, index) => [header, (line[index] ?? '').trim()])),
  );
}