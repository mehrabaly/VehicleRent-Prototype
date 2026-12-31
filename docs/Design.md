# VehicleRent • Lahore
The two submissions are revisions of one specification. The original backlog survives in v1.1. It adds a screen catalogue and reports a separate Flask and SQLite build. Its 94 tests and Jira counts are historical claims. This rebuild uses the requested Vite stack and its own results.

One office needs one reliable answer to “can I rent this car for the whole trip?” Paper diaries and spreadsheets split customer identity, reservations, receipts and workshop costs. Connecting them prevents double promises and lets the owner reconcile actual income. No GPS, payroll, native app, AI pricing, branches or insurer integration. Network and modern browser required for live use. Partners include workshop providers, the payment processor and technical support.

## Access and screen plan
|Area and purpose|Guest|Customer|Staff|Owner|
|---|---|---|---|---|
|Find a vehicle, price request, register, sign in|Browse and estimate|Request|Book|Book|
|Profile, My bookings, confirmation and receipt|Sign in first|Own only|All customers|All customers|
|Payment screen|None|Test result only|Record money|Record money|
|Dashboard and fortnight calendar, requests, new booking, agreement, handover, return|None|None|Operate|Operate|
|Vehicles and details|Free results|Free results|Read|Add, edit, retire or delete unused|
|Customers, history, maintenance, expenses and payments|None|None|Read and enter|Read and enter|
|Revenue, record lists, account settings for staff|None|None|None|Manage|
Phone versions reuse search, booking and dashboard. Full screen names and story assignments are in Screens.csv.

## Dependencies and decisions
1. Prototype the entire trip with disposable data, then use the same screens against Supabase. The two inks are black and #FEDC31. Great Vibes sets the wordmark and headline. DM Sans keeps dates and prices legible. Every vehicle uses an outline illustration.
2. Email serves as username. Visitors estimate before signing in. A customer needs a completed profile to submit. Employees may register walk-ins. The owner grants access to a verified account. Never trust a browser role.
3. Pakistan time and whole rupees throughout. Half-open intervals permit back-to-back hires. Each started 24 hours is billed. Pending requests do not hold cars. Recheck on confirmation and edit. Freeze terms once agreed or paid. Record extras with a reason. Keep deposits separate. No automatic penalties.
4. In-app confirmation replaces email or SMS alerts. FR-030 needs a provider contract, server confirmation and reconciliation. Never collect card data in the simulator. Hosting, database and email quotas depend on the selected plans. Monitoring, recovery drills and real customer trials need an operator.
5. High complexity areas are competing writes, identity boundaries and reconciliation. Forms and search are lower risk. Build the shared contract, exercise roles locally, then validate on the new project before launch.

## Relationships
```mermaid
erDiagram
 profiles ||--o| customers : identifies
 customers ||--o{ bookings : requests
 vehicles ||--o{ bookings : assigned
 bookings ||--o| agreements : governs
 bookings ||--o{ payments : settles
 vehicles ||--o{ maintenance : needs
 maintenance o|--o| expenses : incurs
 vehicles o|--o{ expenses : costs
 profiles ||--o{ history : acts
```
Profiles link to Auth. Customers can exist without accounts. Bookings snapshot the agreed rate and deposit to preserve earlier quotes. Agreements keep one issue, one return and one consolidated extra with its reason. Maintenance costs post once on completion. Receipts, history and transaction links survive fleet changes. Status is derived from the dated source records to avoid a stale second copy.
