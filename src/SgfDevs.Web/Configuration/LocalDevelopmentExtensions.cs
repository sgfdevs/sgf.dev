using System;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace SgfDevs.Configuration;

public static class LocalDevelopmentExtensions
{
    public static void AddLocalDevelopment(this WebApplicationBuilder builder)
    {
        var config = builder.Configuration;
        config.Sources.Clear();
        config.AddJsonFile("appsettings.Local.json");
        Environment.SetEnvironmentVariable("AWS_ACCESS_KEY_ID", config["AWS:AccessKeyId"]);
        Environment.SetEnvironmentVariable("AWS_SECRET_ACCESS_KEY", config["AWS:SecretAccessKey"]);
        Environment.SetEnvironmentVariable("AWS_SESSION_TOKEN", null);
        Environment.SetEnvironmentVariable("AWS_EC2_METADATA_DISABLED", "true");

        var url = $"http://127.0.0.1:{Port("SGF_SITE_PORT", 15084)}";
        builder.WebHost.UseUrls(url).UseStaticWebAssets();
        config["Umbraco:CMS:WebRouting:UmbracoApplicationUrl"] = url;
        config["Umbraco:CMS:Imaging:HMACSecretKey"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        config["Umbraco:CMS:Global:Smtp:Port"] = Port("SGF_SMTP_PORT", 11025).ToString();
        config["AWS:ServiceURL"] = $"http://127.0.0.1:{Port("SGF_MEDIA_PORT", 18333)}";

        var secrets = new ConfigurationBuilder().AddUserSecrets("sgf-fixtures").Build();
        if (secrets["AdminPassword"] is string admin)
            config["Umbraco:CMS:Unattended:UnattendedUserPassword"] = admin;
    }

    private static int Port(string name, int fallback) =>
        Environment.GetEnvironmentVariable(name) is string value ? int.Parse(value) : fallback;
}
