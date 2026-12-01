import type { QuotaInfo } from "./types";

const GLOBAL_LIMIT = Number(process.env.DAILY_GLOBAL_LIMIT || 20);
const IP_LIMIT = Number(process.env.DAILY_IP_LIMIT || 3);

// Fallback en memoria para desarrollo local cuando no hay Upstash configurado
const memoryStore = new Map<string, number>();

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

function hasUpstash(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

async function upstashCommand<T>(command: (string | number)[]): Promise<T> {
  const url = process.env.UPSTASH_REDIS_REST_URL!;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });

  if (!res.ok) {
    throw new Error(`Error de Upstash Redis (${res.status})`);
  }

  const json = (await res.json()) as { result: T };
  return json.result;
}

async function getCount(key: string): Promise<number> {
  if (hasUpstash()) {
    const val = await upstashCommand<string | number | null>(["GET", key]);
    return val ? Number(val) : 0;
  }
  return memoryStore.get(key) || 0;
}

async function incrementCount(key: string): Promise<number> {
  if (hasUpstash()) {
    const next = await upstashCommand<number>(["INCR", key]);
    if (next === 1) {
      // Expira en 26 horas para cubrir cambios de huso horario
      await upstashCommand(["EXPIRE", key, 93600]);
    }
    return next;
  }
  const next = (memoryStore.get(key) || 0) + 1;
  memoryStore.set(key, next);
  return next;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "local";
}

export async function getQuotaStatus(ip?: string): Promise<QuotaInfo> {
  const today = getTodayKey();
  const globalKey = `quota:global:${today}`;
  const used = await getCount(globalKey);
  const ipUsed = ip ? await getCount(`quota:ip:${today}:${ip}`) : undefined;

  return {
    used,
    limit: GLOBAL_LIMIT,
    remaining: Math.max(0, GLOBAL_LIMIT - used),
    ipUsed,
    ipLimit: IP_LIMIT,
    storage: hasUpstash() ? "upstash" : "memory",
  };
}

export async function consumeQuota(
  ip: string
): Promise<{ allowed: boolean; reason?: string; quota: QuotaInfo }> {
  const today = getTodayKey();
  const globalKey = `quota:global:${today}`;
  const ipKey = `quota:ip:${today}:${ip}`;

  const currentGlobal = await getCount(globalKey);
  if (currentGlobal >= GLOBAL_LIMIT) {
    return {
      allowed: false,
      reason: `Se ha alcanzado el límite gratuito global de ${GLOBAL_LIMIT} documentos por hoy. Vuelve mañana.`,
      quota: await getQuotaStatus(ip),
    };
  }

  const currentIp = await getCount(ipKey);
  if (currentIp >= IP_LIMIT) {
    return {
      allowed: false,
      reason: `Has alcanzado el límite de ${IP_LIMIT} documentos gratuitos por persona al día para dejar hueco a otros usuarios. Vuelve mañana.`,
      quota: await getQuotaStatus(ip),
    };
  }

  await incrementCount(globalKey);
  await incrementCount(ipKey);

  return {
    allowed: true,
    quota: await getQuotaStatus(ip),
  };
}
