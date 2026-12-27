<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Store
- The catalog (products, sizes with stock, photos) and store settings (brand texts, bolívar rate, payment methods) live in Lovable Cloud tables; public pages read them through `src/lib/catalog.functions.ts` and the query options in `src/lib/catalog-queries.ts`; never add mock products or a second catalog source (why: the owner manages everything from `/admin` and left Shopify).
- The cart is browser-only (zustand, `src/stores/cartStore.ts`); prices and stock are re-checked on the server at checkout.
- Checkout is the site's own `/pagar` page with manual local payments: `submitOrder` (`src/lib/orders.functions.ts`) re-prices the cart from the database, stores the proof in the private `payment-proofs` bucket, and the `place_order` SQL function inserts the order and takes stock in one transaction; `set_order_status` returns stock on cancel (why: stock must never drift from orders).
- The admin panel lives under `src/routes/_authenticated/admin*` and talks to the database with the browser client; access is enforced by RLS with `has_role(..., 'admin')`, and admins are granted by email through `admin_emails` + `claim_admin()` (why: RLS is the security boundary, the route guard only picks the UI).
- Product photos are in the private `product-images` bucket and served by `/api/public/img/$`, which only returns photos of published garments and the saved logo; admin screens show stored files with `AdminImage` signed URLs (why: the workspace blocks public buckets and hidden garments must stay private).
- `src/lib/brand.ts` holds only fallback brand texts; live values come from `store_settings`.
- Editable page texts, section visibility, logo and appearance live in the single `store_settings.site_content` JSON value; `parseSiteContent` (`src/lib/site-content.ts`) is its only reader and supplies the defaults, so new editable copy goes there and in the Ajustes tabs, not into new columns or hard-coded strings (why: the owner controls the whole page from Ajustes and bad saved values must never break the storefront).
- BCV refreshes read bcv.org.ve through the Firecrawl gateway connection (its TLS chain fails direct fetch), apply a rate only once its value date has arrived in Venezuela, and have an authenticated managed callback and an admin-only server function; persist USD and value date in `store_settings` and the failure notice in the admin-only `store_admin_status`, retaining the last valid rate on failure. General settings saves must not overwrite a synchronized rate; retain manual entry until the first successful sync (why: all price displays share one source).

- Customer pages and checkout live under `_authenticated`; customer server functions enforce the verified user and RLS, and proof replacement is atomic and pending-only. Order ownership is never inferred from a supplied email (why: customers must only access their own purchases).
- The workshop reuses products and variants: workshop-only garments are filtered out of catalog reads, designs stay private and account-owned in customization_designs (one row per personalized garment, with an optional second-face file and placement), and place_order verifies and links each design transactionally while choosing the single- or both-face surcharge from the stored files, never a browser flag (why: customization must not split inventory or trust browser prices).
- Collections are rows of the `collections` table and a garment belongs to at most one through `products.collection_id`; hidden collections are filtered by RLS, so their garments simply read as ungrouped. Catalog filters live in the `/catalogo` address and are applied by the pure helpers in `src/lib/catalog-filters.ts` over the already-loaded catalog (why: one catalog read serves every filter, and filtered views stay shareable).
- The customer directory reads registration metadata through the admin-checked `admin_customer_directory` RPC; never grant browser access to `auth.users` or expose a service client. Lists/exports page through results and summaries aggregate in SQL (why: registered accounts without purchases must be included securely at scale).

- Payment methods are owner-defined entries in store_settings.payment_methods; order inserts snapshot their label in orders.payment_method_label, so renaming or deleting a method never relabels prior purchases.
- Order stages move one step at a time (forward or back) and are enforced in `set_order_status`; only cancelled orders can be removed, through the admin-checked `delete_cancelled_order` RPC, with stored files cleaned up afterwards by `deleteCancelledOrder` (why: the buttons in `/admin` are only the UI, the database is the rule).
- Display order numbers come from the immutable database sequence in `orders.order_number`, formatted only by `formatOrderNumber`; UUIDs remain action and ownership keys (why: concurrent purchases and deletions must not duplicate numbers or change access checks).
- Lovable-only services keep working unchanged, and each has an environment-selected fallback for hosting elsewhere: the sign-in broker (`usesDirectSignIn`, `VITE_AUTH_MODE`), owner email (`sendOwnerNotice`) and the Firecrawl gateway (`firecrawlTarget`); the build target comes from `NITRO_PRESET`, never from `vite.config.ts`. New Lovable-only calls go behind the same kind of switch and into `.env.example` and `DEPLOY.md` (why: the owner wants to be able to deploy to Vercel or AWS without breaking the Lovable build).
