interface GeminiOptions {
  systemInstruction: string;
  userPrompt: string;
  jsonMode?: boolean;
  temperature?: number;
  maxOutputTokens?: number;
}

export async function callGemini({
  systemInstruction,
  userPrompt,
  jsonMode = false,
  temperature = 0.25,
  maxOutputTokens = 8192,
}: GeminiOptions): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "tu_clave_de_gemini_aqui") {
    throw new Error(
      "Falta configurar GEMINI_API_KEY en el archivo .env.local (puedes obtener una gratis en https://aistudio.google.com/apikey)."
    );
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body: Record<string, unknown> = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature,
      maxOutputTokens,
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    if (response.status === 429) {
      throw new Error(
        "El servicio gratuito de IA ha recibido demasiadas peticiones este minuto. Espera 30 segundos y vuelve a intentarlo."
      );
    }
    throw new Error(
      `Error al conectar con Gemini (${response.status}): ${errText.slice(0, 300)}`
    );
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
      finishReason?: string;
    }>;
  };

  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("El modelo no devolvió contenido. Intenta de nuevo.");
  }

  return text;
}
