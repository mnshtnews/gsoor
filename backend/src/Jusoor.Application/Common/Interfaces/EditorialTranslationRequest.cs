namespace Jusoor.Application.Common.Interfaces;

public enum EditorialTranslationContentType
{
    Headline,
    Summary,
    Body
}

/// <summary>Arabic-only context used to resolve ambiguity without becoming translatable output.</summary>
public sealed record EditorialTranslationSourceContext(string? HeadlineAr = null, string? SummaryAr = null);
