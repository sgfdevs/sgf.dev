using System;
using System.IO;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Umbraco.Cms.Core.IO;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Security;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Web;
using Umbraco.Extensions;
using File = System.IO.File;

namespace SgfDevs.LocalDevelopment;

internal sealed class LocalSeeder(IServiceProvider services, IConfiguration configuration) : IHostedService
{
    public async Task StartAsync(CancellationToken cancellationToken)
    {
        using var scope = services.CreateScope();
        var provider = scope.ServiceProvider;
        using var context = provider.GetRequiredService<IUmbracoContextFactory>().EnsureUmbracoContext();
        var content = provider.GetRequiredService<IContentService>();
        var night = content.GetById(Guid.Parse("a53df819-a5b6-45d7-bde1-df67c760a258"));
        if (night?.Published != true)
            throw new InvalidOperationException("uSync did not publish the local Dev Night. Check the first boot import log.");

        var storage = provider.GetRequiredService<MediaFileManager>().FileSystem;
        var media = $"{LocalDevelopmentExtensions.Fixtures}/MediaFiles";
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
        var password = configuration["MemberPassword"];
        var profiles = JsonSerializer.Deserialize<Profile[]>(
            await File.ReadAllTextAsync($"{LocalDevelopmentExtensions.Fixtures}/members.json", cancellationToken));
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
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    private sealed record Profile(Guid Key, string Username, string FirstName, string LastName,
        string JobTitle, string About, Guid Image, Guid Group, Guid Tag, Guid Skill);
}
