using System.Security.Cryptography;
using System.Text;
using Jusoor.Application.Common.Interfaces;
using Jusoor.Application.Editorial;
using Jusoor.Domain.Entities;
using Jusoor.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Jusoor.Api.Services;

public sealed class EditorialTranslationGenerator(
    IApplicationDbContext db,
    IEditorialTextTranslator translator,
    IEditorialHtmlSanitizer sanitizer,
    IDateTimeProvider clock,
    ILogger<EditorialTranslationGenerator> logger)
{
    public async Task<bool> GenerateAsync(Guid articleId, CancellationToken ct, bool forceMachineDraftRefresh = false)
    {
        if (!translator.IsConfigured) return false;
        var article = await db.EditorialArticles.FirstOrDefaultAsync(a => a.Id == articleId, ct);
        if (article is null) return false;

        var fingerprint = Fingerprint(article);
        var sourceSummary = article.Summary ?? ArticleBodyContent.Excerpt(article.Body, article.BodyFormat, 240);
        var anyLanguageSucceeded = false;
        var generatedRows = new List<(EditorialArticleTranslation? Existing, string Locale, string Title, string? Summary, string Body)>();

        foreach (var locale in new[] { "en", "fr" })
        {
            var row = await db.EditorialArticleTranslations
                .FirstOrDefaultAsync(t => t.EditorialArticleId == articleId && t.Locale == locale, ct);

            // Never replace an editor-authored or reviewed version as a side effect of generation.
            if (row is not null && row.Status is EditorialTranslationStatus.Manual or EditorialTranslationStatus.Reviewed)
            {
                anyLanguageSucceeded = true;
                continue;
            }
            if (row is not null && row.SourceFingerprint == fingerprint && !forceMachineDraftRefresh)
            {
                anyLanguageSucceeded = true;
                continue;
            }

            try
            {
                var title = await translator.TranslateAsync(article.Title, locale,
                    EditorialTranslationContentType.Headline,
                    new EditorialTranslationSourceContext(SummaryAr: sourceSummary), ct);
                var summary = string.IsNullOrWhiteSpace(sourceSummary) ? null : await translator.TranslateAsync(
                    sourceSummary, locale, EditorialTranslationContentType.Summary,
                    new EditorialTranslationSourceContext(article.Title), ct);
                var body = sanitizer.Sanitize(await translator.TranslateAsync(
                    ArticleBodyContent.ToHtml(article.Body, article.BodyFormat), locale,
                    EditorialTranslationContentType.Body,
                    new EditorialTranslationSourceContext(article.Title, sourceSummary), ct));
                generatedRows.Add((row, locale, title, summary, body));
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
            catch (Exception ex)
            {
                // A provider or validation failure for one locale must not prevent the other locale.
                logger.LogWarning(ex, "Automatic translation failed for locale {Locale} on article {ArticleId}.", locale, articleId);
            }
        }

        foreach (var generated in generatedRows)
        {
            if (generated.Existing is null)
            {
                db.EditorialArticleTranslations.Add(EditorialArticleTranslation.CreateMachineDraft(
                    articleId, generated.Locale, generated.Title, generated.Summary, generated.Body,
                    fingerprint, translator.ProviderName, clock.UtcNow));
            }
            else
            {
                generated.Existing.SetMachineDraft(generated.Title, generated.Summary, generated.Body,
                    fingerprint, translator.ProviderName, clock.UtcNow);
            }
            anyLanguageSucceeded = true;
        }

        if (generatedRows.Count > 0)
        {
            try { await db.SaveChangesAsync(ct); }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Automatic translation drafts could not be saved for article {ArticleId}.", articleId);
                return false;
            }
        }

        return anyLanguageSucceeded;
    }

    private static string Fingerprint(EditorialArticle article)
        => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{article.Title}\n{article.Summary}\n{article.Body}"))).ToLowerInvariant();
}
