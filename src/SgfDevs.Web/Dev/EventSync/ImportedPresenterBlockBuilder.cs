#nullable enable
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using SgfDevs.Dev.EventSync.Sessionize;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Services;

namespace SgfDevs.Dev.EventSync;

public class ImportedPresenterBlockBuilder
{
    private const string PresenterPickerAlias = "presenterPicker";
    private const string NonMemberPresenterAlias = "nonMemberPresenter";

    private readonly IContentTypeService? _contentTypeService;
    private readonly Guid? _presenterPickerTypeKey;
    private readonly Guid? _nonMemberPresenterTypeKey;

    public ImportedPresenterBlockBuilder(IContentTypeService contentTypeService)
    {
        _contentTypeService = contentTypeService;
    }

    internal ImportedPresenterBlockBuilder(Guid presenterPickerTypeKey, Guid nonMemberPresenterTypeKey)
    {
        _presenterPickerTypeKey = presenterPickerTypeKey;
        _nonMemberPresenterTypeKey = nonMemberPresenterTypeKey;
    }

    public string Build(Guid presentationKey, IReadOnlyList<ImportedPresenter> presenters)
    {
        if (presenters.Count == 0)
        {
            return string.Empty;
        }

        var presenterPickerTypeKey = _presenterPickerTypeKey
            ?? _contentTypeService?.Get(PresenterPickerAlias)?.Key
            ?? throw new InvalidOperationException($"Could not find content type '{PresenterPickerAlias}'.");
        var nonMemberPresenterTypeKey = _nonMemberPresenterTypeKey
            ?? _contentTypeService?.Get(NonMemberPresenterAlias)?.Key
            ?? throw new InvalidOperationException($"Could not find content type '{NonMemberPresenterAlias}'.");

        var blocks = presenters.Select(presenter =>
        {
            var (contentTypeKey, identity, values) = presenter switch
            {
                MemberPresenter member => (
                    presenterPickerTypeKey,
                    member.MemberKey.ToString("N"),
                    new[] { Value("member", new GuidUdi(Constants.UdiEntityType.Member, member.MemberKey).ToString()) }),
                ExternalPresenter speaker => (
                    nonMemberPresenterTypeKey,
                    string.IsNullOrWhiteSpace(speaker.SessionizeSpeakerId) ? speaker.Name : speaker.SessionizeSpeakerId,
                    new[] { Value("presenterName", speaker.Name), Value("profileImage", speaker.ProfileImageUdi ?? string.Empty) })
            };

            var key = BuildBlockKey(presentationKey, identity);
            return new { key, contentData = new { contentTypeKey, key, values } };
        }).ToList();

        var payload = new
        {
            contentData = blocks.Select(block => block.contentData).ToList(),
            settingsData = Array.Empty<object>(),
            expose = blocks.Select(block => new
            {
                contentKey = block.key,
                culture = (string?)null,
                segment = (string?)null
            }).ToList(),
            Layout = new Dictionary<string, object>
            {
                ["Umbraco.BlockList"] = blocks.Select(block => new
                {
                    contentKey = block.key,
                    contentUdi = (string?)null,
                    settingsKey = (Guid?)null,
                    settingsUdi = (string?)null
                }).ToList()
            }
        };

        return JsonSerializer.Serialize(payload);
    }

    private static object Value(string alias, string value) => new
    {
        alias,
        culture = (string?)null,
        editorAlias = (string?)null,
        segment = (string?)null,
        value
    };

    private static Guid BuildBlockKey(Guid presentationKey, string presenterIdentity)
    {
        var identity = $"{presentationKey:N}\n{presenterIdentity}";
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(identity));
        return new Guid(hash.AsSpan(0, 16));
    }
}
