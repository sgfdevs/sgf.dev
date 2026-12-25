using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Web.Common.PublishedModels;
using Umbraco.Extensions;

namespace SgfDevs.Extensions;

public static class MediaExtensions
{
    public static string? GetImageUrl(this MediaWithCrops media, int width, int? height = null)
    {
        return media.Content is UmbracoMediaVectorGraphics
            ? media.Url()
            : media.GetCropUrl(width: width, height: height);
    }
}
