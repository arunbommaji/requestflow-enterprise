export type RequestRecord = {
  id: string; title: string; description: string; requester: string; department: string;
  type: string; priority: string; status: string; dueDate: string;
  estimatedHoursSaved: number; createdAt: string; updatedAt: string; closedAt: string | null;
};
export type Metrics = {
  total: number; active: number; completed: number; overdue: number; atRisk: number;
  estimatedHoursSaved: number; completionRate: number; byDepartment: Record<string,number>;
  byStatus: Record<string,number>;
};
export interface Store {
  createRequest(raw: unknown, actor?: string): RequestRecord;
  updateStatus(id:string,status:string,actor?:string,note?:string): RequestRecord;
  request(id:string): RequestRecord | null;
  listRequests(filters?: {search?:string,status?:string,department?:string,priority?:string}):RequestRecord[];
  listAudit(limit?:number): Array<{id:string;requestId:string;actor:string;action:string;details:string;createdAt:string}>;
  metrics():Metrics;
  close():void;
}
export function createStore(filename?:string): Store;
