# Invoice & Sales Return App

Django REST Framework API + React (Vite) SPA, modeled on `invoice_tables.xlsx`
(clientmaster, itemmaster, trxnmast, trxnline). Invoices and sales returns
share the same `TrxnMast`/`TrxnLine` tables, distinguished by `tc_cd`
(`IN` / `SR`), matching the source schema.

## Stack

- **Backend**: Django 6 + Django REST Framework, JWT auth (`simplejwt`), SQLite by default / MySQL-ready
- **Frontend**: React 19 (Vite), React Router, Axios, JWT bearer auth
- **Auth**: custom `accounts.User` model (Admin / User roles) doubles as the "user master" + login

## Assumptions made beyond the source schema

- **Region code**: the schema has no `RegionMaster`, so a single `DEFAULT_REGION_CODE` (default `HO`) is used for all documents. Set it via the `DEFAULT_REGION_CODE` env var if you need per-branch numbering.
- **GST type**: `trxnmast.gsttype` is chosen manually per document (Same state / Interstate / Union territory) rather than auto-derived from a company-state master, since none exists in the schema.
- **Financial year**: computed automatically from the invoice date as Apr–Mar (`2026-08-01` → `2627`).
- **Numbering**: `tc_no` is allocated atomically per `(fy_yr, rgn_cd, tc_cd)` via a `NumberSequence` table (row-locked increment), rather than scanning `MAX(tc_no)` on every create — same numbering outcome, safe under concurrent requests.
- **Roles**: Admin manages Users/Clients/Items; User can create/view Invoices & Sales Returns and read (not write) Clients/Items.
- Invoices/sales returns are **create + view + delete only** — no edit, since totals/numbering are computed once at creation. Corrections should be a new sales return or a fresh document.

## Backend setup

```bash
cd backend
python -m venv venv
source venv/Scripts/activate   # Windows Git Bash; use venv\Scripts\activate.bat on cmd
pip install -r requirements.txt

python manage.py migrate
python manage.py seed_demo     # creates admin/Admin@12345 and biller/Biller@12345 + sample client/item
python manage.py runserver
```

API is served at `http://127.0.0.1:8000/api/`. Django admin at `/admin/`.

### Switching to MySQL

1. Install/point at a MySQL 8 server, create a database (e.g. `invoiceapp`).
2. Install the MySQL driver into the venv: `pip install mysqlclient` (already listed in `requirements.txt`; on Windows you may need the MySQL C connector headers, or use `pip install pymysql` instead and add
   ```python
   import pymysql; pymysql.install_as_MySQLdb()
   ```
   to the top of `config/__init__.py`).
3. Set env vars before running `manage.py`:
   ```bash
   export DB_ENGINE=mysql
   export DB_NAME=invoiceapp
   export DB_USER=root
   export DB_PASSWORD=yourpassword
   export DB_HOST=127.0.0.1
   export DB_PORT=3306
   ```
4. Re-run `python manage.py migrate` against the new database, then `seed_demo` again if it's empty.

No code changes needed — `backend/config/settings.py` reads `DB_ENGINE` and switches automatically.

## Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Dev server runs at `http://localhost:5173`. `.env` sets `VITE_API_BASE_URL` (defaults to `http://127.0.0.1:8000/api`) — point it at your API host if different.

Login with `admin` / `Admin@12345` (full access) or `biller` / `Biller@12345` (Invoices/Sales Returns + read-only masters).

## Verification performed

- `python manage.py makemigrations`/`migrate` ran clean against SQLite.
- Exercised the API directly with curl: login (both roles), `/auth/me`, Clients/Items list, invoice creation (GST split verified: ₹4000 taxable → ₹719.91 GST → ₹4719 net after rounding), sales-return creation against an invoice (independent `SR` numbering sequence, `against_no` auto-populated), missing-`against_invoice` validation (400), and role permission checks (User role gets 403 on master writes and `/users/`).
- `npm run build` succeeds; Vite dev server boots and serves the SPA shell.
- **Not done**: interactive browser testing of the React UI (no browser automation tool available in this environment) — the frontend code compiles and the API contract it calls has been verified directly, but please click through Login → Invoices → create-invoice → Sales Returns yourself before relying on it, in case of a UI-only wiring bug that curl testing wouldn't catch.

## Project layout

```
backend/
  config/            settings, root urls
  accounts/          User model (login + user master), JWT login, admin-only user CRUD
  masters/           ClientMaster, ItemMaster
  transactions/      TrxnMast/TrxnLine, NumberSequence, GST calc (services.py), Invoice + SalesReturn viewsets
  core/               shared permissions, seed_demo management command
frontend/
  src/api/client.js          axios instance, JWT attach + refresh-on-401
  src/auth/                  AuthContext, ProtectedRoute
  src/components/            Layout, TransactionForm (shared invoice/return form), TransactionList
  src/pages/                 Login, Dashboard, Clients, Items, Invoices, SalesReturns, Users
  src/utils/tax.js           client-side GST preview mirroring backend/transactions/services.py
```
