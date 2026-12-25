using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Umbraco.Cms.Core.IO;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Security;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Web;
using Umbraco.Extensions;
using uSync.BackOffice;
using uSync.BackOffice.SyncHandlers.Models;
using File = System.IO.File;
using SiteSettings = Umbraco.Cms.Web.Common.PublishedModels.SiteSettings;

namespace SgfDevs.LocalSeeder;

internal static class LocalSeeder
{
    public static async Task SeedAsync(IServiceProvider provider)
    {
        using var context = provider.GetRequiredService<IUmbracoContextFactory>().EnsureUmbracoContext();
        var content = provider.GetRequiredService<IContentService>();
        if (content.GetRootContent().Any())
        {
            Console.WriteLine("The site already contains content. Nothing was seeded.");
            return;
        }

        UploadMedia(provider.GetRequiredService<MediaFileManager>());
        await ImportContentAsync(provider.GetRequiredService<ISyncService>());
        if (!content.GetRootContent().Any(item => item.ContentType.Alias == SiteSettings.ModelTypeAlias && item.Published))
            throw new InvalidOperationException("uSync did not publish Site Settings. Check the import log.");

        await CreateMembersAsync(provider);
        ScheduleDevNight(content);

        Console.WriteLine("Sample site created. Start the website with: dotnet run --project src/SgfDevs.Web");
    }

    private static async Task ImportContentAsync(ISyncService sync)
    {
        var results = await sync.StartupImportAsync([Path.GetFullPath("uSync")], false,
            new SyncHandlerOptions { Group = "Content" });
        if (results.ContainsErrors())
            throw new InvalidOperationException($"Sample import failed with {results.CountErrors()} errors.");
    }

    private static void UploadMedia(MediaFileManager mediaFiles)
    {
        var storage = mediaFiles.FileSystem;
        using var socialImage = File.OpenRead("../SgfDevs.Web/wwwroot/images/og.jpg");
        storage.AddFile("sgfdevs/og.jpg", socialImage, false);

        const string media = "MediaFiles";
        foreach (var path in Directory.EnumerateFiles(media, "*.svg", SearchOption.AllDirectories))
        {
            using var stream = File.OpenRead(path);
            storage.AddFile(Path.GetRelativePath(media, path).Replace('\\', '/'), stream, false);
        }
    }

    private static async Task CreateMembersAsync(IServiceProvider provider)
    {
        var roles = provider.GetRequiredService<IMemberGroupService>();
        var group = await roles.CreateAsync(new MemberGroup { Name = "SGF Devs" });
        if (!group.Success)
            throw new InvalidOperationException("Could not create the local SGF Devs member group.");

        var members = provider.GetRequiredService<IMemberService>();
        var manager = provider.GetRequiredService<IMemberManager>();
        var secrets = new ConfigurationBuilder().AddUserSecrets("sgf-fixtures").Build();
        var password = secrets["MemberPassword"] ?? "LocalMember!123";
        var profiles = JsonSerializer.Deserialize<Profile[]>(await File.ReadAllTextAsync("members.json"))
            ?? throw new InvalidDataException("Expected an array of profiles in members.json.");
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
            member.SetValue("officerTitle", profile.OfficerTitle);
            member.SetValue("officerBio", profile.OfficerBio);
            member.SetValue("groups", $"umb://document/{profile.Group:N}");
            member.SetValue("skillsTags", $"umb://document/{profile.Skill:N}");
            member.SetValue("memberTags", $"umb://document/{profile.Tag:N}");
            member.SetValue("profileImage", JsonSerializer.Serialize(new[]
            {
                new { key = Guid.NewGuid(), mediaKey = profile.Image, crops = Array.Empty<object>() }
            }));
            members.Save(member);

            var identity = await manager.FindByNameAsync(profile.Username)
                ?? throw new InvalidOperationException($"Could not find the newly created member {profile.Username}.");
            if (!(await manager.AddPasswordAsync(identity, password)).Succeeded ||
                !(await manager.AddToRolesAsync(identity, ["SGF Devs"])).Succeeded)
                throw new InvalidOperationException($"Could not provision local member {profile.Username}. Check the password policy.");
        }
    }

    private static void ScheduleDevNight(IContentService content)
    {
        var night = content.GetById(Guid.Parse("a53df819-a5b6-45d7-bde1-df67c760a258"));
        if (night?.Published != true)
            throw new InvalidOperationException("uSync did not publish the local Dev Night. Check the import log.");

        night.SetValue("date", DateTime.Today.AddDays(14).AddHours(18).AddMinutes(30));
        content.Save(night);
        if (!content.Publish(night, ["*"]).Success)
            throw new InvalidOperationException("Could not publish the upcoming Dev Night.");
    }

    private sealed record Profile(Guid Key, string Username, string FirstName, string LastName,
        string JobTitle, string About, Guid Image, Guid Group, Guid Tag, Guid Skill,
        string? OfficerTitle = null, string? OfficerBio = null);
}
