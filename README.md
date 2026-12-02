# My Bizz

The project is organized into a React frontend and a separate backend workspace:

```text
frontend/
  src/
    auth/
    website/
    user-dashboard/
    business-dashboard/
    admin-dashboard/
    routes/
    components/
backend/
  auth/
  users/
  businesses/
  admin/
  middleware/
  models/
  routes/
```

## Local authentication setup

Install Node.js 24 or newer. From the project root, install both applications:

```sh
npm --prefix backend install
npm --prefix frontend install
```

In separate terminals, start the authentication server and the frontend:

```sh
npm --prefix backend run dev
npm --prefix frontend run dev
```

Open the Vite URL shown in the terminal. The development server proxies `/api` requests to the backend at `127.0.0.1:3001`. Register a user or business account, then log in with the corresponding account type. Admin accounts cannot be registered publicly; create one in an interactive terminal:

```sh
npm --prefix backend run create-admin
```

The command prompts for a name, email and password without echoing the password. Each dashboard is checked against the authenticated role on the server. Sessions expire after eight hours; logging out invalidates the session. Accounts and sessions are stored in the local, ignored `backend/data/` directory. To use a different database file, set `DATABASE_PATH` before starting the server or creating an admin.

After user login, the profile dashboard provides tabs for profile, messages, enquiries, reviews, favourites, addresses, notifications, settings, help and FAQs. Name changes and address management are saved to the local database. Messaging, enquiry tracking, reviews, favourites and notifications are not connected yet. Restart the backend after updating the code so its database tables and API routes are initialized. If running the backend on a different port, set `BACKEND_URL` to its URL before starting Vite.

After business login, the business dashboard provides tabs for the business profile, details, services, products, gallery, reviews, enquiries, messages, promotions, insights, reports, billing, settings and team permissions. Business details and service/product listings can be saved, edited and deleted per business account. Listings are not yet published on the public website. Gallery, reviews, enquiries, messages, promotions, analytics, billing and team management are not connected yet.

The home-page search searches MongoDB business, service and product category records together by text. The location field accepts free text from anywhere in the world, but does not filter results because the collection has no location data. The category browser displays product departments and service types as expandable tiles; select a group, category or subcategory to see matching results. The search page also offers dependent department/service type, category and subcategory filters; apply them to refine the current search. Product category detail pages show a locally generated description and illustration, not actual product information or photography. Search results link to category details with an enquiry form preview. The collection contains taxonomy data, not individual listings or locations, so individual listing details and location filtering are not available. Enquiry submission is disabled; contact/enquiry delivery and password recovery are not connected.

The backend also exposes MongoDB category data at `GET /api/catalog/categories`. `backend/.env` configures the local MongoDB service, the `bizzconnect` database and its `anjali-bizzconnect` collection; copy `backend/.env.example` if needed. The endpoint returns only the category fields, not account data. Optional `type` is `business`, `service` or `product`; `limit` is 1–100 (default 50), and `offset` starts at 0. The response includes `categories`, `offset`, `limit` and `hasMore` for pagination. MongoDB errors return 503. MongoDB does not replace SQLite authentication.

For Vercel, set `MONGODB_URI`, `MONGODB_DATABASE` and `MONGODB_COLLECTION` in the deployment environment and use a hosted MongoDB server reachable from Vercel; a local `127.0.0.1` address will not work. The public catalog does not require SQLite. Account and dashboard routes still require durable SQLite-compatible storage, which Vercel's read-only, ephemeral filesystem does not provide; they return an error if the database cannot open. Do not use `/tmp` for persistent accounts.

The root `vercel.json` directs API requests to the backend and rewrites frontend application routes to the Vite SPA entry point. When adding a frontend route in `App.jsx`, include it in the SPA rewrite so direct navigation and refresh work on Vercel.

After admin login, the admin dashboard displays account, business, service and product totals, and searchable read-only previews of up to 100 recent records in each section. Account previews include all roles. Search applies only to the loaded preview, not the entire database. Signed-in admins can create additional admin accounts from Users Management; the first admin must be created with the terminal command above. Enquiries, reviews, categories, analytics, CMS, promotions, notifications, payments, settings, support and audit logs are not connected; admin editing, approvals and deletion are not available.

Password reset, email verification, and social login are not implemented. This local setup is not production-ready: deployment requires HTTPS, a shared session/rate-limit store, deployment-specific proxy configuration, and a production security review. In production the session cookie is marked `Secure`.

The frontend is a React application built with Vite. Run the authentication integration tests, production build and lint checks with:

```sh
npm --prefix backend test
npm --prefix frontend run build
npm --prefix frontend run lint
```
