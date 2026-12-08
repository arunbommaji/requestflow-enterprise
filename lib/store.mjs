import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { validateNewRequest, canTransition, isOverdue, isAtRisk } from "./workflow.mjs";

function rowToRequest(r) {
  return { id:r.id, title:r.title, description:r.description, requester:r.requester,
    department:r.department, type:r.type, priority:r.priority, status:r.status,
    dueDate:r.due_date, estimatedHoursSaved:r.estimated_hours_saved,
    createdAt:r.created_at, updatedAt:r.updated_at, closedAt:r.closed_at };
}
export function createStore(filename = undefined) {
  const file = filename ?? path.resolve(process.env.DATA_DIR || "./data", "requests.sqlite");
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL,
      requester TEXT NOT NULL, department TEXT NOT NULL, type TEXT NOT NULL,
      priority TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'New',
      due_date TEXT NOT NULL, estimated_hours_saved REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL, closed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
    CREATE INDEX IF NOT EXISTS idx_requests_due_date ON requests(due_date);
    CREATE INDEX IF NOT EXISTS idx_requests_department ON requests(department);
    CREATE TABLE IF NOT EXISTS audit_events (
      id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id),
      actor TEXT NOT NULL, action TEXT NOT NULL, details TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_request ON audit_events(request_id);
    CREATE TABLE IF NOT EXISTS outbox (
      id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id),
      event_type TEXT NOT NULL, payload TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0, next_attempt_at TEXT NOT NULL,
      delivered_at TEXT, last_error TEXT, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox(delivered_at, next_attempt_at);
  `);
  function atomic(callback) {
    db.exec("BEGIN IMMEDIATE");
    try { const result = callback(); db.exec("COMMIT"); return result; }
    catch (err) { db.exec("ROLLBACK"); throw err; }
  }
  function request(id) {
    const row = db.prepare("SELECT * FROM requests WHERE id = ?").get(id);
    return row ? rowToRequest(row) : null;
  }
  function audit(requestId, actor, action, details, now) {
    db.prepare("INSERT INTO audit_events VALUES (?, ?, ?, ?, ?, ?)").run(randomUUID(), requestId, actor, action, details, now);
  }
  function queue(requestId, eventType, payload, now) {
    db.prepare("INSERT INTO outbox (id,request_id,event_type,payload,next_attempt_at,created_at) VALUES (?,?,?,?,?,?)")
      .run(randomUUID(), requestId, eventType, JSON.stringify(payload), now, now);
  }
  function createRequest(raw, actor="Demo User") {
    const data = validateNewRequest(raw);
    const id = "REQ-" + randomUUID().slice(0,8).toUpperCase();
    const now = new Date().toISOString();
    return atomic(() => {
      db.prepare(`INSERT INTO requests (id,title,description,requester,department,type,priority,status,due_date,estimated_hours_saved,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,'New',?,?,?,?)`).run(id, data.title, data.description, data.requester, data.department,
        data.type, data.priority, data.dueDate, data.estimatedHoursSaved, now, now);
      audit(id, actor, "Created", "Request submitted", now);
      queue(id, "request.created", { id, ...data, status:"New" }, now);
      return request(id);
    });
  }
  function updateStatus(id, status, actor="Demo Reviewer", note="") {
    const current = request(id);
    if (!current) throw new Error("Request not found");
    if (!canTransition(current.status, status)) throw new Error(`Transition ${current.status} → ${status} is not allowed`);
    if (typeof actor !== "string" || actor.trim().length < 2 || actor.length > 100) throw new Error("Actor must be 2–100 characters");
    if (typeof note !== "string" || note.length > 400) throw new Error("Note too long");
    const now = new Date().toISOString();
    return atomic(() => {
      db.prepare("UPDATE requests SET status=?,updated_at=?,closed_at=? WHERE id=?")
        .run(status, now, ["Completed", "Rejected"].includes(status) ? now : null, id);
      audit(id, actor.trim(), "Status changed", `${current.status} → ${status}${note.trim()?" · "+note.trim():""}`, now);
      queue(id, "request.status_changed", {id,from:current.status,to:status,actor:actor.trim(),note:note.trim()}, now);
      return request(id);
    });
  }
  function listRequests({ search="", status="All", department="All", priority="All" } = {}) {
    const clauses = [], values = [];
    if (status !== "All") { clauses.push("status = ?"); values.push(status); }
    if (department !== "All") { clauses.push("department = ?"); values.push(department); }
    if (priority !== "All") { clauses.push("priority = ?"); values.push(priority); }
    if (search.trim()) { clauses.push("(title LIKE ? OR id LIKE ? OR requester LIKE ?)"); const q="%"+search.trim().slice(0,100)+"%";values.push(q,q,q); }
    return db.prepare("SELECT * FROM requests " + (clauses.length ? "WHERE "+clauses.join(" AND ") : "") + " ORDER BY created_at DESC LIMIT 500")
      .all(...values).map(rowToRequest);
  }
  function listAudit(limit=30) {
    return db.prepare("SELECT * FROM audit_events ORDER BY created_at DESC LIMIT ?").all(Math.min(100,Math.max(1,Number(limit)||30)))
      .map(r=>({id:r.id,requestId:r.request_id,actor:r.actor,action:r.action,details:r.details,createdAt:r.created_at}));
  }
  function metrics(now = new Date()) {
    const rows = db.prepare("SELECT * FROM requests").all().map(rowToRequest);
    const active=rows.filter(r=>!["Completed", "Rejected"].includes(r.status));
    const completed=rows.filter(r=>r.status === "Completed");
    const byDepartment = Object.fromEntries(["IT","Finance","Operations","HR","Sales","Facilities"].map(k=>[k, rows.filter(r=>r.department===k).length]));
    const byStatus = Object.fromEntries(["New","In Review","Approved","In Progress","Completed","Rejected"].map(k=>[k,rows.filter(r=>r.status===k).length]));
    return { total:rows.length, active:active.length, completed:completed.length,
      overdue:active.filter(r=>isOverdue(r,now)).length,
      atRisk:active.filter(r=>isAtRisk(r,now)).length,
      estimatedHoursSaved:completed.reduce((sum,r)=>sum+r.estimatedHoursSaved,0),
      completionRate:rows.length ? Math.round(100*completed.length/rows.length) : 0,
      byDepartment, byStatus };
  }
  function pendingOutbox(now=new Date().toISOString()) {
    return db.prepare("SELECT * FROM outbox WHERE delivered_at IS NULL AND next_attempt_at <= ? ORDER BY created_at LIMIT 25").all(now);
  }
  function recordDelivery(id, success, error="") {
    const item=db.prepare("SELECT attempts FROM outbox WHERE id=?").get(id);
    if (!item) throw new Error("Outbox event not found");
    const attempts = item.attempts+1;
    const now=new Date();
    const retryAt = new Date(now.getTime()+Math.min(3600000,1000*2**Math.min(attempts,12))).toISOString();
    db.prepare("UPDATE outbox SET delivered_at=?,attempts=?,next_attempt_at=?,last_error=? WHERE id=?")
      .run(success?now.toISOString():null, attempts, retryAt, success?null:String(error).slice(0,300),id);
  }
  return { db, close:()=>db.close(), createRequest, updateStatus, request, listRequests, listAudit, metrics, pendingOutbox, recordDelivery };
}
