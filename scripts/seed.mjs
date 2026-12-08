import { createStore } from "../lib/store.mjs";
const store=createStore();
const day=(n)=> { const d = new Date(); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
const sample = [
  ["Automate new-hire access checklist", "Build a repeatable checklist for employee system access and manager signoff.","Alex Morgan","HR","Automation","High",3,12,"In Progress"],
  ["Finance reconciliation report", "Combine monthly transaction exports into a reusable finance reconciliation report.","Jordan Lee","Finance","Reporting","High",-2,16,"In Review"],
  ["CRM to ticketing integration", "Synchronize customer issue records from CRM to internal ticketing queues.","Sam Patel","Sales","Integration","Critical",1,30,"Approved"],
  ["New vendor onboarding flow", "Standardize supplier onboarding request intake and compliance checklist.","Taylor Reed","Operations","Automation","Medium",7,9,"New"],
  ["SharePoint document permissions", "Implement role-appropriate access approvals for team collaboration folders.","Morgan Chen","IT","Access","Medium",6,5,"Completed"],
  ["Quarterly facilities utilization", "Summarize occupancy and workspace utilization trends for facilities planning.","Casey Diaz","Facilities","Reporting","Low",15,8,"New"],
  ["Automated SLA exception alerts", "Notify support team when incoming requests are within three days of due date.","Avery Brooks","IT","Automation","High",2,22,"In Progress"],
  ["Expense workflow simplification", "Remove unnecessary manual signoffs from low-risk expense requests.","Jamie Ortiz","Finance","Automation","Medium",-10,18,"Completed"],
  ["Sales reporting dashboard", "Create a single view of team pipeline exceptions and missing data.","Drew Kim","Sales","Reporting","Medium",9,13,"Approved"],
  ["Visitor badge tracking", "Track visitor badge issuance and collection for reception staff.","Riley Stone","Facilities","Other","Low",12,4,"Rejected"],
  ["ERP order status connector", "Unify order status updates across existing fulfillment tools.","Parker Wells","Operations","Integration","Critical",-1,24,"In Review"],
  ["IT software license requests", "Simplify request intake for productivity software licensing.","Quinn Price","IT","Access","Medium",5,7,"Completed"],
  ["Onboarding analytics digest", "Send a weekly summary of employee onboarding milestones and blockers.","Devon Gray","HR","Reporting","Low",10,6,"In Review"]
];
const route={"New":[],"In Review":["In Review"],"Approved":["In Review","Approved"],"In Progress":["In Review","Approved","In Progress"],"Completed":["In Review","Approved","In Progress","Completed"],"Rejected":["Rejected"]};
let added=0;
for (const [title,description,requester,department,type,priority,delta,hours,status] of sample) {
  if (store.listRequests({search:title}).some(r=>r.title===title)) continue;
  const r=store.createRequest({title,description,requester,department,type,priority,dueDate:day(delta),estimatedHoursSaved:hours},"Seed Script");
  for (const next of route[status]) store.updateStatus(r.id,next,"Demo Reviewer","Synthetic demonstration");
  added++;
}
console.log(`Created ${added} synthetic requests. Total: ${store.metrics().total}. Database: ${process.env.DATA_DIR || './data'}/requests.sqlite`);
store.close();
