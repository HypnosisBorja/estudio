"use client";

export async function extractTextFromPdf(
  file: File,
  onProgress?: (currentPage: number, totalPages: number) => void
): Promise<{ text: string; numPages: number }> {
  const pdfjs = await import("pdfjs-dist");

  // Worker empaquetado localmente con Next.js (no depende de CDN externo ni unpkg)
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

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
