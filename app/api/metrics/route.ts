import { NextResponse } from "next/server";
import { withStore } from "@/lib/data";
export const runtime="nodejs";export const dynamic="force-dynamic";
export function GET(){return NextResponse.json({metrics:withStore(s=>s.metrics())});}
