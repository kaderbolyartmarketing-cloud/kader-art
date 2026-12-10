import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// Default config: no incremental cache. Nearly every page is rendered per request
// (`dynamic = 'force-dynamic'`), so no R2 cache bucket is needed for staging.
export default defineCloudflareConfig()
