import { createStore } from "../lib/store.mjs";
// Optional bridge to Power Automate's 'When an HTTP request is received' flow.
// This trigger may require premium licensing. Never store the signed URL in source control.
const url=process.env.POWER_AUTOMATE_WEBHOOK_URL;
if (!url) { console.error("POWER_AUTOMATE_WEBHOOK_URL not configured. See docs/MICROSOFT_365_SETUP.md"); process.exitCode=2; }
else {
  const store=createStore();
  const due=store.pendingOutbox();
  let delivered=0,failed=0;
  for (const item of due) {
    try {
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),8000);
      let response;
      try { response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({eventId:item.id,type:item.event_type,requestId:item.request_id,occurredAt:item.created_at,payload:JSON.parse(item.payload)}),signal:controller.signal}); }
      finally {clearTimeout(timeout);}
      if (!response.ok) throw new Error(`Webhook HTTP ${response.status}`);
      store.recordDelivery(item.id,true);delivered++;
    } catch(err) {store.recordDelivery(item.id,false,String(err));failed++;}
  }
  console.log(`Webhook delivery: ${delivered} successful, ${failed} failed, ${due.length} attempted. Failed events retry with exponential backoff on the next run.`);
  store.close();
  if(failed)process.exitCode=1;
}
