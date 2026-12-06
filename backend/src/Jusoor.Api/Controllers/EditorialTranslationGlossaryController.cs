using Jusoor.Application.Common.Interfaces;
using Jusoor.Application.Common.Security;
using Jusoor.Domain.Entities;
using Jusoor.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Jusoor.Api.Controllers;

[ApiController]
[Route("api/v1/cms/editorial-glossary")]
[Authorize(Policy = AuthorizationPolicies.CanManageEditorialGlossary)]
public sealed class EditorialTranslationGlossaryController(
    IApplicationDbContext db,
    ICurrentUserService currentUser,
    IDateTimeProvider clock) : ControllerBase
{
    public sealed record GlossaryInput(
        string SourceTermAr,
        string PreferredEnglish,
        string PreferredFrench,
        string Domain,
        string? ContextNoteAr,
        string? EnglishAlternatives,
        string? FrenchAlternatives,
        string? EnglishAvoid,
        string? FrenchAvoid,
        string? EditorialNoteAr);

    public sealed record GlossaryDto(
        Guid Id,
        string SourceTermAr,
        string PreferredEnglish,
        string PreferredFrench,
        string Domain,
        string? ContextNoteAr,
        string? EnglishAlternatives,
        string? FrenchAlternatives,
        string? EnglishAvoid,
        string? FrenchAvoid,
        string? EditorialNoteAr,
        string Status,
        DateTimeOffset CreatedAtUtc,
        DateTimeOffset? LastModifiedAtUtc,
        string? ApprovedByUserId,
        DateTimeOffset? ApprovedAtUtc,
        string? RetiredByUserId,
        DateTimeOffset? RetiredAtUtc);

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var terms = await db.EditorialTranslationGlossaryTerms.AsNoTracking()
            .OrderBy(term => term.Status)
            .ThenBy(term => term.SourceTermAr)
            .Take(2_000)
            .ToListAsync(ct);
        return Ok(terms.Select(ToDto));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id, CancellationToken ct)
    {
        var term = await db.EditorialTranslationGlossaryTerms.AsNoTracking()
            .FirstOrDefaultAsync(row => row.Id == id, ct);
        return term is null ? NotFound() : Ok(ToDto(term));
    }

    [HttpPost]
    public async Task<IActionResult> Create(GlossaryInput input, CancellationToken ct)
    {
        try
        {
            var normalized = EditorialTranslationGlossaryTerm.Normalize(input.SourceTermAr);
            var domain = input.Domain.Trim().ToLowerInvariant();
            if (await db.EditorialTranslationGlossaryTerms.AnyAsync(term =>
                    term.SourceTermNormalized == normalized && term.Domain == domain && term.Status != EditorialTranslationTermStatus.Retired, ct))
                return Conflict(new { message = "يوجد هذا المصطلح بالفعل في المجال نفسه." });

            var term = new EditorialTranslationGlossaryTerm(
                input.SourceTermAr, input.PreferredEnglish, input.PreferredFrench, input.Domain,
                input.ContextNoteAr, input.EnglishAlternatives, input.FrenchAlternatives,
                input.EnglishAvoid, input.FrenchAvoid, input.EditorialNoteAr);
            db.EditorialTranslationGlossaryTerms.Add(term);
            await db.SaveChangesAsync(ct);
            return CreatedAtAction(nameof(Get), new { id = term.Id }, ToDto(term));
        }
        catch (ArgumentException error)
        {
            return BadRequest(new { message = error.Message });
        }
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, GlossaryInput input, CancellationToken ct)
    {
        var term = await db.EditorialTranslationGlossaryTerms.FirstOrDefaultAsync(row => row.Id == id, ct);
        if (term is null) return NotFound();
        try
        {
            var normalized = EditorialTranslationGlossaryTerm.Normalize(input.SourceTermAr);
            var domain = input.Domain.Trim().ToLowerInvariant();
            if (await db.EditorialTranslationGlossaryTerms.AnyAsync(row =>
                    row.Id != id && row.SourceTermNormalized == normalized && row.Domain == domain && row.Status != EditorialTranslationTermStatus.Retired, ct))
                return Conflict(new { message = "يوجد هذا المصطلح بالفعل في المجال نفسه." });

            term.UpdateContent(
                input.SourceTermAr, input.PreferredEnglish, input.PreferredFrench, input.Domain,
                input.ContextNoteAr, input.EnglishAlternatives, input.FrenchAlternatives,
                input.EnglishAvoid, input.FrenchAvoid, input.EditorialNoteAr);
            await db.SaveChangesAsync(ct);
            return Ok(ToDto(term));
        }
        catch (ArgumentException error)
        {
            return BadRequest(new { message = error.Message });
        }
        catch (InvalidOperationException error)
        {
            return Conflict(new { message = error.Message });
        }
    }

    [HttpPost("{id:guid}/approve")]
    public async Task<IActionResult> Approve(Guid id, CancellationToken ct)
    {
        if (currentUser.UserId is not { Length: > 0 } userId) return Unauthorized();
        var term = await db.EditorialTranslationGlossaryTerms.FirstOrDefaultAsync(row => row.Id == id, ct);
        if (term is null) return NotFound();
        try
        {
            term.Approve(userId, clock.UtcNow);
            await db.SaveChangesAsync(ct);
            return Ok(ToDto(term));
        }
        catch (ArgumentException error)
        {
            return BadRequest(new { message = error.Message });
        }
        catch (InvalidOperationException error)
        {
            return Conflict(new { message = error.Message });
        }
    }

    [HttpPost("{id:guid}/retire")]
    public async Task<IActionResult> Retire(Guid id, CancellationToken ct)
    {
        if (currentUser.UserId is not { Length: > 0 } userId) return Unauthorized();
        var term = await db.EditorialTranslationGlossaryTerms.FirstOrDefaultAsync(row => row.Id == id, ct);
        if (term is null) return NotFound();
        term.Retire(userId, clock.UtcNow);
        await db.SaveChangesAsync(ct);
        return Ok(ToDto(term));
    }

    private static GlossaryDto ToDto(EditorialTranslationGlossaryTerm term) => new(
        term.Id, term.SourceTermAr, term.PreferredEnglish, term.PreferredFrench, term.Domain,
        term.ContextNoteAr, term.EnglishAlternatives, term.FrenchAlternatives,
        term.EnglishAvoid, term.FrenchAvoid, term.EditorialNoteAr, term.Status.ToString(),
        term.CreatedAtUtc, term.LastModifiedAtUtc, term.ApprovedByUserId,
        term.ApprovedAtUtc, term.RetiredByUserId, term.RetiredAtUtc);
}
