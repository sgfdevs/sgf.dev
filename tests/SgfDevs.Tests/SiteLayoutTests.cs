using SgfDevs.Dev;
using Umbraco.Cms.Core.Models;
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
