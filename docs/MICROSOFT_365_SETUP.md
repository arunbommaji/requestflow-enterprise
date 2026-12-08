# Microsoft 365 setup — testable SharePoint + Power Automate workflow

**Goal:** Demonstrate the Phoenix Staff requirement to automate real business workflows using Microsoft's standard connectors. You need an authorized Microsoft 365 work/school account with permission to create a SharePoint list and Power Automate flows. Do not use organization data: use this project's synthetic request records.

## Part A — Create the data source from a CSV (no premium connector needed)

1. Run the Next.js app (`npm install`, `npm run seed`, `npm run dev`), open **All requests**, and click **Export CSV**; or visit `http://localhost:3000/api/export`.
2. Go to [Microsoft Lists](https://www.microsoft365.com/) via your work/school Microsoft 365 account. Choose **Lists → New list → From CSV**, select `enterprise-requests.csv`.
3. Name the list **RequestFlow Demo Requests**, and save it to a SharePoint site you are permitted to use. Columns can be Text for ID, Title, Department, Type, Priority, Status, Requester; Date for Due Date; Number for Estimated Hours Saved; Date and Time for Created At. If Microsoft Lists imports a column with the wrong type, change it before creating the list.
4. Add a **single-line text** column named `ApprovalOutcome` (or a Choice column with `Pending`, `Approved`, `Rejected`). Add a **Person** column named `Approver` if needed, and set the approver to your own work/school identity for the demo.
5. Note: bulk CSV imports may not trigger `When an item is created` for each imported record. To test the trigger reliably, **create a new item manually after the flow is enabled**.

**Evidence:** Screenshot of the List with synthetic records and clearly visible fields.

## Part B — Build a true automated approval flow

1. Open [Power Automate](https://make.powerautomate.com/) → **Create → Automated cloud flow**.
2. Name: **RequestFlow | Approve New Request**.
3. Trigger: **SharePoint — When an item is created**. Pick your SharePoint **Site Address** and the **RequestFlow Demo Requests** list.
4. Add **Approvals — Start and wait for an approval**. Choose *Approve/Reject — First to respond*. Set Title to something like `Review request: [Title] ([ID])` using dynamic content from the trigger. Assign to your own Microsoft 365 email address. Add request details in the Details field.
5. Add **Condition**: approval **Outcome** `is equal to` `Approve` (use the real dynamic field returned by the approval action).
6. **If yes:** SharePoint **Update item**, selecting the same site, list, and ID from the trigger. Set `ApprovalOutcome` to `Approved` and preserve any mandatory columns such as Title.
7. **If no:** use the same SharePoint **Update item** action to set `ApprovalOutcome` to `Rejected`.
8. Optionally add **Office 365 Outlook — Send an email (V2)** to notify the requester or your own mailbox. Be careful: the synthetic Requester field holds a **name**, not an email address; for the demo, send only to your own work/school email.
9. Save the flow. **Create a new list item manually** after enabling the trigger, approve/reject it from the approval notification, and confirm the `ApprovalOutcome` column updates. Open the flow's **Run history** and show the succeeded run.

**Avoid an infinite loop:** use `When an item is created` rather than `created or modified` for this first flow. The latter can retrigger when the item is updated unless guarded.

**Evidence:** Screenshot (1) list item whose ApprovalOutcome changed, and screenshot (2) a successful flow run with trigger + approval + update item.

**What this demonstrates:** Real SharePoint data, workflow automation, approvals, an updated item, and business process integration. It does **not** automatically update the SQLite-backed RequestFlow app. This is a verified separate Microsoft workflow after you complete the steps.

## Part C — Optional live webhook from Next.js app (advanced)

For users whose tenant supports Power Automate's **When an HTTP request is received** trigger and its authentication/licensing requirements:

1. Create an automated workflow with the HTTP request trigger; configure its JSON schema to receive `eventId`, `type`, `requestId`, `occurredAt`, and `payload`.
2. Add an action such as logging a record to a SharePoint list or sending notification. Save and obtain the URL; treat it as a secret.
3. In `.env.local`, set `POWER_AUTOMATE_WEBHOOK_URL` to that URL (do not prefix `NEXT_PUBLIC_`).
4. Create a request in RequestFlow, then invoke `npm run dispatch` from a separate terminal.
5. Review the Power Automate run and the worker log, confirming delivery was successful.

HTTP-trigger access may require a premium license or admin permission; don't claim this integration if your tenant doesn't allow it. The worker handles retryable failures with backoff but is invoked manually or by your own scheduler; there is no always-on background job in Next.js.

## Links to official instructions

- [Microsoft Support: Create a List from CSV](https://support.microsoft.com/en-us/sharepoint/lists/create-a-list-from-the-lists-app)
- [Microsoft Learn: SharePoint connector triggers](https://learn.microsoft.com/en-us/sharepoint/dev/business-apps/power-automate/sharepoint-connector-actions-triggers)
- [Microsoft Learn: Create an automated approval workflow](https://learn.microsoft.com/en-us/power-automate/modern-approvals)
- [Microsoft Learn: Approvals licensing](https://learn.microsoft.com/en-us/power-automate/get-started-approvals)
