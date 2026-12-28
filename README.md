# Springfield Devs

The SvelteKit frontend for [sgf.dev](https://sgf.dev). [Umbraco](https://github.com/sgfdevs/cms.sgf.dev) manages content and member accounts.

## Local development

Install Node.js 26, then run:

```sh
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173).

## Umbraco

Run [the CMS locally](https://github.com/sgfdevs/cms.sgf.dev#run-the-site-locally) to serve the homepage and other published pages. The default CMS origin is `http://127.0.0.1:15084`. To use another instance, set `CMS_URL` in `.env` for development or in the server environment at runtime.

The shared layout reads navigation and metadata from the published Site Settings document. On a fresh CMS installation, pages can return 503 for about a minute while Umbraco builds its content index.

Use `getPageByPath`, `getContent` and `getSiteSettings` from `#lib/server/api/content.ts` for public content. Keep authenticated and preview requests on the uncached client. The browser loads media directly from the CDN.

Relative media paths resolve against `CMS_URL`. If the CMS is private, configure Umbraco to return absolute CDN URLs for the browser.

Outside development, public reads wrapped in `cachedContent` share an in-memory cache of up to 200 results per server process. This includes published content and directory skill filters. Directory results, featured members and individual profiles bypass the cache. Leadership, group and presentation reads can share an in-flight request but are not stored. Each subsequent request checks the CMS for changes to member approval.

After 60 seconds, the next request returns the stored result and refreshes it in the background. Temporary CMS failures leave the last successful result available until eviction or restart. A confirmed removal or access change clears it.

### Routing

Umbraco owns editorial URLs, including the homepage. The layout reads the published Home GUID alongside Site Settings. Page requests send that GUID in `Start-Item` to distinguish the website from the separate Tags tree, which can contain identical paths. Without exactly one published Home root and one Site Settings document, the server returns 503 before looking up a page.

`src/routes/[...path]/+page.server.ts` resolves published paths and selects pages by document type. Explicit SvelteKit routes, such as the health endpoints, take precedence over the catch-all.

To enable `/cms` and `/umbraco`, set `CMS_BACKOFFICE_URL` in the server environment to the canonical public HTTPS backoffice URL, for example `https://cms.example.org/umbraco`. Use a separate origin without credentials, a query or a fragment. Both shortcuts return 404 if the setting is missing or invalid. They never use `CMS_URL`, which can be private.

### Member accounts

The browser requests `/api/account` from SvelteKit after each navigation and when restoring a page from the back/forward cache. Public page loads do not read account cookies. Active forms include their kind in the request, such as `/api/account?form=login`. Only the matching form consumes a one-time confirmation. The recovery confirmation needs no anonymous antiforgery token.

Only the published profile editor requests `/api/account?profile`. SvelteKit checks the session before it reads the private profile. If the session check confirms the visitor is signed out, the editor redirects to the published login page when one is available. Validation errors leave edits and the uploaded image in the form. Profile images can be up to 10 MiB. The production server defaults to an 11 MiB request limit to allow for multipart overhead.

Account controls require JavaScript. SvelteKit forwards form submissions to Umbraco, which manages identities and validates antiforgery tokens. Password reset forms read the member ID and token from the browser URL and submit them in the POST body. Account responses, submissions, reset links and one-time confirmations use `private, no-store`.

### Search indexing

By default, `/robots.txt` disallows crawling and pages include `noindex, nofollow`. Set `SEARCH_INDEXING_ENABLED=true` in the server environment to allow crawling and omit the robots meta tag.

### Analytics

Plausible runs only when the server's `ORIGIN` and the browser origin both match `https://www.sgf.dev`. Development mode always disables it. Search indexing is independent.

The site sends pageviews to `https://plausible.sgf.dev/api/event` after SvelteKit resolves each new path. Account pages, individual member profiles and errors are excluded. Page URLs omit queries and fragments. Only the origin of an external HTTP or HTTPS referrer is included.

### Updating the API clients

- `npm run openapi:fetch` downloads the Delivery and default API specifications from the configured CMS.
- `npm run api-client:generate` runs Orval against the checked-in specifications without contacting the CMS. The default API client includes only the operations listed in `scripts/default-api-operations.ts`.
- `npm run api-client:sync` runs both commands.

Commit changes to `openapi/` and `src/lib/server/api/generated/` together. CI regenerates both clients and checks for differences.

## Tests

No CMS installation is required. After `npm ci`, install Chromium's headless shell and run the full suite:

```sh
npx playwright install --only-shell chromium
npm test
```

`npm test` runs the unit and component tests, builds SvelteKit once, then runs both Playwright suites.

- `npm run test:unit` runs logic tests in Node.js without a browser.
- `npm run test:component` runs Storybook interactions and accessibility checks in Vitest Browser Mode.
- `npm run test:integration` checks HTTP responses without launching a browser.
- `npm run test:e2e` runs browser workflows in Chromium.

Run `npm run build` before running either Playwright suite independently. One worker starts SvelteKit and a fake CMS on separate loopback ports and reuses both servers across tests. Each test gets a fresh request or browser context. The app cache persists, so use distinct cache keys for different CMS responses.

### Storybook

Browse shared components under UI and their use on the site under Site. Stories use fictional Silicon Valley data and local copies of the seeder artwork. They don't need a running CMS.

Every story runs in Chromium. Add a `play` function for interactions worth checking, such as keyboard navigation or the values a form submits. The newsletter stories skip axe's contrast rule. Other contrast exceptions apply only to the blue call to action, card ribbons and sponsor link that retain the original site colors.

- `npm run storybook` serves the stories at [127.0.0.1:6006](http://127.0.0.1:6006). To include accessibility checks in a manual run, select Accessibility in the Component tests panel.
- `npm run build-storybook` writes the static site to `storybook-static/`.

## Development commands

- `npm run check` checks TypeScript and Svelte components. Warnings fail the check.
- `npm run lint` runs Oxlint and checks formatting with Oxfmt.
- `npm run format` formats the project and sorts Tailwind classes.
- `npm run build` builds the Node.js server.
- `npm start` runs the production build with adapter-node.

Use [shadcn-svelte](https://shadcn-svelte.com/) for UI components. Group page components by feature in `src/lib/components/`.
