import { NextResponse } from "next/server";
import { callGemini } from "@/lib/gemini";
import { STEP2_NOTES_SYSTEM } from "@/lib/prompts";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      title?: string;
      inventory?: string;
    };

    const title = (body.title || "Documento de estudio").trim().slice(0, 140);
    const inventory = (body.inventory || "").trim();

    if (!inventory) {
      return NextResponse.json(
        { error: "Falta el inventario del Paso 1." },
        { status: 400 }
      );
    }

    const notesMarkdown = await callGemini({
      systemInstruction: STEP2_NOTES_SYSTEM,
      userPrompt: `TÍTULO: ${title}\n\nINVENTARIO EXHAUSTIVO DE CONOCIMIENTO (CERO LAGUNAS):\n${inventory}`,
      temperature: 0.25,
      maxOutputTokens: 8192,
    });

    return NextResponse.json({ notesMarkdown });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Error en el Paso 2 (Redacción de apuntes)";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
