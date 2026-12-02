import { isAdmin } from "@/lib/server/auth";
import { drawEntries } from "@/lib/server/admin";
import { json } from "@/lib/server/http";

const cell = (s: string) => `"${s.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;

export async function GET() {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  const rows = await drawEntries();
  const csv = "﻿" + ["team,contact,time", ...rows.map((r) => [cell(r.team), cell(r.contact), cell(new Date(r.at).toISOString())].join(","))].join("\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="gradxthon-draw.csv"', "Cache-Control": "no-store" },
  });
}
