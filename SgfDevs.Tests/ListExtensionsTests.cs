using SgfDevs.Extensions;
using Xunit;

namespace SgfDevs.Tests;

public class ListExtensionsTests
{
    [Theory]
    [InlineData(0)]
    [InlineData(2)]
    [InlineData(15)]
    [InlineData(40)]
    public void DailySampleIsStableAndDoesNotRemoveMembers(int count)
    {
        var members = Enumerable.Range(0, count).ToList();

        var sample = members.GetDailyRandomItems(15);

        Assert.Equal(Math.Min(15, count), sample.Count);
        Assert.Distinct(sample);
        Assert.All(sample, member => Assert.Contains(member, members));
        Assert.Equal(sample, members.GetDailyRandomItems(15));
        Assert.Equal(Enumerable.Range(0, count), members);
    }
}
