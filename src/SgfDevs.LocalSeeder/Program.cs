using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using SgfDevs;
using SgfDevs.Configuration;
using SgfDevs.LocalSeeder;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    ApplicationName = typeof(SgfApplication).Assembly.GetName().Name,
    ContentRootPath = Path.GetFullPath("../SgfDevs.Web"),
    EnvironmentName = "Local"
});

builder.AddLocalDevelopment();
builder.Configuration["uSync:Settings:ExportOnSave"] = "None";

await using var app = await SgfApplication.CreateAsync(builder);
try
{
    using var scope = app.Services.CreateScope();
    await LocalSeeder.SeedAsync(scope.ServiceProvider);
}
finally
{
    await app.StopAsync();
}
