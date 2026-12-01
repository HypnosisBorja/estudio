"use client";

export async function extractTextFromPdf(
  file: File,
  onProgress?: (currentPage: number, totalPages: number) => void
): Promise<{ text: string; numPages: number }> {
  const pdfjs = await import("pdfjs-dist");

  // Worker desde CDN oficial coincidente con la versión instalada
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean);

    pageTexts.push(`--- Página ${pageNum} ---\n${strings.join(" ")}`);
    onProgress?.(pageNum, pdf.numPages);
  }

  return {
    text: pageTexts.join("\n\n").trim(),
    numPages: pdf.numPages,
  };
}
