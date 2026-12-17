import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyPin } from "@/lib/pin";

export async function POST(req: Request) {
  try {
    const { type, identifier, pin } = await req.json();

    if (!identifier || !pin || !["tenant", "service"].includes(type)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    // 1. Rate limiting: 5 intentos fallidos en 15 minutos
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { count } = await supabaseAdmin
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .eq("identifier", identifier)
      .eq("success", false)
      .gte("attempted_at", fifteenMinutesAgo);

    if ((count ?? 0) >= 5) {
      return NextResponse.json(
        { error: "Demasiados intentos fallidos. Espera 15 minutos." },
        { status: 429 }
      );
    }

    // 2. Buscar en la tabla correspondiente
    const isTenant = type === "tenant";
    const { data, error } = isTenant
      ? await supabaseAdmin
          .from("tenants")
          .select("admin_token, admin_pin")
          .eq("whatsapp_number", identifier)
          .single()
      : await supabaseAdmin
          .from("service_providers")
          .select("token, admin_pin")
          .eq("phone", identifier)
          .single();

    if (error || !data) {
      return NextResponse.json({ error: "No se encontró el negocio." }, { status: 404 });
    }

    // 3. Verificar PIN con scrypt
    const storedPin = data.admin_pin || "1234";
    const isValid = verifyPin(String(pin), storedPin);

    // 4. Registrar intento
    await supabaseAdmin.from("login_attempts").insert({
      identifier,
      success: isValid,
    });

    if (!isValid) {
      return NextResponse.json({ error: "PIN incorrecto." }, { status: 401 });
    }

    return NextResponse.json({
      token: isTenant ? (data as { admin_token: string }).admin_token : (data as { token: string }).token,
    });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}