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
        builder.WebHost.UseStaticWebAssets();

        if (config.GetValue<int?>("SGF_SITE_PORT") is int sitePort)
            config["Urls"] = $"http://127.0.0.1:{sitePort}";
        if (config.GetValue<int?>("SGF_SMTP_PORT") is int smtpPort)
            config["Umbraco:CMS:Global:Smtp:Port"] = smtpPort.ToString();
        if (config.GetValue<int?>("SGF_MEDIA_PORT") is int mediaPort)
            config["AWS:ServiceURL"] = $"http://127.0.0.1:{mediaPort}";

        config["Umbraco:CMS:WebRouting:UmbracoApplicationUrl"] ??= config["Urls"];
        config["Umbraco:CMS:Imaging:HMACSecretKey"] ??= Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));

        Environment.SetEnvironmentVariable("AWS_ACCESS_KEY_ID", config["AWS:AccessKeyId"]);
        Environment.SetEnvironmentVariable("AWS_SECRET_ACCESS_KEY", config["AWS:SecretAccessKey"]);
        Environment.SetEnvironmentVariable("AWS_SESSION_TOKEN", null);
        Environment.SetEnvironmentVariable("AWS_EC2_METADATA_DISABLED", "true");

        var secrets = new ConfigurationBuilder().AddUserSecrets("sgf-fixtures").Build();
        if (secrets["AdminPassword"] is string admin)
            config["Umbraco:CMS:Unattended:UnattendedUserPassword"] = admin;
    }
}
