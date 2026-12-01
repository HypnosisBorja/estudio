import { NextResponse } from "next/server";
import { callGemini } from "@/lib/gemini";
import { STEP3_QUIZ_SYSTEM } from "@/lib/prompts";
import type { QuizQuestion } from "@/lib/types";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      title?: string;
      notesMarkdown?: string;
      questionCount?: number;
    };

    const title = (body.title || "Documento de estudio").trim().slice(0, 140);
    const notesMarkdown = (body.notesMarkdown || "").trim();
    const questionCount = Math.min(20, Math.max(5, Number(body.questionCount) || 15));

    if (!notesMarkdown) {
      return NextResponse.json(
        { error: "Faltan los apuntes del Paso 2 para generar el examen." },
        { status: 400 }
      );
    }

    const rawJson = await callGemini({
      systemInstruction: STEP3_QUIZ_SYSTEM,
      userPrompt: `TÍTULO: ${title}\nNÚMERO EXACTO DE PREGUNTAS A GENERAR: ${questionCount}\n\nAPUNTES COMPLETOS (ÚNICA FUENTE DE VERDAD):\n${notesMarkdown}`,
      jsonMode: true,
      temperature: 0.35,
      maxOutputTokens: 8192,
    });

    const parsed = JSON.parse(rawJson) as { questions?: QuizQuestion[] };
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error("El modelo no devolvió preguntas válidas en JSON.");
    }

    return NextResponse.json({ quiz: parsed.questions });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Error en el Paso 3 (Generación de examen MIR)";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
