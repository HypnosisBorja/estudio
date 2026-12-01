"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Download, Printer } from "lucide-react";
import type { OptionKey, QuizQuestion } from "@/lib/types";

function buildFullMarkdownExport(
  title: string,
  notesMarkdown: string,
  quiz: QuizQuestion[]
): string {
  const keys: OptionKey[] = ["A", "B", "C", "D"];

  const quizBlock = quiz
    .map((q, idx) => {
      const opts = keys.map((k) => `- **${k})** ${q.options[k]}`).join("\n");
      return `### Pregunta ${idx + 1}\n${q.question}\n\n${opts}`;
    })
    .join("\n\n");

  const solutionsBlock = quiz
    .map((q, idx) => {
      const analysis = keys
        .map((k) => `  - **${k}:** ${q.distractorAnalysis?.[k] || "—"}`)
        .join("\n");
      return `- **Pregunta ${idx + 1} → Respuesta correcta: ${q.correct}**\n  - *Explicación:* ${q.explanation}\n${analysis}`;
    })
    .join("\n\n");

  return `${notesMarkdown}\n\n---\n\n# Examen Tipo Test (Nivel Oposición / MIR)\n\n${quizBlock}\n\n---\n\n# Solucionario Comentado (${title})\n\n${solutionsBlock}\n`;
}

export function StudyNotesView({
  title,
  notesMarkdown,
  quiz,
}: {
  title: string;
  notesMarkdown: string;
  quiz: QuizQuestion[];
}) {
  const handleDownloadMd = () => {
    const fullContent = buildFullMarkdownExport(title, notesMarkdown, quiz);
    const blob = new Blob([fullContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = title
      .toLowerCase()
      .replace(/[^a-z0-9áéíóúñ]+/gi, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${safeName || "apuntes"}-resumen-estudio.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDownloadMd}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Descargar completo (.md)
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-slate-800"
        >
          <Printer className="h-4 w-4" />
          Imprimir / Guardar PDF
        </button>
      </div>

      <article className="print-full prose prose-slate max-w-none rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10 prose-headings:scroll-mt-16 prose-h1:text-2xl prose-h2:border-b prose-h2:border-slate-200 prose-h2:pb-2 prose-h2:text-xl prose-blockquote:rounded-r-xl prose-blockquote:border-l-4 prose-blockquote:border-amber-500 prose-blockquote:bg-amber-50/70 prose-blockquote:py-1 prose-blockquote:pr-4 prose-table:text-sm prose-th:bg-slate-100">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {notesMarkdown}
        </ReactMarkdown>
      </article>
    </div>
  );
}
