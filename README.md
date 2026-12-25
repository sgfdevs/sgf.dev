# Springfield Devs

The SvelteKit frontend for [sgf.dev](https://sgf.dev). [Umbraco](https://github.com/sgfdevs/cms.sgf.dev) manages content and member accounts.

## Local development

Install Node.js 26, then run:

```sh
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The initial route renders the Springfield Devs logo without a CMS connection.

## Development commands

- `npm run check` checks TypeScript and Svelte components. Warnings fail the check.
- `npm run lint` runs Oxlint and checks formatting with Oxfmt.
- `npm run format` formats the project and sorts Tailwind classes.
- `npm run build` builds the Node.js server.
- `npm start` runs the production build.

Use [shadcn-svelte](https://shadcn-svelte.com/) for UI components. Keep route-specific components next to the routes that use them.
