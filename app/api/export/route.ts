import { withStore } from "@/lib/data";
import { toCsv } from "@/lib/workflow.mjs";
export const runtime="nodejs";export const dynamic="force-dynamic";
export function GET(){const rows=withStore(s=>s.listRequests());return new Response(toCsv(rows),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=enterprise-requests.csv","Cache-Control":"no-store"}});}
