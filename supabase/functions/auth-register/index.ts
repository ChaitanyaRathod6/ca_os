import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRate(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count++;
  return true;
}

const ALLOWED_ORIGIN = Deno.env.get("FRONTEND_ORIGIN") || "*";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  const ip = req.headers.get("x-forwarded-for") || "unknown";
  if (!checkRate(ip)) {
    return new Response(
      JSON.stringify({ success: false, error: "Too many attempts. Try again later." }),
      { status: 429, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
    );
  }

  try {
    const { email, password, firm_name, contact_name } = await req.json();

    if (!email || !password || !firm_name) {
      return new Response(
        JSON.stringify({ success: false, error: "Email, password, and firm name are required" }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
      );
    }

    if (password.length < 8) {
      return new Response(
        JSON.stringify({ success: false, error: "Password must be at least 8 characters" }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Create auth user with metadata
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: "owner",
        firm_name,
        contact_name: contact_name || "",
        firm_owner_id: null, // will be self-referencing after creation
      },
    });

    if (authError || !authData.user) {
      return new Response(
        JSON.stringify({ success: false, error: authError?.message || "Registration failed" }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
      );
    }

    const ownerId = authData.user.id;

    // Update user metadata with self-referencing firm_owner_id
    await supabase.auth.admin.updateUserById(ownerId, {
      user_metadata: {
        role: "owner",
        firm_name,
        contact_name: contact_name || "",
        firm_owner_id: ownerId,
      },
    });

    // Create firm_settings row
    await supabase.from("firm_settings").insert({
      owner_id: ownerId,
      firm_name,
    });

    return new Response(
      JSON.stringify({
        success: true,
        user: {
          id: ownerId,
          email,
          role: "owner",
          firm_name,
        },
      }),
      { status: 201, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
    );
  } catch (err) {
    console.error("[auth-register] Error:", err);
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": ALLOWED_ORIGIN } }
    );
  }
});