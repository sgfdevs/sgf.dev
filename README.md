# Springfield Devs

This is the source code for [sgf.dev](https://sgf.dev), the Springfield Devs community website. It's built with [Umbraco](https://umbraco.com/) and ASP.NET Core.

## Run the site locally

Install the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) and [Docker with Compose](https://docs.docker.com/compose/install/). Start Docker, then run these commands from the root of a fresh clone:

```sh
docker compose up -d
dotnet run --project src/SgfDevs.LocalSeeder
dotnet run --project src/SgfDevs.Web
```

The seeder sets up Umbraco with sample pages, images and member accounts. Run it once, with the website stopped. You don't need a database backup or private credentials.

Once the site starts, open [localhost:15084](http://localhost:15084/). You can skip the seeder on future runs.

To stop the site, press `Ctrl+C`, then run `docker compose down`. Your changes and uploads will still be there next time.

## Local accounts and email

| Account | Sign in at | Username | Password |
| --- | --- | --- | --- |
| Member | `/login/` | `piedpiper`, `hooli` or `middleout` | `LocalMember!123` |
| Umbraco admin | `/umbraco/` | `admin@example.test` | `LocalAdmin!123` |

Mailpit catches emails from the local site, including password resets. Open your inbox at [localhost:18025](http://localhost:18025/).

## Working with Umbraco

We use [uSync](https://docs.jumoo.co.uk/usync/) to keep the Umbraco schema in Git. For example, adding a field to the Event document type changes the schema. Filling in that field for a specific event changes the content.

Make schema changes in your local backoffice. When you save, uSync writes the changes to [`uSync/v18`](src/SgfDevs.Web/uSync/v18). Review and commit those files with your code. After pulling changes, restart the site to import the latest schema.

On every startup, staging and production validate and import the schema bundled with the release before serving requests. If either step fails, the site won't start. Both environments restrict schema edits in the backoffice.

Each environment keeps its own content, media and member accounts. Deployments don't import them. Never commit production data.

## Running tests

```sh
dotnet test
```

## Editing styles

You only need [Node.js](https://nodejs.org/) if you're editing styles. To recompile CSS whenever you save an SCSS file, run:

```sh
cd src/SgfDevs.Web
npm ci
npm run css
```

## Resetting your local site

To start over, stop the site, delete `src/SgfDevs.Web/umbraco/Data` and run `docker compose down --volumes` from the repository root. This removes your local database and uploaded media.

Run the [startup commands](#run-the-site-locally) again to create a fresh site.

## Contributing

Found a bug or have an idea for the site? [Open an issue](https://github.com/sgfdevs/sgf.dev/issues) or send us a pull request.
