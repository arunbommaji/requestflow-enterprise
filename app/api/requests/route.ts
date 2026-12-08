import { NextRequest, NextResponse } from "next/server";
import { withStore,httpError } from "@/lib/data";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export function GET(req:NextRequest) {
  const q=req.nextUrl.searchParams;
  const rows=withStore(s=>s.listRequests({search:q.get("search")||"",status:q.get("status")||"All",department:q.get("department")||"All",priority:q.get("priority")||"All"}));
  return NextResponse.json({requests:rows});
}
export async function POST(req:NextRequest) {
  try { const raw=await req.text();if(raw.length>16000)return NextResponse.json({error:"Payload too large"},{status:413});
    const body=JSON.parse(raw);const r=withStore(s=>s.createRequest(body));return NextResponse.json({request:r},{status:201});
  } catch(err) {const {message,status}=httpError(err);return NextResponse.json({error:message},{status});}
}
