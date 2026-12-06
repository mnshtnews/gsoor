using System.Text;
using Jusoor.Domain.Common;
using Jusoor.Domain.Enums;

namespace Jusoor.Domain.Entities;

/// <summary>A human-governed Arabic to English/French editorial term.</summary>
public sealed class EditorialTranslationGlossaryTerm : AuditableEntity
{
    public const int SourceTermMaxLength = 200;
    public const int TranslationMaxLength = 300;
    public const int DomainMaxLength = 60;
    public const int GuidanceMaxLength = 1200;

    public string SourceTermAr { get; private set; } = null!;
    public string SourceTermNormalized { get; private set; } = null!;
    public string PreferredEnglish { get; private set; } = null!;
    public string PreferredFrench { get; private set; } = null!;
    public string Domain { get; private set; } = "general";
    public string? ContextNoteAr { get; private set; }
    public string? EnglishAlternatives { get; private set; }
    public string? FrenchAlternatives { get; private set; }
    public string? EnglishAvoid { get; private set; }
    public string? FrenchAvoid { get; private set; }
    public string? EditorialNoteAr { get; private set; }
    public EditorialTranslationTermStatus Status { get; private set; }
    public string? ApprovedByUserId { get; private set; }
    public DateTimeOffset? ApprovedAtUtc { get; private set; }
    public string? RetiredByUserId { get; private set; }
    public DateTimeOffset? RetiredAtUtc { get; private set; }

    private EditorialTranslationGlossaryTerm() { }

    public EditorialTranslationGlossaryTerm(
        string sourceTermAr,
        string preferredEnglish,
        string preferredFrench,
        string domain,
        string? contextNoteAr = null,
        string? englishAlternatives = null,
        string? frenchAlternatives = null,
        string? englishAvoid = null,
        string? frenchAvoid = null,
        string? editorialNoteAr = null)
        => SetContent(sourceTermAr, preferredEnglish, preferredFrench, domain, contextNoteAr,
            englishAlternatives, frenchAlternatives, englishAvoid, frenchAvoid, editorialNoteAr);

    public void UpdateContent(
        string sourceTermAr,
        string preferredEnglish,
        string preferredFrench,
        string domain,
        string? contextNoteAr = null,
        string? englishAlternatives = null,
        string? frenchAlternatives = null,
        string? englishAvoid = null,
        string? frenchAvoid = null,
        string? editorialNoteAr = null)
    {
        if (Status == EditorialTranslationTermStatus.Retired)
            throw new InvalidOperationException("A retired glossary term cannot be edited. Create a new term instead.");

        SetContent(sourceTermAr, preferredEnglish, preferredFrench, domain, contextNoteAr,
            englishAlternatives, frenchAlternatives, englishAvoid, frenchAvoid, editorialNoteAr);
        Status = EditorialTranslationTermStatus.Draft;
        ApprovedByUserId = null;
        ApprovedAtUtc = null;
    }

    public void Approve(string userId, DateTimeOffset nowUtc)
    {
        if (string.IsNullOrWhiteSpace(userId)) throw new ArgumentException("An approver is required.", nameof(userId));
        if (Status == EditorialTranslationTermStatus.Retired)
            throw new InvalidOperationException("A retired glossary term cannot be approved.");
        Status = EditorialTranslationTermStatus.Approved;
        ApprovedByUserId = userId;
        ApprovedAtUtc = nowUtc;
    }

    public void Retire(string userId, DateTimeOffset nowUtc)
    {
        if (string.IsNullOrWhiteSpace(userId)) throw new ArgumentException("An editor is required.", nameof(userId));
        if (Status == EditorialTranslationTermStatus.Retired) return;
        Status = EditorialTranslationTermStatus.Retired;
        RetiredByUserId = userId;
        RetiredAtUtc = nowUtc;
    }

    private void SetContent(
        string sourceTermAr,
        string preferredEnglish,
        string preferredFrench,
        string domain,
        string? contextNoteAr,
        string? englishAlternatives,
        string? frenchAlternatives,
        string? englishAvoid,
        string? frenchAvoid,
        string? editorialNoteAr)
    {
        SourceTermAr = Required(sourceTermAr, SourceTermMaxLength, nameof(sourceTermAr));
        SourceTermNormalized = Normalize(SourceTermAr);
        PreferredEnglish = Required(preferredEnglish, TranslationMaxLength, nameof(preferredEnglish));
        PreferredFrench = Required(preferredFrench, TranslationMaxLength, nameof(preferredFrench));
        Domain = Required(domain, DomainMaxLength, nameof(domain)).ToLowerInvariant();
        if (Domain.Any(character => !(char.IsAsciiLetterOrDigit(character) || character == '-')))
            throw new ArgumentException("Domain must use lowercase Latin letters, numbers, and hyphens.", nameof(domain));
        ContextNoteAr = Optional(contextNoteAr, GuidanceMaxLength, nameof(contextNoteAr));
        EnglishAlternatives = Optional(englishAlternatives, GuidanceMaxLength, nameof(englishAlternatives));
        FrenchAlternatives = Optional(frenchAlternatives, GuidanceMaxLength, nameof(frenchAlternatives));
        EnglishAvoid = Optional(englishAvoid, GuidanceMaxLength, nameof(englishAvoid));
        FrenchAvoid = Optional(frenchAvoid, GuidanceMaxLength, nameof(frenchAvoid));
        EditorialNoteAr = Optional(editorialNoteAr, GuidanceMaxLength, nameof(editorialNoteAr));
    }

    public static string Normalize(string value)
        => value.Trim().Normalize(NormalizationForm.FormC).ToLowerInvariant();

    private static string Required(string? value, int maxLength, string name)
    {
        var normalized = value?.Trim();
        if (string.IsNullOrWhiteSpace(normalized) || normalized.Length > maxLength)
            throw new ArgumentException($"{name} is required and must not exceed {maxLength} characters.", name);
        return normalized;
    }

    private static string? Optional(string? value, int maxLength, string name)
    {
        var normalized = string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        if (normalized?.Length > maxLength)
            throw new ArgumentException($"{name} must not exceed {maxLength} characters.", name);
        return normalized;
    }
}
