using SgfDevs.Dev.EventSync;
using Xunit;

namespace SgfDevs.Tests;

public class EventSyncOptionsValidatorTests
{
    private readonly EventSyncOptionsValidator _validator = new();

    [Fact]
    public void DisabledSyncNeedsNoConfiguration()
    {
        Assert.True(_validator.Validate(null, new EventSyncOptions()).Succeeded);
    }

    [Theory]
    [InlineData("")]
    [InlineData("Sessions")]
    [InlineData("file:///tmp/sessionize")]
    public void EnabledSyncRequiresAnHttpEndpoint(string baseUrl)
    {
        var options = new EventSyncOptions { EventSyncEnabled = true, Sessionize = { BaseUrl = baseUrl } };

        Assert.True(_validator.Validate(null, options).Failed);
    }

    [Fact]
    public void IncompleteMeetupCredentialsLeaveSessionizeEnabled()
    {
        var options = EnabledOptions();
        options.MeetupApi.GroupId = "sgfdevs";

        Assert.False(options.MeetupApi.IsConfigured);
        Assert.True(_validator.Validate(null, options).Succeeded);
    }

    [Fact]
    public void InvalidMeetupEndpointDoesNotExposeCredentials()
    {
        var options = EnabledOptions();
        options.MeetupApi = new MeetupApiOptions
        {
            ClientId = "client", ClientSecret = "test-secret", GroupId = "sgfdevs", BaseUrl = "invalid"
        };

        var result = _validator.Validate(null, options);

        Assert.True(result.Failed);
        Assert.DoesNotContain(options.MeetupApi.ClientSecret, result.FailureMessage);
    }

    [Fact]
    public void UnknownTimeZoneFailsValidation()
    {
        var options = EnabledOptions();
        options.EventTimeZoneId = "Unknown/TimeZone";

        Assert.True(_validator.Validate(null, options).Failed);
    }

    private static EventSyncOptions EnabledOptions() => new()
    {
        EventSyncEnabled = true,
        Sessionize = { BaseUrl = "https://sessionize.example/api" }
    };
}
