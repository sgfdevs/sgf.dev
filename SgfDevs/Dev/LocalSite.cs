using System;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Umbraco.Cms.Core.IO;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Security;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Web;
using Umbraco.Extensions;
using File = System.IO.File;

namespace SgfDevs.Dev;

internal static class LocalSite
{
    private const string Fixtures = "../LocalDevelopment";
    private const string Data = "umbraco/Data";
    private const string Installing = Data + "/sgf-local.installing";

    public static bool Configure(WebApplicationBuilder builder)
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

        Directory.CreateDirectory(Data);
        if (File.Exists(Installing))
            throw new InvalidOperationException("Local installation did not finish. See the local reset steps in README.md.");
        if (Directory.EnumerateFiles(Data, "*.db").Any(path => Path.GetFileName(path) != "sgf-local.db"))
            throw new InvalidOperationException("Use a clean checkout. This checkout already has another Umbraco database.");
        if (File.Exists($"{Data}/sgf-local.db"))
        {
            config["uSync:Settings:ImportOnFirstBoot"] = "false";
            config["Umbraco:CMS:Unattended:InstallUnattended"] = "false";
            return false;
        }

        File.Open(Installing, FileMode.CreateNew).Dispose();
        return true;
    }

    private static int Port(string name, int fallback) =>
        Environment.GetEnvironmentVariable(name) is string value ? int.Parse(value) : fallback;

    public static async Task FinishInstallationAsync(IServiceProvider services, string password)
    {
        using var scope = services.CreateScope();
        var provider = scope.ServiceProvider;
        using var context = provider.GetRequiredService<IUmbracoContextFactory>().EnsureUmbracoContext();
        var content = provider.GetRequiredService<IContentService>();
        var night = content.GetById(Guid.Parse("a53df819-a5b6-45d7-bde1-df67c760a258"));
        if (night?.Published != true)
            throw new InvalidOperationException("uSync did not publish the local Dev Night. Check the first boot import log.");

        var storage = provider.GetRequiredService<MediaFileManager>().FileSystem;
        var media = $"{Fixtures}/MediaFiles";
        foreach (var path in Directory.EnumerateFiles(media, "*.png", SearchOption.AllDirectories))
        {
            using var stream = File.OpenRead(path);
            storage.AddFile(Path.GetRelativePath(media, path).Replace('\\', '/'), stream, false);
        }

        var roles = provider.GetRequiredService<IMemberGroupService>();
        var group = await roles.CreateAsync(new MemberGroup { Name = "SGF Devs" });
        if (!group.Success)
            throw new InvalidOperationException("Could not create the local SGF Devs member group.");

        var members = provider.GetRequiredService<IMemberService>();
        var manager = provider.GetRequiredService<IMemberManager>();
        var profiles = JsonSerializer.Deserialize<Profile[]>(await File.ReadAllTextAsync($"{Fixtures}/members.json"));
        foreach (var profile in profiles)
        {
            var member = members.CreateMember(profile.Username, $"{profile.Username}@example.test",
                $"{profile.FirstName} {profile.LastName}", "Member");
            member.Key = profile.Key;
            member.IsApproved = true;
            member.SetValue("username", profile.Username);
            member.SetValue("firstName", profile.FirstName);
            member.SetValue("lastName", profile.LastName);
            member.SetValue("city", "Springfield");
            member.SetValue("state", "MO");
            member.SetValue("jobTitle", profile.JobTitle);
            member.SetValue("aboutText", profile.About);
            member.SetValue("groups", $"umb://document/{profile.Group:N}");
            member.SetValue("skillsTags", $"umb://document/{profile.Skill:N}");
            member.SetValue("memberTags", $"umb://document/{profile.Tag:N}");
            member.SetValue("profileImage", JsonSerializer.Serialize(new[]
            {
                new { key = Guid.NewGuid(), mediaKey = profile.Image, crops = Array.Empty<object>() }
            }));
            members.Save(member);

            var identity = await manager.FindByNameAsync(profile.Username);
            if (!(await manager.AddPasswordAsync(identity, password)).Succeeded ||
                !(await manager.AddToRolesAsync(identity, ["SGF Devs"])).Succeeded)
                throw new InvalidOperationException($"Could not provision local member {profile.Username}. Check the password policy.");
        }

        night.SetValue("date", DateTime.Today.AddDays(14).AddHours(18).AddMinutes(30));
        content.Save(night);
        if (!content.Publish(night, ["*"]).Success)
            throw new InvalidOperationException("Could not publish the upcoming Dev Night.");
        File.Delete(Installing);
    }

    private sealed record Profile(Guid Key, string Username, string FirstName, string LastName,
        string JobTitle, string About, Guid Image, Guid Group, Guid Tag, Guid Skill);
}
