# NYC Bodega: handover checklist (for a sale)

Everything runs from this repo plus one Google Sheet with a bound Apps Script. No server, no database.

1. **Repo**: GitHub > Settings > Transfer ownership to the buyer's GitHub account. GitHub Pages and the custom domain move with it (re-save the custom domain under Pages if HTTPS drops).
2. **Domain**: GoDaddy account-to-account push of nycbodega.com to the buyer; DNS records stay the same (GitHub Pages).
3. **Data + backend**: the buyer opens the Google Sheet "NYC Bodega Cheese Votes", File > Make a copy (the Apps Script copies with it: votes, Stories, Tags, Cats, Claims), then in the copy: Extensions > Apps Script > Deploy > New deployment > Web app, execute as Me, access Anyone. Copy the new /exec URL.
4. **Three settings in js/config.js**:
   - `CHEESE_API_URL`: the buyer's new /exec URL
   - `PAYPAL_EMAIL`: the buyer's PayPal email (owner claim payments, $5/month)
   - `GOOGLE_PLACES_KEY`: the buyer's own Google Places API (New) key, referrer-locked to nycbodega.com (or blank to turn the Google part of the Cheese-o-Meter off)
5. **In the Apps Script copy**: set `PP` (PayPal email) and `NOTIFY` (where claim emails go) at the bottom of Code.gs, then redeploy.
6. **Bodega Cats photos**: the copy saves new uploads to a Drive folder "NYC Bodega Cats" in the buyer's Drive (created on first upload). Existing approved photos keep working from the seller's Drive until the buyer re-uploads them.
7. **Active owner subscriptions**: PayPal subscriptions can't move between accounts. Tell verified owners to re-subscribe with the buyer, or keep them on the old account until they end.
8. **GitHub Actions**: the daily news workflow (news.yml) runs in the repo and moves with it; no secrets needed.

## Owner claims (how they work)
Owner looks up the store on For owners > Claim this bodega > form saves a row in the Claims tab > PayPal monthly subscription (custom = claim id) > PayPal IPN marks `paid` > owner of the site sets `approved` = yes > Verified badge, hours, deal and a gold map pin appear.
