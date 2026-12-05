import { NextRequest, NextResponse } from "next/server";
import { medusa, StoreError } from "../../../lib/medusa";

function failure(error: unknown) {
  if (error instanceof StoreError && error.status < 500) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "Las reseñas no están disponibles en este momento." }, { status: 503 });
}

export async function GET(request: NextRequest) {
  const product = request.nextUrl.searchParams.get("producto");
  if (!product || !/^prod_[A-Za-z0-9]+$/.test(product)) {
    return NextResponse.json({ error: "Producto inválido." }, { status: 400 });
  }
  try {
    return NextResponse.json(await medusa(`/resenas?producto=${product}`));
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== (process.env.STOREFRONT_URL || new URL(request.url).origin)) {
    return NextResponse.json({ error: "Origen inválido." }, { status: 403 });
  }
  let input: object;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }
  try {
    return NextResponse.json(await medusa("/resenas", input), { status: 201 });
  } catch (error) {
    return failure(error);
  }
}
