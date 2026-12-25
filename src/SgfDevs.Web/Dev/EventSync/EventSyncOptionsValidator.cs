#nullable enable
using System;
using Microsoft.Extensions.Options;

namespace SgfDevs.Dev.EventSync;

internal sealed class EventSyncOptionsValidator : IValidateOptions<EventSyncOptions>
{
    public ValidateOptionsResult Validate(string? name, EventSyncOptions options)
    {
        if (!options.EventSyncEnabled)
            return ValidateOptionsResult.Success;

        if (!IsHttpUrl(options.Sessionize.BaseUrl))
            return ValidateOptionsResult.Fail("SGFDevs:Sessionize:BaseUrl must be an absolute HTTP or HTTPS URL when event sync is enabled.");

        if (options.MeetupApi.IsConfigured && !IsHttpUrl(options.MeetupApi.BaseUrl))
            return ValidateOptionsResult.Fail("SGFDevs:MeetupApi:BaseUrl must be an absolute HTTP or HTTPS URL.");

        try
        {
            EventSyncTimeZoneResolver.Resolve(options.EventTimeZoneId);
        }
        catch (Exception exception) when (exception is TimeZoneNotFoundException or InvalidTimeZoneException)
        {
            return ValidateOptionsResult.Fail("SGFDevs:EventTimeZoneId must identify a valid time zone.");
        }

        return ValidateOptionsResult.Success;
    }

    private static bool IsHttpUrl(string value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https";
}
