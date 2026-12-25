using SgfDevs.Dev;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Strings;
using Xunit;

namespace SgfDevs.Tests;

public class SiteLayoutTests
{
    [Theory]
    [InlineData("{pageTitle} | {siteName}", "Groups | Springfield Devs")]
    [InlineData("{siteName}: {pageTitle}", "Springfield Devs: Groups")]
    [InlineData("{pageTitle}", "Groups")]
    public void FormatTitle_UsesTheEditorsTemplate(string template, string expected)
    {
        Assert.Equal(expected, SiteLayout.FormatTitle("Groups", null, template, "Springfield Devs"));
    }

    [Fact]
    public void FormatTitle_PreservesAnExplicitTitleTag()
    {
        Assert.Equal("Local chapters", SiteLayout.FormatTitle("Groups", "Local chapters",
            "{pageTitle} | {siteName}", "Springfield Devs"));
    }

    [Fact]
    public void FormatTitle_DoesNotExpandTokensInThePageName()
    {
        Assert.Equal("Using {siteName} | Springfield Devs", SiteLayout.FormatTitle("Using {siteName}",
            " ", "{pageTitle} | {siteName}", "Springfield Devs"));
    }

    [Fact]
    public void FormatTitle_UsesPageTitleWithoutPublishedSettings()
    {
        Assert.Equal("Groups", SiteLayout.FormatTitle("Groups", null, null, null));
    }

    [Theory]
    [InlineData(LinkType.Content, "#?topic=web", false)]
    [InlineData(LinkType.Media, "?download=1", false)]
    [InlineData(LinkType.Content, "/groups/#events", true)]
    [InlineData(LinkType.Media, "https://example.org/file.pdf", true)]
    [InlineData(LinkType.External, "#events", true)]
    public void IsValidButton_RequiresResolvedPickerLinks(LinkType type, string url, bool expected)
    {
        Assert.Equal(expected, SiteLayout.IsValidButton(new Link { Type = type, Url = url, Name = "Read" }));
    }

    [Fact]
    public void RemoveUnresolvedLinks_KeepsInlineTextAndWorkingLinks()
    {
        var content = new HtmlEncodedString("""
            <p><a href="#"><em>Chat</em></a> or <a href="">read</a> about <a href="#events">events</a>.</p>
            """);

        Assert.Equal("""
            <p><em>Chat</em> or read about <a href="#events">events</a>.</p>
            """, SiteLayout.RemoveUnresolvedLinks(content).ToHtmlString());
    }

    [Theory]
    [InlineData("/groups/?topic=web#events")]
    [InlineData("https://example.org/talks")]
    [InlineData("mailto:hello@example.org")]
    [InlineData("tel:+15555550100")]
    [InlineData("#events")]
    public void IsValidLink_AllowsNavigationDestinations(string url)
    {
        Assert.True(SiteLayout.IsValidLink(new Link { Url = url }));
    }

    [Theory]
    [InlineData(null)]
    [InlineData(" ")]
    [InlineData("#")]
    [InlineData("//example.org")]
    [InlineData("/\\example.org")]
    [InlineData("javascript:alert(1)")]
    [InlineData("data:text/html,test")]
    public void IsValidLink_SkipsMissingOrUnsafeDestinations(string? url)
    {
        Assert.False(SiteLayout.IsValidLink(new Link { Url = url }));
    }
}
