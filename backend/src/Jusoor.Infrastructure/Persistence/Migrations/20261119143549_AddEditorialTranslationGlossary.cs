using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Jusoor.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddEditorialTranslationGlossary : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "EditorialTranslationGlossaryTerms",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    SourceTermAr = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    SourceTermNormalized = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    PreferredEnglish = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    PreferredFrench = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    Domain = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    ContextNoteAr = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: true),
                    EnglishAlternatives = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: true),
                    FrenchAlternatives = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: true),
                    EnglishAvoid = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: true),
                    FrenchAvoid = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: true),
                    EditorialNoteAr = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    ApprovedByUserId = table.Column<string>(type: "character varying(450)", maxLength: 450, nullable: true),
                    ApprovedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    RetiredByUserId = table.Column<string>(type: "character varying(450)", maxLength: 450, nullable: true),
                    RetiredAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedByUserId = table.Column<string>(type: "character varying(450)", maxLength: 450, nullable: true),
                    LastModifiedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    LastModifiedByUserId = table.Column<string>(type: "character varying(450)", maxLength: 450, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EditorialTranslationGlossaryTerms", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EditorialTranslationGlossaryTerms_SourceTermNormalized_Doma~",
                table: "EditorialTranslationGlossaryTerms",
                columns: new[] { "SourceTermNormalized", "Domain" },
                unique: true,
                filter: "\"Status\" <> 2");

            migrationBuilder.CreateIndex(
                name: "IX_EditorialTranslationGlossaryTerms_Status_Domain",
                table: "EditorialTranslationGlossaryTerms",
                columns: new[] { "Status", "Domain" });

            // Proposal terms enter as drafts so a newsroom editor validates
            // jurisdiction-specific wording before any model can use them.
            migrationBuilder.InsertData(
                table: "EditorialTranslationGlossaryTerms",
                columns: new[] { "Id", "SourceTermAr", "SourceTermNormalized", "PreferredEnglish", "PreferredFrench", "Domain", "ContextNoteAr", "EnglishAlternatives", "FrenchAlternatives", "EnglishAvoid", "FrenchAvoid", "EditorialNoteAr", "Status", "CreatedAtUtc" },
                values: new object[,]
                {
                    { new Guid("ae6c65df-3379-4ef3-9fe1-4187c0a752a1"), "مبادرة سيارات المغتربين", "مبادرة سيارات المغتربين", "Diaspora Car Initiative", "Initiative des véhicules de la diaspora", "immigration", "اسم مبادرة رسمية بشأن سيارات المصريين بالخارج؛ يجب التحقق من الاسم المعتمد والامتيازات الجمركية قبل اختيار صياغة نهائية.", null, null, "Zero-Customs Car Initiative", "Initiative sans droits de douane", "مرشح وارد في المقترح؛ تحقق من الاسم القانوني الرسمي قبل الاعتماد.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("1067d1f5-a3e0-47a7-b108-72b5f07784a2"), "تسوية الموقف التجنيدي", "تسوية الموقف التجنيدي", "Military Service Status Settlement", "Régularisation de la situation du service militaire", "legal", "إجراء لتسوية الوضع القانوني المتعلق بالخدمة العسكرية للمصريين بالخارج.", null, null, null, null, "مرشح وارد في المقترح؛ راجع المصطلح القانوني حسب الإجراء الرسمي.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("a4970c4c-4b2e-4761-a36a-cf9503e03e72"), "شهادة التحركات", "شهادة التحركات", "Movement Certificate", "Certificat de mouvements", "consular", "وثيقة رسمية بسجل التحركات أو السفر؛ يختلف اسمها ونطاقها حسب الجهة المصدرة.", "Travel History Record", "Relevé d'historique des déplacements", null, null, "مرشح وارد في المقترح؛ تحقق من اسم الوثيقة لدى الجهة المصدرة.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("d8f49c21-7d67-4ec1-a665-812935ab9904"), "تصديق الشهادات القنصلية", "تصديق الشهادات القنصلية", "Consular Document Legalization and Attestation", "Légalisation et attestation de documents consulaires", "consular", "إجراء توثيق أو تصديق؛ ميّز بين التصديق القنصلي وتصديق الشهادات التعليمية.", null, null, null, null, "مرشح وارد في المقترح؛ طابقه مع اسم الخدمة القنصلية.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("81848bfe-2a27-459c-9296-43700624715a"), "نظام الكفالة", "نظام الكفالة", "Kafala (Sponsorship) System", "Système de kafala (parrainage)", "immigration", "مصطلح متعلق بنظام الرعاية أو الكفالة في دول محددة؛ أبقِ الاسم المحلي عند الحاجة.", "Sponsorship system", "Système de parrainage", null, null, "مرشح وارد في المقترح؛ وضّح الدولة والسياق القانوني في الخبر.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("98de99c4-9c50-47c1-a244-0b0f34a3b532"), "إقامة سارية", "إقامة سارية", "Valid residence permit", "Titre de séjour en cours de validité", "immigration", "وصف لوثيقة إقامة صالحة وقت الإشارة إليها؛ لا يُفترض أنها إقامة دائمة.", "Valid residency permit", "Permis de résidence valide", null, null, "مرشح وارد في المقترح؛ تحقق من نوع الإقامة والدولة.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("8df16b0a-8e04-4edc-9bba-174bd84c7007"), "إقامة منتهية", "إقامة منتهية", "Expired residence permit", "Titre de séjour expiré", "immigration", "وصف لوثيقة إقامة انتهت صلاحيتها؛ لا تستخدمه لوثيقة أُلغيت أو سُحبت.", "Expired residency permit", "Permis de résidence expiré", null, null, "مرشح وارد في المقترح؛ فرّق بين انتهاء الصلاحية والإلغاء.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("7ab9e34c-79d4-4fb7-a70e-0f12d8c13983"), "شحن جثامين المتوفين", "شحن جثامين المتوفين", "Repatriation of mortal remains", "Rapatriement des dépouilles mortelles", "consular", "تعبير إنساني ورسمي عن إعادة رفات المتوفين إلى بلدهم؛ تجنب التعبير التجاري الحرفي عن الشحن.", "Repatriation of remains", "Rapatriement des restes mortels", "Shipment of dead bodies", "Expédition de corps", "مرشح وارد في المقترح؛ اعتمد صياغة إنسانية ملائمة للسياق.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("4a245fc3-6f39-4de7-8985-d8461509a3cd"), "مزدوجو الجنسية", "مزدوجو الجنسية", "Dual nationals", "Personnes binationales", "citizenship", "أشخاص يحملون جنسيتين؛ استخدم صياغة الجنسية المزدوجة عند الحديث عن الوضع القانوني.", "Dual citizenship holders", "Personnes ayant une double nationalité", null, null, "مرشح وارد في المقترح؛ راجع توافق المصطلح مع سياق الجنسية.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("cd9c2a70-3d93-489d-817e-3de008376a26"), "إعادة توطين", "إعادة توطين", "Resettlement", "Réinstallation", "immigration", "مصطلح لبرنامج نقل أو إعادة توطين؛ لا تخلطه بالعودة الطوعية أو اللجوء.", null, null, null, null, "مرشح وارد في المقترح؛ استخدمه فقط عندما يطابق الإجراء المذكور.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("7be7a4fb-bab7-4d8d-9e12-33d6539b60be"), "إجراءات اللجوء", "إجراءات اللجوء", "Asylum procedures", "Procédures d'asile", "immigration", "إجراءات قانونية لطلب الحماية؛ لا تدمجها مع إعادة التوطين في خبر يتناول أحدهما فقط.", null, null, null, null, "مرشح وارد في المقترح؛ حافظ على التمييز القانوني بين اللجوء وإعادة التوطين.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) },
                    { new Guid("c7150ec0-5d34-4a83-985d-12563c9190dc"), "طابور حالات اطمّن", "طابور حالات اطمّن", "Atmaen urgent family welfare queue", "File d'alertes urgentes Atmaen pour le bien-être des familles", "crisis", "اسم داخلي لطابور مراجعة بلاغات الاطمئنان؛ حافظ على اسم «اطمّن» ولا تعرض بيانات الحالات الخاصة.", "Atmaen urgent case queue", "File des cas urgents Atmaen", null, null, "مرشح وارد في المقترح؛ لا تُضمّن معلومات شخصية أو تفاصيل حالات في الترجمة.", 0, new DateTimeOffset(2026, 11, 19, 0, 0, 0, TimeSpan.Zero) }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "EditorialTranslationGlossaryTerms",
                keyColumns: new[] { "Id" },
                keyValues: new object[,]
                {
                    { new Guid("ae6c65df-3379-4ef3-9fe1-4187c0a752a1") },
                    { new Guid("1067d1f5-a3e0-47a7-b108-72b5f07784a2") },
                    { new Guid("a4970c4c-4b2e-4761-a36a-cf9503e03e72") },
                    { new Guid("d8f49c21-7d67-4ec1-a665-812935ab9904") },
                    { new Guid("81848bfe-2a27-459c-9296-43700624715a") },
                    { new Guid("98de99c4-9c50-47c1-a244-0b0f34a3b532") },
                    { new Guid("8df16b0a-8e04-4edc-9bba-174bd84c7007") },
                    { new Guid("7ab9e34c-79d4-4fb7-a70e-0f12d8c13983") },
                    { new Guid("4a245fc3-6f39-4de7-8985-d8461509a3cd") },
                    { new Guid("cd9c2a70-3d93-489d-817e-3de008376a26") },
                    { new Guid("7be7a4fb-bab7-4d8d-9e12-33d6539b60be") },
                    { new Guid("c7150ec0-5d34-4a83-985d-12563c9190dc") }
                });
            migrationBuilder.DropTable(
                name: "EditorialTranslationGlossaryTerms");
        }
    }
}
