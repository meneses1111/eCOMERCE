import { NextRequest, NextResponse } from "next/server";
import { medusa, StoreError } from "../../../lib/medusa";
import { Tracking } from "../../../lib/types";

export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();
    if (typeof code !== "string" || code.length > 150) return NextResponse.json({ error: "Código inválido." }, { status: 400 });
    const result = await medusa<Tracking>(`/rastreo?codigo=${encodeURIComponent(code)}`);
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof StoreError && error.status === 404) {
      return NextResponse.json({ error: "No encontramos un pedido con ese código." }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json({ error: "El seguimiento no está disponible en este momento." }, { status: 503 });
  }
}
