using Jusoor.Application.Common.Interfaces;
using Jusoor.Application.Common.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Jusoor.Api.Controllers;

[ApiController]
[Route("api/v1/cms/editorial-translations/preview")]
[Authorize(Policy = AuthorizationPolicies.CanCreateEditorialArticle)]
[EnableRateLimiting("editorial-translation-preview")]
public sealed class EditorialTranslationPreviewController(IEditorialTextTranslator translator, IEditorialHtmlSanitizer sanitizer) : ControllerBase
{
    public sealed record PreviewRequest(string ContentType, string Text, string TargetLocale, string? HeadlineAr, string? SummaryAr);
    public sealed record PreviewResponse(string Text, string Provider);

    [HttpPost]
    [RequestSizeLimit(110_000)]
    public async Task<IActionResult> Preview(PreviewRequest request, CancellationToken ct)
    {
        if (request.TargetLocale is not ("en" or "fr")) return BadRequest(new { message = "Supported locales are en and fr." });
        var contentType = request.ContentType switch
        {
            "Headline" => EditorialTranslationContentType.Headline,
            "Summary" => EditorialTranslationContentType.Summary,
            "Body" => EditorialTranslationContentType.Body,
            _ => (EditorialTranslationContentType?)null
        };
        if (contentType is null) return BadRequest(new { message = "Content type must be Headline, Summary or Body." });
        var max = contentType == EditorialTranslationContentType.Headline ? 300 : contentType == EditorialTranslationContentType.Summary ? 500 : 100_000;
        if (string.IsNullOrWhiteSpace(request.Text)) return Ok(new PreviewResponse("", translator.ProviderName));
        if (request.Text.Length > max) return BadRequest(new { message = "Text exceeds the " + max + " character limit." });
        if (!translator.IsConfigured) return StatusCode(503, new { message = "Translation is unavailable or not configured on the server." });

        var sourceText = contentType == EditorialTranslationContentType.Body ? sanitizer.Sanitize(request.Text) : request.Text.Trim();
        if (string.IsNullOrWhiteSpace(sourceText)) return Ok(new PreviewResponse("", translator.ProviderName));
        try
        {
            var context = new EditorialTranslationSourceContext(HeadlineAr: Limit(request.HeadlineAr, 300), SummaryAr: Limit(request.SummaryAr, 500));
            var translated = await translator.TranslateAsync(sourceText, request.TargetLocale, contentType.Value, context, ct);
            if (contentType == EditorialTranslationContentType.Body) translated = sanitizer.Sanitize(translated);
            return Ok(new PreviewResponse(translated, translator.ProviderName));
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception)
        {
            return StatusCode(502, new { message = "تعذّرت معاينة الترجمة حاليًا. أعد المحاولة بعد قليل." });
        }
    }

    private static string? Limit(string? value, int max) => string.IsNullOrWhiteSpace(value) ? null : value[..Math.Min(value.Length, max)];
}
