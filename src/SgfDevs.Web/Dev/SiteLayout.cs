using System;
using System.Linq;
using System.Text.RegularExpressions;
using Umbraco.Cms.Core.Models;

namespace SgfDevs.Dev;

internal static class SiteLayout
{
    public static string FormatTitle(string pageTitle, string? titleTag, string? template, string? siteName)
    {
        if (!string.IsNullOrWhiteSpace(titleTag))
            return titleTag;

        if (string.IsNullOrWhiteSpace(template) || string.IsNullOrWhiteSpace(siteName))
            return pageTitle;

        return Regex.Replace(template, @"\{pageTitle\}|\{siteName\}",
            token => token.Value == "{pageTitle}" ? pageTitle : siteName);
    }

    public static bool IsValidLink(Link link)
    {
        var url = link.Url;
        if (string.IsNullOrWhiteSpace(url) || url.Any(char.IsControl) || url.Contains('\\'))
            return false;

        if (url.StartsWith('/') || url.StartsWith('#') || url.StartsWith('?'))
            return !url.StartsWith("//", StringComparison.Ordinal) && url != "#";

        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
            && uri.Scheme is "http" or "https" or "mailto" or "tel";
    }
}
