namespace Jusoor.Application.Common.Interfaces;

public interface IEditorialTextTranslator
{
    bool IsConfigured { get; }
    string ProviderName => "unknown";
    Task<string> TranslateAsync(string text, string targetLocale, CancellationToken cancellationToken);

    Task<string> TranslateAsync(
        string text,
        string targetLocale,
        EditorialTranslationContentType contentType,
        EditorialTranslationSourceContext? context,
        CancellationToken cancellationToken)
        => TranslateAsync(text, targetLocale, cancellationToken);
}
