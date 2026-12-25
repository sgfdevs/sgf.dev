using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Services.Filters;
using Umbraco.Cms.Web.Common.PublishedModels;

namespace SgfDevs.Configuration;

internal sealed class SiteSettingsFilter(IContentService contentService) : IContentTypeFilter
{
    public Task<IEnumerable<TItem>> FilterAllowedAtRootAsync<TItem>(IEnumerable<TItem> contentTypes)
        where TItem : IContentTypeComposition
    {
        if (contentService.GetRootContent().Any(item => item.ContentType.Alias == SiteSettings.ModelTypeAlias))
        {
            contentTypes = contentTypes.Where(type => type.Alias != SiteSettings.ModelTypeAlias);
        }

        return Task.FromResult(contentTypes);
    }
}
