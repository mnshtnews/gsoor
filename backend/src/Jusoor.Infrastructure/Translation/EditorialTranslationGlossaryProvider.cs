using Jusoor.Application.Common.Interfaces;
using Jusoor.Domain.Entities;
using Jusoor.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Jusoor.Infrastructure.Translation;

public sealed class EditorialTranslationGlossaryProvider(IApplicationDbContext db) : IEditorialTranslationGlossaryProvider
{
    private const int MaxApprovedTermsToScan = 2_000;
    private const int MaxTermsPerPrompt = 40;

    public async Task<IReadOnlyList<EditorialTranslationGlossaryEntry>> FindRelevantAsync(
        string sourceText,
        string targetLocale,
        CancellationToken cancellationToken)
    {
        if (targetLocale is not ("en" or "fr"))
            throw new ArgumentException("Only English and French are supported.", nameof(targetLocale));
        if (string.IsNullOrWhiteSpace(sourceText)) return Array.Empty<EditorialTranslationGlossaryEntry>();

        var normalizedSource = EditorialTranslationGlossaryTerm.Normalize(sourceText);
        var approved = await db.EditorialTranslationGlossaryTerms.AsNoTracking()
            .Where(term => term.Status == EditorialTranslationTermStatus.Approved)
            .OrderByDescending(term => term.SourceTermNormalized.Length)
            .Take(MaxApprovedTermsToScan)
            .ToListAsync(cancellationToken);

        return approved
            .Where(term => normalizedSource.Contains(term.SourceTermNormalized, StringComparison.Ordinal))
            .Take(MaxTermsPerPrompt)
            .Select(term => new EditorialTranslationGlossaryEntry(
                term.SourceTermAr,
                targetLocale == "en" ? term.PreferredEnglish : term.PreferredFrench,
                term.ContextNoteAr,
                targetLocale == "en" ? term.EnglishAlternatives : term.FrenchAlternatives,
                targetLocale == "en" ? term.EnglishAvoid : term.FrenchAvoid,
                term.Domain))
            .ToArray();
    }
}
