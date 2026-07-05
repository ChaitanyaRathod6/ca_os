

const PUBLISHED_SHEET_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTtVaSSZdpW_ti6Mz9jNqxM8DJK8RaaxjejxxMOU68ZQOzDlgbile5cub_mn2uK65cmwn8Vya2pd2MS/pub?gid=672189500&single=true&output=csv";

const ALLOWED_ORIGIN = Deno.env.get("FRONTEND_ORIGIN") || "*";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else current += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { result.push(current.trim()); current = ""; }
      else current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  try {
    const { update_id } = await req.json();
    if (!update_id) {
      return new Response(JSON.stringify({ success: false, error: "Missing update_id" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const url = `${PUBLISHED_SHEET_URL}&_cb=${Date.now()}`;
    const res = await fetch(url);
    if (!res.ok) {
      return new Response(JSON.stringify({ success: false, error: `Sheet fetch failed: ${res.status}` }), {
        status: 502,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const csv = await res.text();
    const lines = csv.trim().split("\n");
    if (lines.length < 2) {
      return new Response(JSON.stringify({ success: true, found: false, report: "", filename: "" }), {
        status: 200,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const headers = parseCSVLine(lines[0]).map((h) => h.replace(/^"|"$/g, ""));
    const idIdx = headers.indexOf("id");
    const reportIdx = headers.indexOf("analysis_report");
    const filenameIdx = headers.indexOf("analysis_filename");

    if (idIdx === -1) {
      return new Response(JSON.stringify({ success: false, error: "id column not found in CSV" }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    for (let i = 1; i < lines.length; i++) {
      const vals = parseCSVLine(lines[i]).map((v) => v.replace(/^"|"$/g, ""));
      if (vals[idIdx] === update_id) {
        const report = reportIdx >= 0 ? (vals[reportIdx] || "") : "";
        const filename = filenameIdx >= 0 ? (vals[filenameIdx] || "") : "";
        return new Response(
          JSON.stringify({ success: true, found: true, report, filename }),
          { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(JSON.stringify({ success: true, found: false, report: "", filename: "" }), {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[get-analysis-report]", err);
    return new Response(JSON.stringify({ success: false, error: "Internal server error" }), {
      status: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }
});