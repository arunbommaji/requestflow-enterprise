export const STATUSES = Object.freeze(["New", "In Review", "Approved", "In Progress", "Completed", "Rejected"]);
export const PRIORITIES = Object.freeze(["Low", "Medium", "High", "Critical"]);
export const DEPARTMENTS = Object.freeze(["IT", "Finance", "Operations", "HR", "Sales", "Facilities"]);
export const TYPES = Object.freeze(["Access", "Integration", "Automation", "Reporting", "Other"]);
export const TRANSITIONS = Object.freeze({
  "New": ["In Review", "Rejected"],
  "In Review": ["Approved", "Rejected"],
  "Approved": ["In Progress", "Rejected"],
  "In Progress": ["Completed"],
  "Completed": [],
  "Rejected": []
});
export function allowedTransitions(status) { return TRANSITIONS[status] ?? []; }
export function canTransition(from, to) { return allowedTransitions(from).includes(to); }
export function validateNewRequest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Expected a request object");
  const title = String(input.title ?? "").trim();
  const description = String(input.description ?? "").trim();
  const requester = String(input.requester ?? "").trim();
  const department = String(input.department ?? "").trim();
  const type = String(input.type ?? "").trim();
  const priority = String(input.priority ?? "Medium").trim();
  const dueDate = String(input.dueDate ?? "").trim();
  const hoursSaved = Number(input.estimatedHoursSaved ?? 0);
  if (title.length < 5 || title.length > 110) throw new Error("Title must be 5–110 characters");
  if (description.length < 10 || description.length > 1000) throw new Error("Description must be 10–1000 characters");
  if (requester.length < 2 || requester.length > 100) throw new Error("Requester must be 2–100 characters");
  if (!DEPARTMENTS.includes(department)) throw new Error("Invalid department");
  if (!TYPES.includes(type)) throw new Error("Invalid request type");
  if (!PRIORITIES.includes(priority)) throw new Error("Invalid priority");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(Date.parse(dueDate + "T12:00:00Z")) || new Date(dueDate+"T12:00:00Z").toISOString().slice(0,10) !== dueDate) throw new Error("Due date must be a valid YYYY-MM-DD date");
  if (!Number.isFinite(hoursSaved) || hoursSaved < 0 || hoursSaved > 10000) throw new Error("Estimated hours saved must be 0–10000");
  return { title, description, requester, department, type, priority, dueDate, estimatedHoursSaved: hoursSaved };
}
export function isOverdue(item, now = new Date()) {
  if (["Completed", "Rejected"].includes(item.status)) return false;
  return item.dueDate < now.toISOString().slice(0, 10);
}
export function isAtRisk(item, now = new Date()) {
  if (["Completed", "Rejected"].includes(item.status)) return false;
  const days = Math.ceil((Date.parse(item.dueDate+"T12:00:00Z") - Date.parse(now.toISOString().slice(0,10)+"T12:00:00Z")) / 86400000);
  return days <= 3;
}
export function csvEscape(value) {
  let s = String(value ?? "");
  // Prevent spreadsheet formula execution after export.
  if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export function toCsv(rows) {
  const cols = [["ID", "Title", "Department", "Type", "Priority", "Status", "Requester", "Due Date", "Estimated Hours Saved", "Created At"],
    ...rows.map(r => [r.id, r.title, r.department, r.type, r.priority, r.status, r.requester, r.dueDate, r.estimatedHoursSaved, r.createdAt])];
  return cols.map(row => row.map(csvEscape).join(",")).join("\r\n") + "\r\n";
}
