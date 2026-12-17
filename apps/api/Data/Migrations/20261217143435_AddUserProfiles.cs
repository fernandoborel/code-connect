using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddUserProfiles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Posts_AuthorId",
                table: "Posts");

            migrationBuilder.DropIndex(
                name: "IX_PostLikes_UserId",
                table: "PostLikes");

            migrationBuilder.AddColumn<string>(
                name: "AvatarUrl",
                table: "Users",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Bio",
                table: "Users",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Handle",
                table: "Users",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "SharesCount",
                table: "Posts",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "PostShares",
                columns: table => new
                {
                    PostId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PostShares", x => new { x.PostId, x.UserId });
                    table.ForeignKey(
                        name: "FK_PostShares_Posts_PostId",
                        column: x => x.PostId,
                        principalTable: "Posts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_PostShares_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            // Backfill do handle dos usuários existentes antes do índice único, no formato de UserHandle.From:
            // sem acentos (o COLLATE para o code page grego troca "é" por "e" na conversão para varchar),
            // minúsculas, espaços viram "." e até 26 caracteres.
            migrationBuilder.Sql(
                """
                WITH Base AS (
                    SELECT Id, CreatedAt,
                        LEFT(LOWER(REPLACE(LTRIM(RTRIM(
                            CAST(Name COLLATE SQL_Latin1_General_CP1253_CI_AI AS varchar(100)))), ' ', '.')), 26) AS Candidate
                    FROM Users
                ),
                Ranked AS (
                    SELECT Id, Candidate,
                        ROW_NUMBER() OVER (PARTITION BY Candidate ORDER BY CreatedAt, Id) AS Position
                    FROM Base
                )
                UPDATE u
                SET Handle = CASE
                    -- Nomes que não geram um handle válido, ou repetidos: sufixo com parte do id (único).
                    WHEN r.Position > 1
                        OR LEN(r.Candidate) < 3
                        OR r.Candidate COLLATE Latin1_General_BIN LIKE '%[^a-z0-9._]%'
                        OR r.Candidate IN ('editar', 'me', 'admin', 'api', 'perfil', 'publicar', 'login', 'cadastro', 'configuracoes')
                    THEN CONCAT(
                        CASE WHEN r.Candidate COLLATE Latin1_General_BIN LIKE '%[^a-z0-9._]%' OR LEN(r.Candidate) = 0
                            THEN 'usuario' ELSE LEFT(r.Candidate, 21) END,
                        '_',
                        LOWER(LEFT(REPLACE(CONVERT(varchar(36), u.Id), '-', ''), 8)))
                    ELSE r.Candidate
                END
                FROM Users u
                JOIN Ranked r ON r.Id = u.Id;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Users_Handle",
                table: "Users",
                column: "Handle",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Posts_AuthorId_CreatedAt",
                table: "Posts",
                columns: new[] { "AuthorId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_PostLikes_UserId_CreatedAt",
                table: "PostLikes",
                columns: new[] { "UserId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_PostShares_UserId_CreatedAt",
                table: "PostShares",
                columns: new[] { "UserId", "CreatedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PostShares");

            migrationBuilder.DropIndex(
                name: "IX_Users_Handle",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_Posts_AuthorId_CreatedAt",
                table: "Posts");

            migrationBuilder.DropIndex(
                name: "IX_PostLikes_UserId_CreatedAt",
                table: "PostLikes");

            migrationBuilder.DropColumn(
                name: "AvatarUrl",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Bio",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Handle",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "SharesCount",
                table: "Posts");

            migrationBuilder.CreateIndex(
                name: "IX_Posts_AuthorId",
                table: "Posts",
                column: "AuthorId");

            migrationBuilder.CreateIndex(
                name: "IX_PostLikes_UserId",
                table: "PostLikes",
                column: "UserId");
        }
    }
}
