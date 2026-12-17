using Api.Posts;
using Api.Users;
using Microsoft.EntityFrameworkCore;

namespace Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Post> Posts => Set<Post>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<PostLike> PostLikes => Set<PostLike>();
    public DbSet<PostShare> PostShares => Set<PostShare>();
    public DbSet<Comment> Comments => Set<Comment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(user =>
        {
            user.ToTable("Users");
            user.HasKey(u => u.Id);
            user.Property(u => u.Id).ValueGeneratedNever();
            user.Property(u => u.Name).HasMaxLength(User.NameMaxLength).IsRequired();
            user.Property(u => u.Email).HasMaxLength(256).IsRequired();
            user.Property(u => u.NormalizedEmail).HasMaxLength(256).IsRequired();
            user.Property(u => u.Handle).HasMaxLength(UserHandle.MaxLength).IsRequired();
            user.Property(u => u.Bio).HasMaxLength(User.BioMaxLength);
            user.Property(u => u.AvatarUrl).HasMaxLength(User.AvatarUrlMaxLength);
            user.Property(u => u.PasswordHash).IsRequired();
            user.Property(u => u.CreatedAt).IsRequired();
            user.HasIndex(u => u.NormalizedEmail).IsUnique();
            // O nome do índice é usado por SqlUserRepository para distinguir conflito de handle e de email.
            user.HasIndex(u => u.Handle).IsUnique().HasDatabaseName("IX_Users_Handle");
        });

        modelBuilder.Entity<Post>(post =>
        {
            post.ToTable("Posts");
            // O nome da PK é usado como KEY INDEX do índice full-text (migration AddPostsFullTextIndex).
            post.HasKey(p => p.Id).HasName("PK_Posts");
            post.Property(p => p.Id).ValueGeneratedNever();
            post.Property(p => p.Title).HasMaxLength(Post.TitleMaxLength).IsRequired();
            post.Property(p => p.Description).HasMaxLength(Post.DescriptionMaxLength).IsRequired();
            post.Property(p => p.Code).HasMaxLength(Post.CodeMaxLength);
            post.Property(p => p.ThumbnailUrl).HasMaxLength(Post.ThumbnailUrlMaxLength);
            post.Property(p => p.CreatedAt).IsRequired();

            post.HasOne(p => p.Author)
                .WithMany()
                .HasForeignKey(p => p.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);

            post.HasMany(p => p.Tags)
                .WithMany(t => t.Posts)
                .UsingEntity(
                    "PostTags",
                    r => r.HasOne(typeof(Tag)).WithMany().HasForeignKey("TagId").OnDelete(DeleteBehavior.Cascade),
                    l => l.HasOne(typeof(Post)).WithMany().HasForeignKey("PostId").OnDelete(DeleteBehavior.Cascade),
                    j => j.HasKey("PostId", "TagId"));

            post.HasIndex(p => p.CreatedAt);
            post.HasIndex(p => new { p.LikesCount, p.CreatedAt });
            // Aba "Meus projetos" do perfil.
            post.HasIndex(p => new { p.AuthorId, p.CreatedAt });
        });

        modelBuilder.Entity<Tag>(tag =>
        {
            tag.ToTable("Tags");
            tag.HasKey(t => t.Id);
            tag.Property(t => t.Id).ValueGeneratedNever();
            tag.Property(t => t.Name).HasMaxLength(Tag.NameMaxLength).IsRequired();
            tag.Property(t => t.NormalizedName).HasMaxLength(Tag.NameMaxLength).IsRequired();
            tag.HasIndex(t => t.NormalizedName).IsUnique();
        });

        modelBuilder.Entity<PostLike>(like =>
        {
            like.ToTable("PostLikes");
            like.HasKey(l => new { l.PostId, l.UserId });
            like.HasOne<Post>().WithMany().HasForeignKey(l => l.PostId).OnDelete(DeleteBehavior.Cascade);
            like.HasOne<User>().WithMany().HasForeignKey(l => l.UserId).OnDelete(DeleteBehavior.Restrict);
            // Aba "Aprovados" do perfil.
            like.HasIndex(l => new { l.UserId, l.CreatedAt });
        });

        modelBuilder.Entity<PostShare>(share =>
        {
            share.ToTable("PostShares");
            share.HasKey(s => new { s.PostId, s.UserId });
            share.HasOne<Post>().WithMany().HasForeignKey(s => s.PostId).OnDelete(DeleteBehavior.Cascade);
            share.HasOne<User>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Restrict);
            // Aba "Compartilhados" do perfil.
            share.HasIndex(s => new { s.UserId, s.CreatedAt });
        });

        modelBuilder.Entity<Comment>(comment =>
        {
            comment.ToTable("Comments");
            comment.HasKey(c => c.Id);
            comment.Property(c => c.Id).ValueGeneratedNever();
            comment.Property(c => c.Body).HasMaxLength(Comment.BodyMaxLength).IsRequired();
            comment.Property(c => c.CreatedAt).IsRequired();

            comment.HasOne<Post>().WithMany().HasForeignKey(c => c.PostId).OnDelete(DeleteBehavior.Cascade);
            comment.HasOne(c => c.Author)
                .WithMany()
                .HasForeignKey(c => c.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);
            // Respostas: o SQL Server não aceita cascata em auto-relacionamento (múltiplos caminhos);
            // a exclusão do post já remove todos os comentários.
            comment.HasMany(c => c.Replies)
                .WithOne()
                .HasForeignKey(c => c.ParentId)
                .OnDelete(DeleteBehavior.NoAction);

            comment.HasIndex(c => new { c.PostId, c.ParentId, c.CreatedAt });
        });
    }
}
