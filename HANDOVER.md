# NYC Bodega: handover checklist (for a sale)

Everything runs from this repo plus one Google Sheet with a bound Apps Script. No server, no database.

1. **Repo**: GitHub > Settings > Transfer ownership to the buyer's GitHub account. GitHub Pages and the custom domain move with it (re-save the custom domain under Pages if HTTPS drops).
2. **Domain**: GoDaddy account-to-account push of nycbodega.com to the buyer; DNS records stay the same (GitHub Pages).
3. **Data + backend**: the buyer opens the Google Sheet "NYC Bodega Cheese Votes", File > Make a copy (the Apps Script copies with it: votes, Stories, Tags, Cats, Claims), then in the copy: Extensions > Apps Script > Deploy > New deployment > Web app, execute as Me, access Anyone. Copy the new /exec URL.
4. **PayPal: one cell.** In the sheet copy, open the Settings tab and put the buyer's PayPal email in paypal_email (and their email in notify_email). That's the only place to change it.
5. **Two settings in js/config.js**:
   - `CHEESE_API_URL`: the buyer's new /exec URL
   - `GOOGLE_PLACES_KEY`: the buyer's own Google Places API (New) key, referrer-locked to nycbodega.com (or blank to turn the Google part of the Cheese-o-Meter off)
6. **Bodega Cats photos**: the copy saves new uploads to a Drive folder "NYC Bodega Cats" in the buyer's Drive (created on first upload). Existing approved photos keep working from the seller's Drive until the buyer re-uploads them.
7. **Active owner subscriptions**: PayPal subscriptions can't move between accounts. Tell verified owners to re-subscribe with the buyer, or keep them on the old account until they end.
8. **GitHub Actions**: the daily news workflow (news.yml) runs in the repo and moves with it; no secrets needed.

## Owner claims (how they work)
Owner looks up the store on For owners > Claim this bodega > form saves a row in the Claims tab > PayPal monthly subscription (custom = claim id) > PayPal IPN marks `paid` > owner of the site sets `approved` = yes > Verified badge, hours, deal and a gold map pin appear.

## Store pages + owner sign-in (2026-12-28)
- Every bodega has a page, made on the fly: `bodega.html?n=<name>&a=<address>&ll=<lat,lng>` (the 🏪 Store page pill on every card). It shows the live grade, Cheese-o-Meter, directions and a Claim box; verified stores also show the owner's phone, hours, deal, about, news, menu and inventory.
- Owners sign in at `account.html` with the email on their approved claim: the Apps Script emails a 6-digit code (15 min), then a 30-day sign-in. They edit their page there. Data lives in the sheet tabs `Pages` (one JSON row per store) and `OwnerAuth`. Saving also updates hours/deal in `Claims`.
- Only claims with approved = yes can sign in. Codes are sent by MailApp from the sheet owner's Gmail (about 100 emails a day on a free Google account).

- Owner sign-in is free for everyone (2026-12-28): any email gets a code; on a store page the owner taps 'I own this bodega' and the store is added (Claims row, paid = free). One owner per store; the page goes live at once labeled 'Owner page'. To block one, type no in its approved column. The $5 claim adds the ✔ Verified badge and gold pin.

## Merch (Redbubble) - tell the buyer
- Redbubble shop "NYCBodegaShop" (https://www.redbubble.com/people/NYCBodegaShop/shop, account usproblogger@gmail.com, created 2026-12-29) has 5 Queso / Cheese-o-Meter designs (works 187379238, 187379279, 187379312, 187379360, 187379397). At sale, Alex changes the account email to the buyer's (or the buyer re-uploads designs to their own shop). The older shop "NYCBodega" on nycbodegacom@gmail.com is stuck (that inbox is inaccessible) and is not used.
- The store is still PRIVATE: Redbubble keeps it hidden until the 4 "Get paid" steps are done (payout method, tax info, phone and email confirmation). Until then some visitors get a 404 on the home page "Queso merch" button (links to https://www.redbubble.com/shop/ap/187379238).
- The new owner should complete those steps with their own details so the shop goes public and payouts go to them.
