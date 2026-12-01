import { NextResponse } from "next/server";
import { callGemini } from "@/lib/gemini";
import { STEP1_EXTRACT_SYSTEM } from "@/lib/prompts";
import { consumeQuota, getClientIp } from "@/lib/quota";

export const maxDuration = 60;

const MAX_CHARS = 120_000;
const MIN_CHARS = 150;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      title?: string;
      text?: string;
    };

    const title = (body.title || "Documento de estudio").trim().slice(0, 140);
    const rawText = (body.text || "").trim();

    if (rawText.length < MIN_CHARS) {
      return NextResponse.json(
        {
          error:
            "El documento es demasiado corto (mínimo 150 caracteres). Si es un PDF escaneado como imagen, primero necesita OCR.",
        },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const quotaCheck = await consumeQuota(ip);
    if (!quotaCheck.allowed) {
      return NextResponse.json(
        { error: quotaCheck.reason, quota: quotaCheck.quota },
        { status: 429 }
      );
    }

    const truncated = rawText.length > MAX_CHARS;
    const textToProcess = truncated ? rawText.slice(0, MAX_CHARS) : rawText;

    const inventory = await callGemini({
      systemInstruction: STEP1_EXTRACT_SYSTEM,
      userPrompt: `TÍTULO DEL DOCUMENTO: ${title}\n\nCONTENIDO COMPLETO:\n${textToProcess}`,
      temperature: 0.15,
      maxOutputTokens: 8192,
    });

    return NextResponse.json({
      inventory,
      truncated,
      processedChars: textToProcess.length,
      quota: quotaCheck.quota,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error en el Paso 1 (Extracción)";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
