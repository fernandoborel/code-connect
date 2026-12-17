using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Data.Migrations
{
    /// <summary>
    /// Índice full-text da busca do feed (CONTAINS em Title, Description e Code).
    /// DDL de full-text não pode rodar dentro de transação, por isso <c>suppressTransaction: true</c>.
    /// Requer o componente Full-Text Search (imagem docker/sqlserver: <c>pnpm db:rebuild</c>).
    /// </summary>
    public partial class AddPostsFullTextIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                IF FULLTEXTSERVICEPROPERTY('IsFullTextInstalled') = 0
                BEGIN;
                    THROW 50000, N'Full-Text Search não está instalado no SQL Server. Rode "pnpm db:rebuild" para usar a imagem docker/sqlserver.', 1;
                END;
                """,
                suppressTransaction: true);

            migrationBuilder.Sql(
                "CREATE FULLTEXT CATALOG PostsCatalog AS DEFAULT;",
                suppressTransaction: true);

            // 1046 = português (Brasil); o código usa o idioma neutro (0).
            // STOPLIST OFF: palavras comuns ("de", "com") não somem da busca nem anulam um AND.
            migrationBuilder.Sql(
                """
                CREATE FULLTEXT INDEX ON dbo.Posts
                (
                    Title LANGUAGE 1046,
                    Description LANGUAGE 1046,
                    Code LANGUAGE 0
                )
                KEY INDEX PK_Posts
                ON PostsCatalog
                WITH (CHANGE_TRACKING = AUTO, STOPLIST = OFF);
                """,
                suppressTransaction: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP FULLTEXT INDEX ON dbo.Posts;", suppressTransaction: true);
            migrationBuilder.Sql("DROP FULLTEXT CATALOG PostsCatalog;", suppressTransaction: true);
        }
    }
}
