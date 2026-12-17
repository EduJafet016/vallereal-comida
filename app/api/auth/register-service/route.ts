import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashPin } from "@/lib/pin";

export async function POST(req: Request) {
  try {
    const { name, profession, phone, pin } = await req.json();
    const cleanPhone = String(phone ?? "").replace(/\D/g, "");
    const cleanPin = String(pin ?? "").replace(/\D/g, "");

    if (!name?.trim() || !profession?.trim() || cleanPhone.length < 12 || cleanPin.length !== 4) {
      return NextResponse.json(
        { error: "Datos inválidos. Revisa nombre, oficio, WhatsApp (10 dígitos) y PIN (4 dígitos)." },
        { status: 400 }
      );
    }

    // Verificar si ya existe
    const { data: existingUser } = await supabaseAdmin
      .from("service_providers")
      .select("token")
      .eq("phone", cleanPhone)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json(
        { error: "Ya tienes una cuenta registrada con este número.", code: "EXISTS" },
        { status: 409 }
      );
    }

    const newToken = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const hashedPin = hashPin(cleanPin);

    const { data, error } = await supabaseAdmin
      .from("service_providers")
      .insert([
        {
          name: name.trim(),
          profession: profession.trim(),
          description: "Escribe aquí tu descripción y servicios ofrecidos.",
          phone: cleanPhone,
          admin_pin: hashedPin,
          icon: "wrench",
          token: newToken,
        },
      ])
      .select("token")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ token: data.token });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}