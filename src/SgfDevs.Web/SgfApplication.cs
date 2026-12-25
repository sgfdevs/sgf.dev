using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using SGFDevs.Controllers;
using SgfDevs.Configuration;
using SgfDevs.Dev;
using SgfDevs.Dev.EventSync;
using SgfDevs.Dev.EventSync.Meetup;
using SgfDevs.Dev.EventSync.Sessionize;
using SgfDevs.HealthChecks;
using SGFDevs.Dev;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Sync;
using Umbraco.Cms.Infrastructure.DependencyInjection;
using Umbraco.Extensions;

namespace SgfDevs;

public static class SgfApplication
{
    public static async Task<WebApplication> CreateAsync(WebApplicationBuilder builder)
    {
        var umbracoBuilder = builder.CreateUmbracoBuilder()
            .AddBackOffice()
            .AddWebsite()
            .AddDeliveryApi()
            .AddComposers();

        if (!string.IsNullOrEmpty(builder.Configuration["Umbraco:Storage:Cdn:Url"]))
        {
            umbracoBuilder.AddCdnMediaUrlProvider();
        }

        if (builder.Environment.IsProduction())
        {
            DeployedSchema.Register(umbracoBuilder);
        }

        var serverRoleName = builder.Configuration["SGFDevs:ServerRole"] ?? nameof(ServerRole.Single);
        if (!Enum.TryParse(serverRoleName, false, out ServerRole serverRole) ||
            serverRole is ServerRole.Unknown ||
            !Enum.IsDefined(serverRole))
        {
            throw new InvalidOperationException(
                $"Unsupported SGFDevs:ServerRole value '{serverRoleName}'. " +
                $"Expected {nameof(ServerRole.Single)}, {nameof(ServerRole.SchedulingPublisher)}, or {nameof(ServerRole.Subscriber)}.");
        }

        umbracoBuilder.ContentTypeFilters().Append<SingletonDocumentTypeFilter>();
        umbracoBuilder.SetServerRegistrar(new FixedServerRoleAccessor(serverRole));
        umbracoBuilder.Build();

        builder.Services.AddHealthChecks()
            .AddCheck<ReadinessHealthCheck>("ready", tags: ["ready"]);
        builder.Services.AddHttpClient();
        builder.Services.AddOptions<EventSyncOptions>()
            .BindConfiguration("SGFDevs")
            .Validate<EventSyncOptionsValidator>();
        builder.Services.Configure<SiteFeaturesOptions>(builder.Configuration.GetSection("SGFDevs:Site"));
        builder.Services.AddScoped<MemberConverter>();
        builder.Services.AddScoped<MemberTagDisplayService>();
        builder.Services.AddScoped<PresentationPresenterDisplayService>();
        builder.Services.AddScoped(_ => new EventDisplayService(EventSyncTimeZoneResolver.Resolve(builder.Configuration["SGFDevs:EventTimeZoneId"])));
        builder.Services.AddScoped<DirectoryHelper>();
        builder.Services.AddScoped<NewsletterHelper>();
        builder.Services.AddScoped<EventSyncImportFilter>();
        builder.Services.AddScoped<PresenterMemberMatcher>();
        builder.Services.AddScoped<SessionizeSyncPlanner>();
        builder.Services.AddScoped<MeetupEventMatcher>();
        builder.Services.AddScoped<ImportedPresenterBlockBuilder>();
        builder.Services.AddScoped<SessionizeApiClient>();
        builder.Services.AddScoped<MeetupApiClient>();
        builder.Services.AddScoped<SessionizeSpeakerMediaService>();
        builder.Services.AddScoped<SessionizeEventSyncService>();

        var app = builder.Build();

        await app.BootUmbracoAsync();

        if (app.Environment.IsProduction())
        {
            await DeployedSchema.ImportAsync(app.Services);
        }

        return app;
    }
}
