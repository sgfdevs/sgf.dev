using System;
using System.IO;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Web.Common.PublishedModels;
using Umbraco.Extensions;

namespace SgfDevs.Extensions;

public static class MediaExtensions
{
    public static string? GetImageUrl(this MediaWithCrops media, int width, int? height = null)
    {
        if (media.Content is UmbracoMediaVectorGraphics)
            return media.Url();

        if (media.Content is Image image &&
            string.Equals(Path.GetExtension(image.UmbracoFile?.Src), ".svg", StringComparison.OrdinalIgnoreCase))
            return media.Url();

        return media.GetCropUrl(width: width, height: height);
    }
}
