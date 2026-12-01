"use client";

import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  AlertTriangle,
  HelpCircle,
} from "lucide-react";
import type { OptionKey, QuizQuestion } from "@/lib/types";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

const CATEGORY_LABELS: Record<
  QuizQuestion["category"],
  { label: string; color: string }
> = {
  caso_practico: {
    label: "Caso práctico",
    color: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  excepcion: {
    label: "Excepción / Trampa",
    color: "bg-amber-100 text-amber-800 border-amber-200",
  },
  concepto_fino: {
    label: "Concepto fino",
    color: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
};

export function MirQuiz({ questions }: { questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<Record<number, OptionKey | undefined>>(
    {}
  );
  const [submitted, setSubmitted] = useState(false);
  const [mirScoring, setMirScoring] = useState(true);

  const toggleOption = (qId: number, opt: OptionKey) => {
    if (submitted) return;
    setAnswers((prev) => ({
      ...prev,
      [qId]: prev[qId] === opt ? undefined : opt,
    }));
  };

  const resetQuiz = () => {
    setAnswers({});
    setSubmitted(false);
  };

  const answeredCount = Object.values(answers).filter(Boolean).length;

  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;

  if (submitted) {
    for (const q of questions) {
      const userAns = answers[q.id];
      if (!userAns) blankCount++;
      else if (userAns === q.correct) correctCount++;
      else wrongCount++;
    }
  }

  const maxMirPoints = questions.length * 3;
  const mirPoints = correctCount * 3 - wrongCount;
  const scoreOutOf10 = mirScoring
    ? Math.max(0, (mirPoints / maxMirPoints) * 10)
    : (correctCount / questions.length) * 10;

  return (
    <div className="space-y-6">
      {/* Barra superior del examen */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Examen Tipo Test — Nivel Oposición (MIR)
          </h2>
          <p className="text-sm text-slate-600">
            {questions.length} preguntas · Respondidas: {answeredCount}/
            {questions.length} (haz clic de nuevo en una opción para dejarla en
            blanco)
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={mirScoring}
            onChange={(e) => setMirScoring(e.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
          Baremo MIR (+3 acierto / -1 fallo)
        </label>
      </div>

      {/* Tarjeta de resultados al corregir */}
      {submitted && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
                <Award className="h-7 w-7" />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
                  Resultado del Examen
                </p>
                <p className="text-3xl font-extrabold text-slate-900">
                  {scoreOutOf10.toFixed(2)} / 10
                  {mirScoring && (
                    <span className="ml-2 text-base font-medium text-slate-600">
                      ({mirPoints} / {maxMirPoints} pts MIR)
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-sm font-semibold">
              <span className="rounded-lg bg-emerald-100 px-3 py-1.5 text-emerald-800">
                Aciertos: {correctCount}
              </span>
              <span className="rounded-lg bg-rose-100 px-3 py-1.5 text-rose-800">
                Fallos: {wrongCount}
              </span>
              <span className="rounded-lg bg-slate-200 px-3 py-1.5 text-slate-700">
                En blanco: {blankCount}
              </span>
              <button
                onClick={resetQuiz}
                className="no-print inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-slate-700 shadow-xs ring-1 ring-slate-300 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Repetir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Listado de preguntas */}
      <div className="space-y-5">
        {questions.map((q, index) => {
          const selected = answers[q.id];
          const isCorrect = submitted && selected === q.correct;
          const isWrong = submitted && selected && selected !== q.correct;
          const badge = CATEGORY_LABELS[q.category] || {
            label: "Pregunta MIR",
            color: "bg-slate-100 text-slate-700 border-slate-200",
          };

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.color}`}
                  >
                    {badge.label}
                  </span>
                </div>

                {submitted && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold">
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> Correcta
                      </span>
                    ) : isWrong ? (
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <XCircle className="h-4 w-4" /> Incorrecta (era{" "}
                        {q.correct})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <HelpCircle className="h-4 w-4" /> En blanco (era{" "}
                        {q.correct})
                      </span>
                    )}
                  </span>
                )}
              </div>

              <p className="mb-4 text-[15px] font-medium leading-relaxed text-slate-900">
                {q.question}
              </p>

              <div className="space-y-2.5">
                {OPTION_KEYS.map((key) => {
                  const isSelected = selected === key;
                  const isRightOpt = submitted && q.correct === key;
                  const isWrongSelected =
                    submitted && isSelected && q.correct !== key;

                  let style =
                    "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 text-slate-800";
                  if (!submitted && isSelected) {
                    style =
                      "border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-600";
                  } else if (isRightOpt) {
                    style =
                      "border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500";
                  } else if (isWrongSelected) {
                    style =
                      "border-rose-500 bg-rose-50 text-rose-950 ring-1 ring-rose-500";
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={submitted}
                      onClick={() => toggleOption(q.id, key)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition ${style}`}
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 bg-white/80 text-xs font-bold">
                        {key}
                      </span>
                      <span className="leading-relaxed">{q.options[key]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Solucionario comentado de esta pregunta */}
              {submitted && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="mb-2 flex items-center gap-1.5 font-bold text-slate-900">
                    <AlertTriangle className="h-4 w-4 text-indigo-600" />
                    Solucionario comentado (Correcta: {q.correct})
                  </div>
                  <p className="mb-3 text-slate-700">{q.explanation}</p>
                  <div className="space-y-1.5 border-t border-slate-200 pt-2.5 text-xs text-slate-600">
                    {OPTION_KEYS.map((key) => (
                      <p key={key}>
                        <strong
                          className={
                            key === q.correct
                              ? "text-emerald-700"
                              : "text-slate-800"
                          }
                        >
                          Opción {key}:
                        </strong>{" "}
                        {q.distractorAnalysis?.[key] || "—"}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Botón corregir */}
      {!submitted && (
        <div className="no-print flex justify-end pt-2">
          <button
            type="button"
            onClick={() => {
              setSubmitted(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <CheckCircle2 className="h-5 w-5" />
            Corregir examen y ver solucionario comentado
          </button>
        </div>
      )}
    </div>
  );
}
