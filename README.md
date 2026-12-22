# ORVELLA Jewellery

React and Vite storefront with a Node 24 SQLite service. Run `npm ci`, `node --test catalog.test.mjs`, then `npm run build`. For local use set DATA_DIR to a writable private directory, set a unique ADMIN_PASSWORD with at least 12 characters and run `npm start`.

## Hosting

The Docker Compose project expects an untracked .env file with ADMIN_PASSWORD and TRUST_PROXY=true behind the included Cloudflare proxy. Run `docker compose up -d --build`. The app binds to loopback port 3022. SQLite lives in the orvella-data volume. Keep this volume when updating. Back it up separately. The temporary tunnel hostname can change after restarts. Use a named tunnel and custom domain for permanent hosting.

## Operations

Visit /admin to review requests, update order status and manage availability or INR base prices. Option price differences are retained when adjusting the base price. Checkout saves requests for manual confirmation. No automatic payments, outgoing emails or shipping labels. Customers should keep their order number. Guest tracking requires a matching email. Registered accounts see requests placed while signed in. Sessions may require signing back in after deployment.

Catalog data and product photographs reference Glowza Jewelry and Modern Girl collections. Original Modern Girl image files retain their source marks. ORVELLA branding is supplied by the owner. Generated styling images are illustrative. Confirm image permissions, inventory, pricing and merchant policies before commercial promotion.

## Women's earrings

The 800-item collection uses INR selling prices and finish-specific galleries from the public Voylla women’s earrings collection. The gallery URL index is in earrings.json. The 5,121 full-size files live on Oracle under gallery/ and are mounted read-only. To populate a new host, run python3 fetch-gallery.py with requests installed and then python3 thumbnails.py with ImageMagick convert installed. Both commands skip completed files. Without local originals the gallery route redirects to the corresponding public Shopify photo. The thumbnail generator does not modify original photos.

Test with node --test catalog.test.mjs. The optional verify-gallery.py script checks a populated gallery before release.
