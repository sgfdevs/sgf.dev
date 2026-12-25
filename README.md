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

Run [the CMS locally](https://github.com/sgfdevs/cms.sgf.dev#run-the-site-locally) for pages that load content. The default CMS origin is `http://127.0.0.1:15084`. To use another instance, set `CMS_URL` in `.env` for development or in the server environment at runtime.

Use `delivery` from `#lib/server/api/client.ts` in server code. The browser loads public media directly from the CDN.

### Updating the API client

- `npm run openapi:fetch` downloads the Delivery API specification from the configured CMS.
- `npm run api-client:generate` runs Orval against the checked-in specification without contacting the CMS.
- `npm run api-client:sync` runs both commands.

Commit changes to `openapi/` and `src/lib/server/api/generated/` together. CI regenerates the client and checks for differences.

## Development commands

- `npm run check` checks TypeScript and Svelte components. Warnings fail the check.
- `npm run lint` runs Oxlint and checks formatting with Oxfmt.
- `npm run format` formats the project and sorts Tailwind classes.
- `npm run build` builds the Node.js server.
- `npm start` runs the production build.

Use [shadcn-svelte](https://shadcn-svelte.com/) for UI components. Keep route-specific components next to the routes that use them.
