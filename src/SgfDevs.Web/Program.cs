using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using SgfDevs;
using SgfDevs.Configuration;
using SgfDevs.Dev;
using Umbraco.Extensions;

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsEnvironment("Local"))
{
    builder.AddLocalDevelopment();
}
else
{
    builder.WebHost.UseSentry();
}

var app = await SgfApplication.CreateAsync(builder);

if (app.Environment.IsEnvironment("Local"))
{
    app.Use((context, next) =>
    {
        // The S3 provider routes resize queries to ImageSharp, which cannot process SVGs.
        var path = context.Request.Path;
        if (path.StartsWithSegments("/media") && path.Value?.EndsWith(".svg", StringComparison.OrdinalIgnoreCase) == true)
            context.Request.QueryString = QueryString.Empty;

        return next(context);
    });
}

if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
}

var healthCheckOptions = new HealthCheckOptions
{
    ResponseWriter = static (_, _) => Task.CompletedTask
};
app.MapHealthChecks("/health/live", new HealthCheckOptions
{
    Predicate = static _ => false,
    ResponseWriter = healthCheckOptions.ResponseWriter
}).AllowAnonymous();
app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = static check => check.Tags.Contains("ready"),
    ResponseWriter = healthCheckOptions.ResponseWriter
}).AllowAnonymous();
app.MapGet("/robots.txt", (IOptions<SiteFeaturesOptions> siteFeatures) =>
    Results.Text(
        siteFeatures.Value.SearchIndexingEnabled
            ? "User-agent: *\nAllow: /\n"
            : "User-agent: *\nDisallow: /\n",
        "text/plain"
    )
).AllowAnonymous();

app.UseUmbraco()
    .WithMiddleware(u =>
    {
        u.UseBackOffice();
        u.UseWebsite();
    })
    .WithEndpoints(u =>
    {
        u.EndpointRouteBuilder.MapControllerRoute(
            "ProfileCustomRoute",
            "member/{username:regex(^[a-zA-Z0-9]+$)}",
            new { Controller = "Member", Action = "MemberProfile" });
        u.UseBackOfficeEndpoints();
        u.UseWebsiteEndpoints();
    });

await app.RunAsync();
