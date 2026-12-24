# Springfield Devs website

## Run a local site

Use a fresh checkout with the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) and Docker Compose. Run these commands separately from the repository root:

```sh
docker compose up -d
dotnet run --project SgfDevs --launch-profile Local
```

The first run installs Umbraco in SQLite, imports fictional pages and media records with uSync, copies the images to SeaweedFS and creates three members. Wait for the app to start listening. You don't need a database backup, private credentials or an import through the backoffice.

| Where | Login | Default password |
| --- | --- | --- |
| [Website](http://127.0.0.1:15084/) | None | |
| [Member login](http://127.0.0.1:15084/login/) | `river`, `sky` or `ash` | `LocalMember!123` |
| [Umbraco](http://127.0.0.1:15084/umbraco/) | `admin@example.test` | `LocalAdmin!123` |
| [Mailpit](http://127.0.0.1:18025/) | None | |

To try password recovery, use `river@example.test` on the [forgotten password page](http://127.0.0.1:15084/forgotten-password/). Mailpit catches the email without sending it outside your machine.

Keep these logins on loopback. To override either password, set it **before the first run**:

```sh
dotnet user-secrets set AdminPassword 'replace-with-a-strong-password' --id sgf-fixtures
dotnet user-secrets set MemberPassword 'replace-with-a-strong-password' --id sgf-fixtures
```

The Local profile uses `LocalDevelopment/settings.json` and only these two keys from a separate secrets store. It does not use the site's normal database, newsletter, Meetup, Sessionize, analytics or Sentry configuration. CI uses the documented defaults and disables schema exports.

### Restart or reset

Restart after pulling changes. uSync imports the Git schema on startup and exports local schema edits on save. It does not reapply the fictional pages, reset passwords or reschedule the demo event on restart. Review schema diffs before committing them.

Stop the site with Ctrl+C. `docker compose down` stops the services and keeps media. For a second checkout, export a unique `COMPOSE_PROJECT_NAME` and different `SGF_SITE_PORT`, `SGF_MEDIA_PORT`, `SGF_SMTP_PORT` and `SGF_INBOX_PORT` values in the shell before running either command. The defaults are 15084, 18333, 11025 and 18025 respectively. Compose derives the project name from the checkout directory name, which can match another clone.

To discard local changes or recover from an interrupted installation:

1. Stop the app. Run `docker compose ps -a` and confirm the project belongs to this checkout. Never reset an existing private installation.
2. Move `SgfDevs/umbraco/Data` outside the checkout. It should contain only the local `sgf-local.db` or `sgf-local.installing` marker and related runtime files. Stop if you find another database.
3. Run `docker compose down --volumes` for this checkout only. This deletes its SeaweedFS data.
4. Run the two startup commands again.

### Edit fixtures

The seven schema directories live under `SgfDevs/uSync/v18`. Keep editorial exports out of that folder. Use a disposable Local installation to author fictional documents and media in Umbraco. Export content and media through uSync and copy the reviewed records to `LocalDevelopment/uSync`. Keep the physical image paths under `LocalDevelopment/MediaFiles` relative to `/media/`.

Keep picker targets stable, including the keys of Companies, Groups and the four tag groups. Member references use the keys in `LocalDevelopment/members.json`. The local setup moves the sample Dev Night two weeks ahead at installation. Never use a live export as a fixture.

## Deployment and editorial transfers

With `SGFDevs__DeploySchema=true`, the app validates and imports the bundled schema before serving requests on **every startup**, including pod replacements. The import uses only the seven schema handlers. uSync maps installation-specific keys on built-in Umbraco properties. A failed validation or import blocks startup. Umbraco environment permissions deny ordinary changes to document types, data types, media types, member types, templates and languages, including for administrators.

Review existing schema differences and rehearse the release in staging before promoting the production image. Plan any destructive changes and verify a database recovery point first. The deployment uses one replica with Recreate, so a failure can mean downtime. Reverting an image does not restore deleted data.

The default deployed uSync dashboard handles content and media only. Its temporary working folder is separate from the image's schema. Uploading a ZIP replaces that folder. A pod replacement can discard it.

- **Refresh staging:** match the schema versions, back up the destination and review ongoing staging edits. Use Everything to export a clean ZIP from production. Upload it on staging, review the report and import the intended changes.
- **Promote a few pages:** export from staging. On production, upload the ZIP, then close the dialog after extraction instead of clicking Import. Run a report. Import individual items from their details, starting with required parents and dependencies. Check for unrelated differences before publishing.
- ZIPs contain records, not member accounts or image bytes. The deployed export excludes the Members media folder. Copy required media files separately at the same storage paths and check member references. Treat the archive as private.

## Tests

```sh
dotnet test SgfDevs.slnx
```

CI also runs `python3 LocalDevelopment/test_site.py` after building the solution and starting Compose. Use a fresh disposable checkout and empty Compose project for that test. It installs and restarts the real site, checks pages, member login, directory search, media and mail delivery, and leaves its local data in place. A separate temporary installation checks that the deployment registers compiled templates, leaves content empty and refuses malformed schema.

## Building CSS

The compiled CSS is checked in. To edit it, install Node.js and run `npm ci` in `SgfDevs`. Use `npm run build` to compile once or `npm run css` to watch for changes.
