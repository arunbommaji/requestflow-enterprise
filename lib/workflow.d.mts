export const STATUSES:readonly string[];
export const PRIORITIES:readonly string[];
export const DEPARTMENTS:readonly string[];
export const TYPES:readonly string[];
export function allowedTransitions(status:string): string[];
export function canTransition(from:string,to:string): boolean;
export function validateNewRequest(raw:unknown): {
  title:string;description:string;requester:string;department:string;type:string;
  priority:string;dueDate:string;estimatedHoursSaved:number;
};
export function isOverdue(item:{status:string;dueDate:string},now?:Date):boolean;
export function isAtRisk(item:{status:string;dueDate:string},now?:Date):boolean;
export function csvEscape(value:unknown):string;
export function toCsv(rows:Array<{id:string;title:string;department:string;type:string;priority:string;status:string;requester:string;dueDate:string;estimatedHoursSaved:number;createdAt:string}>):string;
