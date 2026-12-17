import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashPin } from "@/lib/pin";

export async function POST(req: Request) {
  try {
    const { tenantId, adminToken, newPin } = await req.json();
    const cleanPin = String(newPin ?? "").replace(/\D/g, "");

    if (!tenantId || !adminToken || cleanPin.length !== 4) {
      return NextResponse.json(
        { error: "Datos inválidos. El PIN debe ser de 4 dígitos." },
        { status: 400 }
      );
    }

    const hashedPin = hashPin(cleanPin);

    const { error } = await supabaseAdmin
      .from("tenants")
      .update({ admin_pin: hashedPin })
      .eq("id", tenantId)
      .eq("admin_token", adminToken);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}