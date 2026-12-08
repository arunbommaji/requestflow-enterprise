import { NextRequest, NextResponse } from "next/server";
import { withStore,httpError } from "@/lib/data";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(_req:NextRequest,ctx:{params:Promise<{id:string}>}) {
  const {id}=await ctx.params;const r=withStore(s=>s.request(id));
  return r?NextResponse.json({request:r}):NextResponse.json({error:"Request not found"},{status:404});
}
export async function PATCH(req:NextRequest,ctx:{params:Promise<{id:string}>}) {
  try {const {id}=await ctx.params;const raw=await req.text();if(raw.length>3000)return NextResponse.json({error:"Payload too large"},{status:413});
    const body=JSON.parse(raw);if(typeof body.status!=="string")return NextResponse.json({error:"Status is required"},{status:400});
    const r=withStore(s=>s.updateStatus(id,body.status,body.actor||"Demo Reviewer",body.note||""));
    return NextResponse.json({request:r});
  }catch(err){const {message,status}=httpError(err);return NextResponse.json({error:message},{status});}
}
