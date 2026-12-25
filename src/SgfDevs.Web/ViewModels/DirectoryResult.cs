using System.Collections.Generic;

namespace SGFDevs.ViewModels;

public class DirectoryResult
{
    public required string Name { get; init; }
    public required string Location { get; init; }
    public required string Image { get; init; }
    public required string Url { get; init; }
    public required IEnumerable<string> Tags { get; init; }
}
