using Jusoor.Application.Common.Interfaces;
using Jusoor.Domain.Common;
using Jusoor.Domain.Entities;
using Jusoor.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Jusoor.Infrastructure.Persistence;

/// <summary>
/// Extends IdentityDbContext&lt;ApplicationUser&gt; so Identity's own tables
/// (AspNetUsers, AspNetRoles, ...) live in the same database/schema as the
/// domain tables, migrated together. Using string keys (Identity's default)
/// rather than Guid keys for Identity tables specifically, to avoid fighting
/// the framework's own conventions for no real benefit.
/// </summary>
public class ApplicationDbContext : IdentityDbContext<ApplicationUser>, IApplicationDbContext
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IFieldEncryptionService _fieldEncryptionService;

    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options,
        ICurrentUserService currentUserService,
        IFieldEncryptionService fieldEncryptionService)
        : base(options)
    {
        _currentUserService = currentUserService;
        _fieldEncryptionService = fieldEncryptionService;
    }

    public DbSet<Country> Countries => Set<Country>();
    public DbSet<Region> Regions => Set<Region>();
    public DbSet<City> Cities => Set<City>();
    public DbSet<Neighborhood> Neighborhoods => Set<Neighborhood>();
    public DbSet<Source> Sources => Set<Source>();
    public DbSet<Story> Stories => Set<Story>();
    public DbSet<Article> Articles => Set<Article>();
    public DbSet<RelevanceResult> RelevanceResults => Set<RelevanceResult>();
    public DbSet<HumanReviewDecision> HumanReviewDecisions => Set<HumanReviewDecision>();
    public DbSet<DiasporaProfile> DiasporaProfiles => Set<DiasporaProfile>();
    public DbSet<MyPlace> MyPlaces => Set<MyPlace>();
    public DbSet<SourceFetchLog> SourceFetchLogs => Set<SourceFetchLog>();
    public DbSet<Case> Cases => Set<Case>();
    public DbSet<AtmaenCommunityPost> AtmaenCommunityPosts => Set<AtmaenCommunityPost>();
    public DbSet<AtmaenCommunityComment> AtmaenCommunityComments => Set<AtmaenCommunityComment>();
    public DbSet<AtmaenCommunityLike> AtmaenCommunityLikes => Set<AtmaenCommunityLike>();
    public DbSet<AtmaenCommunityReport> AtmaenCommunityReports => Set<AtmaenCommunityReport>();
    public DbSet<EditorialArticle> EditorialArticles => Set<EditorialArticle>();
    public DbSet<EditorialArticleTranslation> EditorialArticleTranslations => Set<EditorialArticleTranslation>();
    public DbSet<EditorialTranslationGlossaryTerm> EditorialTranslationGlossaryTerms => Set<EditorialTranslationGlossaryTerm>();
    public DbSet<EditorialCategory> EditorialCategories => Set<EditorialCategory>();
    public DbSet<RoleChangeAudit> RoleChangeAudits => Set<RoleChangeAudit>();
    public DbSet<EditorialArticleTransition> EditorialArticleTransitions => Set<EditorialArticleTransition>();
    public DbSet<EditorialArticleRevision> EditorialArticleRevisions => Set<EditorialArticleRevision>();
    public DbSet<EditorialCorrection> EditorialCorrections => Set<EditorialCorrection>();
    public DbSet<EditorialMediaAsset> EditorialMediaAssets => Set<EditorialMediaAsset>();
    public DbSet<EditorialAdPlacement> EditorialAdPlacements => Set<EditorialAdPlacement>();
    public DbSet<CrisisMode> CrisisModes => Set<CrisisMode>();
    public DbSet<DiasporaEstimate> DiasporaEstimates => Set<DiasporaEstimate>();
    public DbSet<SiteStructureSettings> SiteStructureSettings => Set<SiteStructureSettings>();
    public DbSet<HomepagePoll> HomepagePolls => Set<HomepagePoll>();
    public DbSet<HomepagePollVote> HomepagePollVotes => Set<HomepagePollVote>();
    public DbSet<AlertEmailSubscription> AlertEmailSubscriptions => Set<AlertEmailSubscription>();
    public DbSet<AlertSubscriptionSettings> AlertSubscriptionSettings => Set<AlertSubscriptionSettings>();
    public DbSet<UserPermissionGrant> UserPermissionGrants => Set<UserPermissionGrant>();
    public DbSet<UserPermissionChangeAudit> UserPermissionChangeAudits => Set<UserPermissionChangeAudit>();

    public void Detach<TEntity>(TEntity entity) where TEntity : class => Entry(entity).State = EntityState.Detached;

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder); // Identity's own configuration first

        builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
        builder.Entity<AtmaenCommunityPost>(b => { b.Property(x => x.AuthorUserId).HasMaxLength(450); b.Property(x => x.AuthorDisplayName).HasMaxLength(120).IsRequired(); b.Property(x => x.Status).HasMaxLength(60).IsRequired(); b.Property(x => x.Message).HasMaxLength(1000).IsRequired(); b.HasIndex(x => new { x.IsPublished, x.CreatedAtUtc }); b.HasOne<Country>().WithMany().HasForeignKey(x => x.CountryId).OnDelete(DeleteBehavior.Restrict); b.HasOne<City>().WithMany().HasForeignKey(x => x.CityId).OnDelete(DeleteBehavior.Restrict); });
        builder.Entity<AtmaenCommunityComment>(b => { b.Property(x => x.AuthorUserId).HasMaxLength(450).IsRequired(); b.Property(x => x.AuthorDisplayName).HasMaxLength(120).IsRequired(); b.Property(x => x.Text).HasMaxLength(500).IsRequired(); b.HasIndex(x => new { x.PostId, x.CreatedAtUtc }); b.HasOne<AtmaenCommunityPost>().WithMany().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Cascade); });
        builder.Entity<AtmaenCommunityLike>(b => { b.Property(x => x.UserId).HasMaxLength(450).IsRequired(); b.HasIndex(x => new { x.PostId, x.UserId }).IsUnique(); b.HasOne<AtmaenCommunityPost>().WithMany().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Cascade); });
        builder.Entity<AtmaenCommunityReport>(b => { b.Property(x => x.ReporterUserId).HasMaxLength(450).IsRequired(); b.Property(x => x.Reason).HasMaxLength(300).IsRequired(); b.HasIndex(x => new { x.PostId, x.ReporterUserId }).IsUnique(); b.HasOne<AtmaenCommunityPost>().WithMany().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Cascade); });

        ConfigureCaseFieldEncryption(builder);
    }

    /// <summary>
    /// Case's encrypted-column value converters, wired here rather than in
    /// CaseConfiguration.cs — see that file's own comment for why
    /// IEntityTypeConfiguration can't receive the injected
    /// IFieldEncryptionService via ApplyConfigurationsFromAssembly's
    /// parameterless-constructor requirement. This is the one place with
    /// access to both the model builder and the constructor-injected service.
    ///
    /// IFieldEncryptionService is registered as a DI singleton specifically
    /// so this is safe: EF Core builds and caches its model once per
    /// DbContext type (not once per instance), so whichever
    /// ApplicationDbContext instance happens to trigger the first model
    /// build would otherwise "freeze in" its own injected instance forever.
    /// A singleton has no per-request state to freeze incorrectly — see
    /// IFieldEncryptionService's own doc comment on this exact constraint.
    /// </summary>
    private void ConfigureCaseFieldEncryption(ModelBuilder builder)
    {
        var stringConverter = new ValueConverter<string, string>(
            plaintext => _fieldEncryptionService.Encrypt(plaintext),
            ciphertext => _fieldEncryptionService.Decrypt(ciphertext));

        var nullableStringConverter = new ValueConverter<string?, string?>(
            plaintext => plaintext == null ? null : _fieldEncryptionService.Encrypt(plaintext),
            ciphertext => ciphertext == null ? null : _fieldEncryptionService.Decrypt(ciphertext));

        builder.Entity<Case>(b =>
        {
            b.Property(c => c.SubjectName).HasConversion(stringConverter);
            b.Property(c => c.ConcernDescription).HasConversion(stringConverter);
            b.Property(c => c.ApplicantPhoneE164).HasConversion(stringConverter);
            b.Property(c => c.SubjectContactPhone).HasConversion(nullableStringConverter);
        });

        builder.Entity<AlertEmailSubscription>()
            .Property(subscription => subscription.Email)
            .HasConversion(stringConverter);
    }

    /// <summary>
    /// Stamps AuditableEntity's Created*/LastModified* fields automatically.
    /// Previously nothing populated these — every AuditableEntity (Source in
    /// Phase 0, Story/Article in this slice) would have silently persisted
    /// with default(DateTimeOffset)/null forever. This is the fix, applied
    /// once here rather than per-handler, so no future entity can forget it.
    /// </summary>
    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;
        var userId = _currentUserService.UserId;

        foreach (var entry in ChangeTracker.Entries<AuditableEntity>())
        {
            switch (entry.State)
            {
                case EntityState.Added:
                    entry.Entity.CreatedAtUtc = now;
                    entry.Entity.CreatedByUserId = userId;
                    break;
                case EntityState.Modified:
                    entry.Entity.LastModifiedAtUtc = now;
                    entry.Entity.LastModifiedByUserId = userId;
                    break;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
