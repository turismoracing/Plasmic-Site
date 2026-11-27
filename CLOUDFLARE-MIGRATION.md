# Cloudflare migration preview

The `codex/cloudflare-static` branch builds a static snapshot using `node cloudflare-static-build.cjs`. It reads the latest published Plasmic content, preserves existing redirects, and includes known product variants. Cloudflare must rebuild after published content or catalog changes. New product and variant URLs must be added to the build script or existing redirect destinations before release. The preview must be tested for product, pricing, cart, checkout, forms, and mobile behavior before connecting the public domain.
