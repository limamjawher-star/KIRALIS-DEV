# Design and pricing release

Owner-approved subscription offer: 49 TND/month or 490 TND/year per agency; first month free for new eligible agencies, followed by a manually arranged paid term. Annual savings 98 TND vs 588 TND for 12 paid months (16.7%, displayed rounded to 17%). No payment capture, automated billing, trial entitlement tracking, expiry or subscription enforcement added. Do not claim an active trial from offer copy. Confirm tax and invoicing terms before accepting paid subscriptions.

New public /pricing route exposes only static offer information and signup/sign-in links. Owner-only /settings/subscription displays offer, not account billing status. Signup and settings use shared pricing constants. Private operations remain protected.

Design refresh: separate dashboard KPI panels, larger titles and values, prominent bookings shortcut, consistent shared panel shapes, stronger navigation hierarchy, less topbar and mobile navigation animation, refreshed auth layout, light/dark styles. Existing data logic, roles, workflows and branding preserved. No new packages or SQL migrations. Source changes require CI and authenticated visual review at desktop and phone widths. Public pricing and signup rendering also require browser tests. No production hosting or billing changes.
