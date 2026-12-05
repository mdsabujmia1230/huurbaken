import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

/**
 * POST /api/leads
 *
 * Accepts a lead from the hero callback form ("mini_form") or the full
 * valuation form ("lead_form"), validates it, and inserts it into the
 * Supabase `leads` table (see supabase/schema.sql).
 *
 * Demo mode: if NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are
 * not set yet, the lead is logged server-side and the response carries
 * { ok: true, demo: true } so the website works before keys are added.
 * Add the env vars in Vercel and redeploy to store leads for real.
 */

const PROPERTY_TYPES = ["home", "building", "fixer", "mixed"] as const;
const SOURCES = ["mini_form", "lead_form"] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type LeadInput = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  propertyType?: unknown;
  city?: unknown;
  monthlyRent?: unknown;
  units?: unknown;
  message?: unknown;
  language?: unknown;
  source?: unknown;
};

function str(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

export async function POST(request: Request) {
  let body: LeadInput;
  try {
    body = (await request.json()) as LeadInput;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const source = SOURCES.includes(body.source as (typeof SOURCES)[number])
    ? (body.source as (typeof SOURCES)[number])
    : "lead_form";
  const language = body.language === "en" ? "en" : "nl";

  const name = str(body.name, 200);
  const phone = str(body.phone, 50);
  const city = str(body.city, 200);
  const email = str(body.email, 320);
  const units = str(body.units, 200);
  const message = str(body.message, 4000);
  const propertyType = PROPERTY_TYPES.includes(
    body.propertyType as (typeof PROPERTY_TYPES)[number],
  )
    ? (body.propertyType as (typeof PROPERTY_TYPES)[number])
    : null;

  const rentRaw =
    typeof body.monthlyRent === "number"
      ? body.monthlyRent
      : typeof body.monthlyRent === "string" && body.monthlyRent.trim()
        ? Number(body.monthlyRent)
        : null;
  const monthlyRent =
    rentRaw !== null && Number.isFinite(rentRaw) && rentRaw >= 0
      ? rentRaw
      : null;

  // Required fields: both forms need name + phone + city.
  // The full lead form also needs a valid email.
  const errors: string[] = [];
  if (!name) errors.push("name");
  if (!phone) errors.push("phone");
  if (!city) errors.push("city");
  if (source === "lead_form" && (!email || !EMAIL_RE.test(email))) {
    errors.push("email");
  }
  if (email && !EMAIL_RE.test(email)) errors.push("email");

  if (errors.length > 0) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fields: [...new Set(errors)] },
      { status: 422 },
    );
  }

  const lead = {
    name,
    email,
    phone,
    property_type: propertyType,
    city,
    monthly_rent: monthlyRent,
    units,
    message,
    language,
    source,
  };

  const supabase = getSupabaseAdmin();

  if (!supabase) {
    // Demo mode — keys not configured yet. Log (without exposing in
    // the response) and let the UI show its success state.
    console.info("[huurbaken] lead received (demo mode, not stored):", lead);
    return NextResponse.json({ ok: true, demo: true });
  }

  const { data, error } = await supabase
    .from("leads")
    .insert(lead)
    .select("id, created_at")
    .single();

  if (error) {
    console.error("[huurbaken] Supabase insert failed:", error.message);
    return NextResponse.json(
      { ok: false, error: "Could not save your request. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { ok: true, demo: false, id: data.id, createdAt: data.created_at },
    { status: 201 },
  );
}

/** Health/config check — reveals only whether storage is configured. */
export async function GET() {
  return NextResponse.json({
    ok: true,
    storage: getSupabaseAdmin() ? "supabase" : "demo",
  });
}
