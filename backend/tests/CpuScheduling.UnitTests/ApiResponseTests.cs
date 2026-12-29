using CpuScheduling.Core.Common;

namespace CpuScheduling.UnitTests;

public class ApiResponseTests
{
    [Fact]
    public void Ok_ReturnsSuccessResponse()
    {
        var response = ApiResponse<string>.Ok("hello", "done");

        Assert.True(response.Success);
        Assert.Equal("done", response.Message);
        Assert.Equal("hello", response.Data);
        Assert.Null(response.Errors);
    }

    [Fact]
    public void Fail_ReturnsFailureResponse()
    {
        var response = ApiResponse<object>.Fail("failed", ["bad input"]);

        Assert.False(response.Success);
        Assert.Equal("failed", response.Message);
        Assert.Null(response.Data);
        Assert.NotNull(response.Errors);
        Assert.Single(response.Errors!);
    }
}
