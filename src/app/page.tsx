"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  FileUp,
  Sparkles,
  FileText,
  BrainCircuit,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  RotateCcw,
} from "lucide-react";
import { extractTextFromPdf } from "@/lib/pdf";
import type { QuotaInfo, StudyPackage } from "@/lib/types";
import { StudyNotesView } from "@/components/StudyNotesView";
import { MirQuiz } from "@/components/MirQuiz";

type InputMode = "pdf" | "text";
type PipelineStep = 0 | 1 | 2 | 3;

export default function HomePage() {
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [inputMode, setInputMode] = useState<InputMode>("pdf");
  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [pdfMeta, setPdfMeta] = useState<{
    name: string;
    pages: number;
    chars: number;
  } | null>(null);
  const [readingPdf, setReadingPdf] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [questionCount, setQuestionCount] = useState(15);

  const [step, setStep] = useState<PipelineStep>(0);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [result, setResult] = useState<StudyPackage | null>(null);
  const [activeTab, setActiveTab] = useState<"notes" | "quiz">("notes");

  const fetchQuota = async () => {
    try {
      const res = await fetch("/api/quota", { cache: "no-store" });
      if (res.ok) {
        setQuota((await res.json()) as QuotaInfo);
      }
    } catch {
      // Silencioso en carga inicial
    }
  };

  useEffect(() => {
    fetchQuota();
  }, []);

  const handlePdfUpload = async (file: File) => {
    setError(null);
    setWarning(null);
    setReadingPdf("Leyendo páginas del PDF...");
    try {
      const { text, numPages } = await extractTextFromPdf(file, (cur, tot) => {
        setReadingPdf(`Leyendo página ${cur} de ${tot}...`);
      });

      if (!text || text.length < 150) {
        setError(
          "No se pudo extraer texto suficiente de este PDF. Es posible que sea un PDF escaneado como imagen (sin texto seleccionable)."
        );
        setPdfMeta(null);
        setRawText("");
        return;
      }

      const cleanName = file.name.replace(/\.pdf$/i, "");
      setTitle((prev) => prev || cleanName);
      setRawText(text);
      setPdfMeta({ name: file.name, pages: numPages, chars: text.length });
    } catch (err) {
      setError(
        err instanceof Error
          ? `Error al leer el PDF: ${err.message}`
          : "Error al leer el PDF."
      );
    } finally {
      setReadingPdf(null);
    }
  };

  const handleGenerate = async () => {
    setError(null);
    setWarning(null);

    if (!rawText.trim() || rawText.trim().length < 150) {
      setError("Sube un PDF válido o pega al menos 150 caracteres de texto.");
      return;
    }

    const docTitle = title.trim() || "Tema de estudio";

    try {
      // PASO 1: Extracción exhaustiva (consume 1 uso de cuota)
      setStep(1);
      const res1 = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: docTitle, text: rawText }),
      });
      const data1 = await res1.json();
      if (!res1.ok) {
        if (data1.quota) setQuota(data1.quota);
        throw new Error(data1.error || "Error en el Paso 1.");
      }
      if (data1.quota) setQuota(data1.quota);
      if (data1.truncated) {
        setWarning(
          "El documento era muy extenso y se procesaron los primeros 120.000 caracteres (~40 páginas)."
        );
      }

      // PASO 2: Redacción de apuntes autosuficientes
      setStep(2);
      const res2 = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: docTitle, inventory: data1.inventory }),
      });
      const data2 = await res2.json();
      if (!res2.ok) {
        throw new Error(data2.error || "Error en el Paso 2.");
      }

      // PASO 3: Examen tipo test nivel MIR
      setStep(3);
      const res3 = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: docTitle,
          notesMarkdown: data2.notesMarkdown,
          questionCount,
        }),
      });
      const data3 = await res3.json();
      if (!res3.ok) {
        throw new Error(data3.error || "Error en el Paso 3.");
      }

      setResult({
        title: docTitle,
        notesMarkdown: data2.notesMarkdown,
        quiz: data3.quiz,
        charCount: data1.processedChars,
      });
      setActiveTab("notes");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ocurrió un error inesperado."
      );
    } finally {
      setStep(0);
    }
  };

  const resetAll = () => {
    setResult(null);
    setError(null);
    setWarning(null);
    setPdfMeta(null);
    setRawText("");
    setTitle("");
    fetchQuota();
  };

  const isBusy = step > 0 || Boolean(readingPdf);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Cabecera */}
      <header className="no-print mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              EstudioPro MIR
            </h1>
            <p className="text-xs text-slate-500">
              Apuntes sin lagunas + Examen tipo test nivel oposición
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {quota && (
            <div className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
              Cupo gratuito hoy:{" "}
              <span
                className={
                  quota.remaining > 0 ? "text-emerald-700" : "text-rose-600"
                }
              >
                {quota.remaining} / {quota.limit}
              </span>
            </div>
          )}

          {result && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nuevo documento
            </button>
          )}
        </div>
      </header>

      {/* Vista de carga / entrada */}
      {!result ? (
        <main className="space-y-6">
          {/* Aviso de privacidad del tier gratuito */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Herramienta gratuita de estudio:</strong> evita subir
              documentos confidenciales, datos personales o historias clínicas
              reales. Límite compartido: {quota?.limit ?? 20} documentos/día
              (máx. {quota?.ipLimit ?? 3} por persona).
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            {/* Selector PDF / Texto */}
            <div className="mb-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (inputMode === "pdf") {
                    fileInputRef.current?.click();
                  } else {
                    setInputMode("pdf");
                  }
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  inputMode === "pdf"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <FileUp className="h-4 w-4" />
                Subir PDF
              </button>
              <button
                type="button"
                onClick={() => setInputMode("text")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  inputMode === "text"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <FileText className="h-4 w-4" />
                Pegar texto / apuntes
              </button>
            </div>

            {/* Título */}
            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Título del tema (opcional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Tema 4: Insuficiencia Cardíaca / Arquitectura de Microservicios"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {/* Zona PDF o Textarea */}
            {inputMode === "pdf" ? (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                  if (isBusy) return;
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    if (
                      file.type === "application/pdf" ||
                      file.name.toLowerCase().endsWith(".pdf")
                    ) {
                      handlePdfUpload(file);
                    } else {
                      setError("Por favor, sube un archivo en formato PDF (.pdf).");
                    }
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-50/70"
                    : "border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30"
                }`}
              >
                <FileUp className="mb-3 h-9 w-9 text-indigo-500" />
                <span className="text-sm font-semibold text-slate-800">
                  {readingPdf
                    ? readingPdf
                    : pdfMeta
                    ? `${pdfMeta.name} (${pdfMeta.pages} págs · ${pdfMeta.chars.toLocaleString()} caracteres)`
                    : "Haz clic aquí o arrastra un archivo PDF"}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  El PDF se lee en tu navegador (hasta ~40 páginas de texto)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  disabled={isBusy}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePdfUpload(file);
                    e.target.value = "";
                  }}
                />
              </label>
            ) : (
              <div>
                <textarea
                  rows={10}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Pega aquí el artículo, documentación o apuntes completos..."
                  className="w-full rounded-xl border border-slate-200 p-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {rawText.length.toLocaleString()} caracteres
                </p>
              </div>
            )}

            {/* Opciones + Botón generar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-slate-600">
                  Preguntas del test MIR:
                </span>
                {[10, 15, 20].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuestionCount(n)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                      questionCount === n
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={isBusy || rawText.trim().length < 150}
                onClick={handleGenerate}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Procesando...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generar apuntes + Examen MIR
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Progreso de los 3 pasos */}
          {step > 0 && (
            <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
              <p className="mb-4 text-sm font-bold text-slate-900">
                Pipeline inteligente en 3 pasos (para máxima precisión):
              </p>
              <div className="space-y-3">
                {[
                  {
                    id: 1,
                    label:
                      "Paso 1/3 — Extrayendo inventario exhaustivo (conceptos, cifras y excepciones)",
                  },
                  {
                    id: 2,
                    label:
                      "Paso 2/3 — Redactando apuntes limpios, tablas comparativas y glosario",
                  },
                  {
                    id: 3,
                    label:
                      "Paso 3/3 — Diseñando examen tipo test nivel oposición (MIR) y solucionario",
                  },
                ].map((s) => {
                  const done = step > s.id;
                  const active = step === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${
                        active
                          ? "bg-indigo-50 font-semibold text-indigo-900"
                          : done
                          ? "bg-emerald-50/70 text-emerald-800"
                          : "bg-slate-50 text-slate-400"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      ) : active ? (
                        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-indigo-600" />
                      ) : (
                        <span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-300" />
                      )}
                      <span>{s.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}
        </main>
      ) : (
        /* Vista de resultados: Pestañas Apuntes / Examen MIR */
        <main className="space-y-6">
          {warning && (
            <div className="no-print rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              {warning}
            </div>
          )}

          <div className="no-print flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab("notes")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                activeTab === "notes"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Apuntes de Estudio
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("quiz")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                activeTab === "quiz"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <BrainCircuit className="h-4 w-4" />
              Examen MIR Interactivo ({result.quiz.length} preguntas)
            </button>
          </div>

          {activeTab === "notes" ? (
            <StudyNotesView
              title={result.title}
              notesMarkdown={result.notesMarkdown}
              quiz={result.quiz}
            />
          ) : (
            <MirQuiz questions={result.quiz} />
          )}
        </main>
      )}
    </div>
  );
}
