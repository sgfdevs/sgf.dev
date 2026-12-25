using Umbraco.Cms.Core.Composing;
using Examine;
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Umbraco.Cms.Core.Web;
using Microsoft.Extensions.Logging;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Web.Common.PublishedModels;

namespace SGFDevs.Dev;

public class SGFMemberIndexComponent : IAsyncComponent
{
    private readonly IUmbracoContextFactory _umbracoContextFactory;
    private readonly IExamineManager _examineManager;
    private readonly IMemberService _memberService;
    private readonly ILogger<SGFMemberIndexComponent> _logger;

    public SGFMemberIndexComponent(IUmbracoContextFactory umbracoContextFactory, IExamineManager examineManager, ILogger<SGFMemberIndexComponent> logger, IMemberService memberService)
    {
        _umbracoContextFactory = umbracoContextFactory;
        _examineManager = examineManager;
        _logger = logger;
        _memberService = memberService;
    }

    public Task InitializeAsync(bool isRestarting, CancellationToken cancellationToken)
    {
        // Get the member index
        if (!_examineManager.TryGetIndex(Constants.UmbracoIndexes.MembersIndexName, out IIndex index))
            return Task.CompletedTask;

        ((BaseIndexProvider)index).TransformingIndexValues += IndexProviderTransformingIndexValues;
        return Task.CompletedTask;
    }

    private void IndexProviderTransformingIndexValues(object? sender, IndexingItemEventArgs e)
    {
        if (!int.TryParse(e.ValueSet.Id, out var nodeId))
            return;

        using var context = _umbracoContextFactory.EnsureUmbracoContext();
        var skills = _memberService.GetById(nodeId)?.GetValue<string>("skillsTags");
        if (skills == null)
            return;

        var names = new List<string>();
        var keys = new List<string>();
        var ids = new List<string>();
        foreach (var value in skills.Split(',', StringSplitOptions.RemoveEmptyEntries))
        {
            if (!UdiParser.TryParse(value, out var udi) || udi is not GuidUdi skillUdi ||
                context.UmbracoContext.Content.GetById(skillUdi.Guid) is not Tag skill)
                continue;

            names.Add(string.IsNullOrEmpty(skill.DisplayName) ? skill.Name : skill.DisplayName);
            keys.Add(skill.Key.ToString());
            ids.Add(skill.Id.ToString());
        }

        var updatedValues = new Dictionary<string, IEnumerable<object>>();
        foreach (var (key, values) in e.ValueSet.Values)
            updatedValues[key] = values;

        updatedValues["skills"] = names;
        updatedValues["skillKeys"] = keys;
        updatedValues["skillIds"] = ids;
        e.SetValues(updatedValues);
    }

    public Task TerminateAsync(bool isRestarting, CancellationToken cancellationToken)
    {
        if (_examineManager.TryGetIndex(Constants.UmbracoIndexes.MembersIndexName, out IIndex index))
        {
            ((BaseIndexProvider)index).TransformingIndexValues -= IndexProviderTransformingIndexValues;
        }

        return Task.CompletedTask;
    }
}

public class ConfigureIndexComposer : IComposer
{
    public void Compose(IUmbracoBuilder builder)
    {
        builder.Components().Append<SGFMemberIndexComponent>();
    }
}
