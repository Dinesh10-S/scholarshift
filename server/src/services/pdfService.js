import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function extractPdfPages(buffer) {
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    isEvalSupported: false,
    disableFontFace: true,
    verbosity: 0
  });

  const pdf = await task.promise;
  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => (typeof item.str === 'string' ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    pages.push({ page: pageNumber, text });
  }

  return {
    pageCount: pdf.numPages,
    pages,
    fullText: pages.map((page) => `\n[PAGE ${page.page}]\n${page.text}`).join('\n').trim(),
    scanned: pages.every((page) => page.text.length < 20)
  };
}
