# Progress

## Status: MVP built and API-verified; UI not yet browser-tested

Invoice & Sales Return web app derived from `invoice_tables.xlsx`. Django REST
Framework API + React (Vite) SPA, JWT auth, SQLite (MySQL-ready).

## Done

- [x] Backend scaffolded (`backend/`, Django 6 + DRF + simplejwt + cors-headers), venv + `requirements.txt`
- [x] `accounts` app: custom `User` model (Admin/User roles) = login + user master, JWT login/refresh/me, admin-only user CRUD
- [x] `masters` app: `ClientMaster`, `ItemMaster` — admin write, authenticated read
- [x] `transactions` app: `TrxnMast`/`TrxnLine` shared by Invoice (`tc_cd=IN`) and Sales Return (`tc_cd=SR`)
  - Atomic per-(fy_yr, rgn_cd, tc_cd) numbering via `NumberSequence`
  - GST split logic (S/I/U → SGST+CGST / IGST / CGST+UTGST) in `services.py`
  - Sales return requires `against_invoice`, auto-fills `against_no`
- [x] Migrations generated and applied against SQLite
- [x] `seed_demo` management command (admin/Admin@12345, biller/Biller@12345, sample client + item)
- [x] API verified end-to-end via curl: login (both roles), `/auth/me`, clients/items list, invoice create (GST math checked), sales return create, validation errors, role-based 403s
- [x] Frontend scaffolded (`frontend/`, React 19 + Vite + react-router-dom + axios)
- [x] Pages built: Login, Dashboard, Clients, Items, Users (admin), Invoices, Sales Returns
- [x] Shared `TransactionForm`/`TransactionList` components — dynamic line-item grid, live client-side GST preview (`utils/tax.js`), against-invoice picker for returns
- [x] JWT storage + auto-refresh-on-401 axios interceptor, role-based route guarding
- [x] `npm run build` succeeds; `python manage.py makemigrations/migrate` clean
- [x] `README.md` written: setup, MySQL switch-over steps, documented assumptions (region code, GST-type selection, FY calc, no-edit-only-create+delete on transactions)

## Not done / open items

- [ ] **Browser UI testing** — no browser automation tool was available in this environment. The API contract the UI calls has been verified directly, but the UI itself has not been clicked through. Run `npm run dev` + `python manage.py runserver` and walk through Login → create Invoice → create Sales Return before trusting it.
- [ ] MySQL not actually exercised — settings support it (`DB_ENGINE=mysql` env var, `mysqlclient` confirmed installable) but no MySQL server was available locally, so migrations have only run against SQLite.
- [ ] No automated test suite (pytest/Django test client, or frontend component tests) — everything so far is manual/curl verification.
- [ ] No pagination/search UI on the frontend lists (API supports `?search=` and pagination; frontend just pulls `page_size=100-200` and shows everything).
- [ ] No edit capability on Invoices/Sales Returns by design (create + view + delete only) — confirm this matches actual business need before go-live.
- [ ] `oth_amt` (other amount) field exists on the header model/API but has no UI input yet — always defaults to 0.
- [ ] No production deployment config (gunicorn/nginx, static file serving for the built React app, HTTPS, `DEBUG=False` checklist, secret key rotation).

## Known assumptions (see README for detail)

- Single region code (`DEFAULT_REGION_CODE`, default `HO`) — schema has no RegionMaster.
- GST type (S/I/U) is chosen manually per document, not derived from a company-state master.
- Financial year auto-computed from invoice date (Apr–Mar).
