using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Runtime.CompilerServices;
using System.Threading;
using Microsoft.Extensions.DependencyInjection;
using Umbraco.Cms.Core.Security;

namespace SGFDevs.Models;

public class RegisterModel : IAsyncValidatableObject
{
    [Required]
    [Display(Name = "First Name")]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    [Display(Name = "Last Name")]
    public string LastName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^[a-zA-Z0-9]*$", ErrorMessage = "Only alpha numeric characters allowed.")]
    public string Username { get; set; } = string.Empty;

    [Required]
    [DataType(DataType.Password)]
    [RegularExpression(PasswordValidationRules.Pattern, ErrorMessage = PasswordValidationRules.ErrorMessage)]
    public string Password { get; set; } = string.Empty;

    [Required]
    [Display(Name = "Null Check")]
    [RegularExpression("SGF|sgf", ErrorMessage = "Better luck next time.")]
    public string ChallengeQuestion { get; set; } = string.Empty;

    // MVC runs this hook synchronously. The registration action awaits the member lookups after model binding.
    IEnumerable<ValidationResult> IValidatableObject.Validate(ValidationContext validationContext) => [];

    public async IAsyncEnumerable<ValidationResult> ValidateAsync(
        ValidationContext validationContext,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        var members = validationContext.GetRequiredService<IMemberManager>();
        cancellationToken.ThrowIfCancellationRequested();

        if (await members.FindByEmailAsync(Email) != null)
        {
            yield return new ValidationResult("A member with that email already exists.");
            yield break;
        }

        cancellationToken.ThrowIfCancellationRequested();
        if (await members.FindByNameAsync(Username) != null)
            yield return new ValidationResult("Ope. This username is already taken.");
    }
}
