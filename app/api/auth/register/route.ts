import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashPin } from "@/lib/pin";

export async function POST(req: Request) {
  try {
    const { name, phone, pin, description } = await req.json();
    const cleanPhone = String(phone ?? "").replace(/\D/g, "");
    const cleanPin = String(pin ?? "").replace(/\D/g, "");

    if (!name?.trim() || cleanPhone.length < 10 || cleanPin.length !== 4) {
      return NextResponse.json(
        { error: "Datos inválidos. Revisa el nombre, WhatsApp (10 dígitos) y PIN (4 dígitos)." },
        { status: 400 }
      );
    }

    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const adminToken = crypto.randomUUID();
    const hashedPin = hashPin(cleanPin);

    const { data, error } = await supabaseAdmin
      .from("tenants")
      .insert([
        {
          name: name.trim(),
          slug,
          whatsapp_number: cleanPhone,
          admin_pin: hashedPin,
          admin_token: adminToken,
          description: description?.trim() || null,
          opening_time: "09:00",
          closing_time: "21:00",
          is_active: true,
        },
      ])
      .select("admin_token")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ admin_token: data.admin_token });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}