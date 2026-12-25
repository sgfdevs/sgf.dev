using System;
using System.Linq;
using System.Text.RegularExpressions;
using HtmlAgilityPack;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Strings;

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

    public static bool IsValidButton(Link link)
    {
        if (string.IsNullOrWhiteSpace(link.Name) || !IsValidLink(link))
            return false;

        return link.Type == LinkType.External || link.Url![0] is not ('#' or '?');
    }

    public static IHtmlEncodedString RemoveUnresolvedLinks(IHtmlEncodedString content)
    {
        var document = new HtmlDocument();
        document.LoadHtml(content.ToHtmlString());
        var unresolved = document.DocumentNode.SelectNodes("//a[@href and (normalize-space(@href)='' or normalize-space(@href)='#')]");
        if (unresolved is null)
            return content;

        foreach (var link in unresolved)
            link.ParentNode?.RemoveChild(link, keepGrandChildren: true);

        return new HtmlEncodedString(document.DocumentNode.InnerHtml);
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
