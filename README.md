# Store operations

Use PostgreSQL, a persistent DATABASE_URL and HTTPS. Set SITE_URL to the canonical origin without trailing slash. Apply the Drizzle schema to the intended database before deployment. The first storefront load inserts the starter catalogue once. Keep the public assets directory in deployments. Use a trusted proxy that overwrites forwarding headers; rate limits use the IP supplied by that proxy. Keep Next.js server action origin protection enabled.

## Owner setup

1. In your hosting secret manager generate 32 random bytes (for example `openssl rand -hex 32`) and assign the result to ADMIN_SETUP_TOKEN. Never use NEXT_PUBLIC_ variables for tokens. Restart the server.
2. Visit /admin over HTTPS. Choose Initial setup or password recovery. Enter the token and a unique password (12 or more characters). Save it in a password manager. The account is the single store owner. Remove ADMIN_SETUP_TOKEN and restart. No default login exists.
3. For lost passwords set a fresh ADMIN_RECOVERY_TOKEN the same way, restart, and use the same screen. Remove the token immediately and restart after resetting. Password updates invalidate prior sessions. Do not share the owner login. Sign out on shared devices.

## Launch checklist

- Review the four illustrative phones, generated images, banners and categories. They are editable examples, not assertions about stock. Hide unverified listings. Enter approved model photos, pricing and inventory. No WhatsApp or social links are assumed.
- Set business details, location, title, icon, logo, brand assets, team, store photos, privacy and terms. Media files are public: upload only approved images, never confidential documents. Upload in Media before choosing in editors. The gallery accepts external HTTPS video links. Review testimonials for consent before publishing.
- Pricing CSV: export first, keep id/version columns and headings, edit numeric fields without currency separators, local dates as YYYY-MM-DDTHH:mm (IST), one variant per line as name|price|stock. Reimport, check staged changes, save. Variant price overrides offers. Blank prices mean enquiry only. No online payments or order collection.
- Schedule encrypted PostgreSQL backups including the files table with your hosting provider. Restrict access, test restores, define enquiry retention, monitor server logs, verify forms and run accessibility and physical device tests before a public launch.
