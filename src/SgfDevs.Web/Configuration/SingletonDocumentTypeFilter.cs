using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Services.Filters;
using Umbraco.Cms.Web.Common.PublishedModels;

namespace SgfDevs.Configuration;

internal sealed class SingletonDocumentTypeFilter(IContentService contentService) : IContentTypeFilter
{
    public Task<IEnumerable<TItem>> FilterAllowedAtRootAsync<TItem>(IEnumerable<TItem> contentTypes)
        where TItem : IContentTypeComposition
    {
        var existingSingletons = contentService.GetRootContent()
            .Select(item => item.ContentType.Alias)
            .Where(alias => alias is Home.ModelTypeAlias or Tags.ModelTypeAlias or SiteSettings.ModelTypeAlias)
            .ToHashSet();

        return Task.FromResult(contentTypes.Where(type => !existingSingletons.Contains(type.Alias)));
    }
}
