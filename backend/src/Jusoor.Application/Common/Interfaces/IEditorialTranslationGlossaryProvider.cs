namespace Jusoor.Application.Common.Interfaces;

public sealed record EditorialTranslationGlossaryEntry(
    string SourceTermAr,
    string PreferredTranslation,
    string? ContextNoteAr,
    string? Alternatives,
    string? AvoidTerms,
    string Domain);

public interface IEditorialTranslationGlossaryProvider
{
    Task<IReadOnlyList<EditorialTranslationGlossaryEntry>> FindRelevantAsync(
        string sourceText,
        string targetLocale,
        CancellationToken cancellationToken);
}
