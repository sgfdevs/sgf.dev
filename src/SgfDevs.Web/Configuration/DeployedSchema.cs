using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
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
        builder.Services.ConfigureHandlerSet(SchemaSet,
            builder.Config.GetRequiredSection($"uSync:Sets:{SchemaSet}"));
    }

    public static async Task ImportAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var provider = scope.ServiceProvider;
        using var context = provider.GetRequiredService<IUmbracoContextFactory>().EnsureUmbracoContext();

        var schema = provider.GetRequiredService<ISyncConfigService>().GetSetSettings(SchemaSet);
        if (schema.HandlerDefaults.Enabled || schema.Handlers.Count == 0)
            throw new InvalidOperationException("GitSchema must explicitly enable its handlers.");

        var options = new SyncHandlerOptions(SchemaSet, HandlerActions.Import);
        var files = provider.GetRequiredService<ISyncFileService>();
        var handlers = provider.GetRequiredService<ISyncHandlerFactory>();
        foreach (var alias in schema.Handlers.Keys)
        {
            var handler = handlers.GetValidHandler(alias, options)?.Handler
                ?? throw new InvalidOperationException($"Unavailable schema handler: {alias}.");
            var errors = await files.VerifyFolderAsync($"{SchemaFolder}/{handler.DefaultFolder}", "config");
            if (errors.Count > 0)
                throw new InvalidOperationException($"Invalid {alias} schema: {string.Join("; ", errors)}");
        }

        var sync = provider.GetRequiredService<ISyncService>();
        var results = (await sync.StartupImportAsync([SchemaFolder], false, options)).ToList();

        var missing = schema.Handlers.Keys.Except(results.Select(item => item.HandlerAlias)).ToList();
        if (missing.Count > 0)
            throw new InvalidOperationException($"No schema results for: {string.Join(", ", missing)}.");
        if (results.ContainsErrors())
            throw new InvalidOperationException($"Git schema import failed with {results.CountErrors()} errors.");
    }
}
