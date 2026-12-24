using System;
using System.IO;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace SgfDevs.LocalDevelopment;

public static class LocalDevelopmentExtensions
{
    internal const string Fixtures = "../SgfDevs.LocalDevelopment";

    public static void AddLocalDevelopment(this WebApplicationBuilder builder)
    {
        var config = builder.Configuration;
        config.Sources.Clear();
        config.AddJsonFile(Path.GetFullPath($"{Fixtures}/settings.json"));
        if (Environment.GetEnvironmentVariable("AWS_ACCESS_KEY_ID") != "sgf-fixtures" ||
            Environment.GetEnvironmentVariable("AWS_SECRET_ACCESS_KEY") != "sgf-fixtures-local-only")
            throw new InvalidOperationException("Run with --launch-profile Local to use the isolated media service.");

        var url = $"http://127.0.0.1:{Port("SGF_SITE_PORT", 15084)}";
        builder.WebHost.UseUrls(url).UseStaticWebAssets();
        config["Umbraco:CMS:WebRouting:UmbracoApplicationUrl"] = url;
        config["Umbraco:CMS:Imaging:HMACSecretKey"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        config["Umbraco:CMS:Global:Smtp:Port"] = Port("SGF_SMTP_PORT", 11025).ToString();
        config["AWS:ServiceURL"] = $"http://127.0.0.1:{Port("SGF_MEDIA_PORT", 18333)}";
        if (Environment.GetEnvironmentVariable("CI") == "true")
        {
            config["uSync:Settings:ExportOnSave"] = "None";
        }
        else
        {
            var secrets = new ConfigurationBuilder().AddUserSecrets("sgf-fixtures").Build();
            if (secrets["AdminPassword"] is string admin)
                config["Umbraco:CMS:Unattended:UnattendedUserPassword"] = admin;
            if (secrets["MemberPassword"] is string member)
                config["MemberPassword"] = member;
        }

        if (!File.Exists("umbraco/Data/Umbraco.sqlite.db"))
            builder.Services.AddHostedService<LocalSeeder>();
    }

    private static int Port(string name, int fallback) =>
        Environment.GetEnvironmentVariable(name) is string value ? int.Parse(value) : fallback;
}
