# Springfield Devs

This is the source code for [sgf.dev](https://sgf.dev), the Springfield Devs community website. It's built with [Umbraco](https://umbraco.com/) and ASP.NET Core.

## Run the site locally

Install the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) and [Docker with Compose](https://docs.docker.com/compose/install/). Start Docker, then run these commands from the root of a fresh clone:

```sh
docker compose up -d
dotnet run --project SgfDevs
```

The first run sets up Umbraco with sample pages, images and member accounts. You don't need a database backup or any private credentials.

Once the site starts, open [http://127.0.0.1:15084](http://127.0.0.1:15084/).

To stop the site, press `Ctrl+C`, then run `docker compose down`. Your changes and uploads will still be there next time.

## Local accounts and email

| Account | Username | Password |
| --- | --- | --- |
| [Member](http://127.0.0.1:15084/login/) | `piedpiper`, `hooli` or `middleout` | `LocalMember!123` |
| [Umbraco admin](http://127.0.0.1:15084/umbraco/) | `admin@example.test` | `LocalAdmin!123` |

[Mailpit](http://127.0.0.1:18025/) is your local inbox for emails from the site, including password resets.

## Working with Umbraco

We use [uSync](https://docs.jumoo.co.uk/usync/) to keep the Umbraco schema in Git. For example, adding a field to the Event document type changes the schema. Filling in that field for a specific event changes the content.

Make schema changes in your local backoffice. When you save, uSync writes the changes to [`uSync/v18`](SgfDevs/uSync/v18). Review and commit those files with your code. After pulling changes, restart the site to import the latest schema.

With `SGFDevs__DeploySchema=true`, staging and production validate and import the schema bundled with the release on every startup, before serving requests. If either step fails, the site won't start. This setting also restricts schema edits in the backoffice.

Each environment keeps its own content, media and member accounts. Deployments don't import them. Never commit production data.

## Running tests

```sh
dotnet test
```

## Editing styles

You only need [Node.js](https://nodejs.org/) if you're editing styles. To recompile CSS whenever you save an SCSS file, run:

```sh
cd SgfDevs
npm ci
npm run css
```

## Resetting your local site

If setup was interrupted or you want to start over, stop the site first. **A reset deletes your local media.**

1. Check `SgfDevs/umbraco/Data`. If you see a database other than `sgf-local.db`, stop. Otherwise, move the folder outside the repository.
2. From the repository root, run `docker compose ps -a`. Only continue if you're sure the services belong to this clone.
3. Run `docker compose down --volumes`.
4. Run the [startup commands](#run-the-site-locally) again.

## Contributing

Found a bug or have an idea for the site? [Open an issue](https://github.com/sgfdevs/sgf.dev/issues) or send us a pull request.
