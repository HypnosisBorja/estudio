import { NextResponse } from "next/server";
import { getClientIp, getQuotaStatus } from "@/lib/quota";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    const quota = await getQuotaStatus(ip);
    return NextResponse.json(quota);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error consultando cuota";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
