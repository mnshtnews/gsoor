using Jusoor.Application.Common.Interfaces;

namespace Jusoor.Infrastructure.Translation;

/// <summary>Deterministic placeholder for local integration work; never suitable for publishing.</summary>
public sealed class DevelopmentMockEditorialTextTranslator : IEditorialTextTranslator
{
    public bool IsConfigured => true;
    public string ProviderName => "development-mock";

    public Task<string> TranslateAsync(string text, string targetLocale, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (targetLocale is not ("en" or "fr"))
            throw new ArgumentException("Only English and French are supported.", nameof(targetLocale));
        return Task.FromResult($"[MOCK {targetLocale.ToUpperInvariant()}] {text}");
    }
}
