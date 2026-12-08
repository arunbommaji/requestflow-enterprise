import {createStore} from "../lib/store.mjs";
import {toCsv} from "../lib/workflow.mjs";
import {writeFileSync} from "node:fs";
const s=createStore();
try {const rows=s.listRequests();const csv=toCsv(rows);const file=process.argv[2]||"enterprise-requests.csv";writeFileSync(file,csv);console.log(`Exported ${rows.length} synthetic request records to ${file}`)}finally{s.close()}
