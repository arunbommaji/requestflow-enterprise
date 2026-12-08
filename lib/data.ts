import { createStore } from "./store.mjs";
// Open/close per server request: no long-lived global connection or file locks.
export function withStore<T>(fn: (store: ReturnType<typeof createStore>) => T):T {
  const store=createStore();
  try { return fn(store); } finally { store.close(); }
}
export function httpError(err:unknown): {message:string,status:number} {
  const message=err instanceof Error ? err.message : "Unexpected server error";
  if(message === "Request not found") return {message,status:404};
  if(/not allowed|Invalid|must|Expected|too long/i.test(message)) return {message,status:400};
  console.error("RequestFlow server error",err);
  return {message:"Server error",status:500};
}
