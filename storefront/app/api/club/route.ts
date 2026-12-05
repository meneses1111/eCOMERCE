import { NextRequest, NextResponse } from "next/server";
import { medusa, StoreError } from "../../../lib/medusa";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== (process.env.STOREFRONT_URL || new URL(request.url).origin)) {
    return NextResponse.json({ error: "Origen inválido." }, { status: 403 });
  }
  try {
    const { email, consent } = await request.json();
    return NextResponse.json(await medusa("/club", { email, consent }));
  } catch (error) {
    if (error instanceof StoreError && error.status < 500) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return NextResponse.json({ error: "El registro está temporalmente fuera de servicio." }, { status: 503 });
  }
}
