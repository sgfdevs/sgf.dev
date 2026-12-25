using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Permissions;
using Umbraco.Cms.Core.Web;
using uSync.BackOffice;
using uSync.BackOffice.Configuration;
using uSync.BackOffice.Services;
using uSync.BackOffice.SyncHandlers.Models;
using static Umbraco.Cms.Core.Constants.Permissions.Entities;

namespace SgfDevs.Configuration;

internal sealed class DeployedSchema : IEnvironmentPermissionsConfigurator
{
    private const string SchemaFolder = "uSync/v18";
    private const string SchemaSet = "GitSchema";
    private static readonly string[] SchemaTypes =
        ["ContentType", "DataType", "Language", "MediaType", "MemberType", "RelationType", "Template"];

    public void Configure(IEnvironmentPermissionsBuilder builder) => builder.Deny(
        DocumentType.Create, DocumentType.Update, DocumentType.Delete,
        MediaType.Create, MediaType.Update, MediaType.Delete,
        MemberType.Create, MemberType.Update, MemberType.Delete,
        DataType.Create, DataType.Update, DataType.Delete,
        Template.Create, Template.Update, Template.Delete,
        Language.Create, Language.Update, Language.Delete);

    public static void Register(IUmbracoBuilder builder)
    {
        builder.EnvironmentPermissionsConfigurators().Add<DeployedSchema>();

        // ZIP uploads replace the entire uSync working folder.
        builder.Services.PostConfigure<uSyncSettings>(settings =>
        {
            settings.Folders = ["umbraco/Data/TEMP/Editorial"];
            // Umbraco assigns installation-specific keys to built-in media and member properties.
            settings.KeyConflict = SyncKeyConflictMode.Map;
            settings.ImportAtStartup = "None";
            settings.ImportOnFirstBoot = false;
            settings.ExportAtStartup = "None";
            settings.ExportOnSave = "None";
        });
        builder.Services.PostConfigure<uSyncHandlerSetSettings>("Default", set =>
        {
            set.HandlerDefaults.Enabled = false;
            set.Handlers["ContentHandler"] = new HandlerSettings();
            set.Handlers.TryAdd("MediaHandler", new HandlerSettings());
        });
        builder.Services.Configure<uSyncHandlerSetSettings>(SchemaSet, set =>
        {
            set.HandlerDefaults.Enabled = false;
            foreach (var type in SchemaTypes)
                set.Handlers[$"{type}Handler"] = new HandlerSettings();
            set.Handlers["TemplateHandler"].Settings["UsingRazorViews"] = true;
        });
    }

    public static async Task ImportAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var provider = scope.ServiceProvider;
        using var context = provider.GetRequiredService<IUmbracoContextFactory>().EnsureUmbracoContext();
        var files = provider.GetRequiredService<ISyncFileService>();
        foreach (var type in SchemaTypes)
        {
            var errors = await files.VerifyFolderAsync($"{SchemaFolder}/{type}s", "config");
            if (errors.Count > 0)
                throw new InvalidOperationException($"Invalid {type} schema: {string.Join("; ", errors)}");
        }

        var sync = provider.GetRequiredService<ISyncService>();
        var results = (await sync.StartupImportAsync([SchemaFolder], false,
            new SyncHandlerOptions(SchemaSet))).ToList();

        var missing = SchemaTypes.Where(type => !results.Any(item => item.HandlerAlias == $"{type}Handler")).ToList();
        if (missing.Count > 0)
            throw new InvalidOperationException($"No schema results for: {string.Join(", ", missing)}.");
        if (results.ContainsErrors())
            throw new InvalidOperationException($"Git schema import failed with {results.CountErrors()} errors.");
    }
}
