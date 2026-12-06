using Jusoor.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Jusoor.Infrastructure.Persistence.Configurations;

public sealed class EditorialTranslationGlossaryTermConfiguration : IEntityTypeConfiguration<EditorialTranslationGlossaryTerm>
{
    public void Configure(EntityTypeBuilder<EditorialTranslationGlossaryTerm> builder)
    {
        builder.ToTable("EditorialTranslationGlossaryTerms");
        builder.HasKey(term => term.Id);
        builder.Property(term => term.SourceTermAr).IsRequired().HasMaxLength(EditorialTranslationGlossaryTerm.SourceTermMaxLength);
        builder.Property(term => term.SourceTermNormalized).IsRequired().HasMaxLength(EditorialTranslationGlossaryTerm.SourceTermMaxLength);
        builder.Property(term => term.PreferredEnglish).IsRequired().HasMaxLength(EditorialTranslationGlossaryTerm.TranslationMaxLength);
        builder.Property(term => term.PreferredFrench).IsRequired().HasMaxLength(EditorialTranslationGlossaryTerm.TranslationMaxLength);
        builder.Property(term => term.Domain).IsRequired().HasMaxLength(EditorialTranslationGlossaryTerm.DomainMaxLength);
        builder.Property(term => term.ContextNoteAr).HasMaxLength(EditorialTranslationGlossaryTerm.GuidanceMaxLength);
        builder.Property(term => term.EnglishAlternatives).HasMaxLength(EditorialTranslationGlossaryTerm.GuidanceMaxLength);
        builder.Property(term => term.FrenchAlternatives).HasMaxLength(EditorialTranslationGlossaryTerm.GuidanceMaxLength);
        builder.Property(term => term.EnglishAvoid).HasMaxLength(EditorialTranslationGlossaryTerm.GuidanceMaxLength);
        builder.Property(term => term.FrenchAvoid).HasMaxLength(EditorialTranslationGlossaryTerm.GuidanceMaxLength);
        builder.Property(term => term.EditorialNoteAr).HasMaxLength(EditorialTranslationGlossaryTerm.GuidanceMaxLength);
        builder.Property(term => term.Status).IsRequired().HasConversion<int>();
        builder.Property(term => term.CreatedByUserId).HasMaxLength(450);
        builder.Property(term => term.LastModifiedByUserId).HasMaxLength(450);
        builder.Property(term => term.ApprovedByUserId).HasMaxLength(450);
        builder.Property(term => term.RetiredByUserId).HasMaxLength(450);
        builder.HasIndex(term => new { term.SourceTermNormalized, term.Domain })
            .IsUnique()
            .HasFilter("\"Status\" <> 2");
        builder.HasIndex(term => new { term.Status, term.Domain });
    }
}
