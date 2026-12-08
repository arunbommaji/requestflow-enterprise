import { NextResponse } from "next/server";
import { withStore } from "@/lib/data";
export const runtime="nodejs";export const dynamic="force-dynamic";
export function GET(){try{withStore(s=>s.metrics());return NextResponse.json({status:"ok",database:"reachable"});}catch{return NextResponse.json({status:"error"},{status:503});}}
