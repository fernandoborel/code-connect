using Api.Posts;
using Api.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Api.Data;

/// <summary>
/// Popula o banco de desenvolvimento com usuários, posts, tags, curtidas e comentários de exemplo.
/// Roda na subida só em Development com <c>Seed:Enabled = true</c> e é idempotente: posts, curtidas e comentários
/// só são criados se ainda não houver posts; perfis (bio/foto) e compartilhamentos são completados em bancos já populados.
/// Todos os usuários do seed usam a senha <see cref="Password"/>.
/// </summary>
public sealed class DevDataSeeder(
    AppDbContext db,
    IPasswordHasher<User> passwordHasher,
    TimeProvider timeProvider,
    ILogger<DevDataSeeder> logger)
{
    public const string Password = "segredo123";

    private static readonly (string Name, string Email, string Handle, string Bio, string? AvatarUrl)[] SeedUsers =
    [
        ("Julio", "julio@codeconnect.dev", "julio",
            "Dev front-end há 8 anos, apaixonado por interfaces acessíveis e por compartilhar o que aprendo. " +
            "Aqui você encontra meus experimentos com React, CSS e design systems.",
            "/media/seed/avatar-julio.png"),
        ("Marcia", "marcia@codeconnect.dev", "marcia",
            "Designer de produto que aprendeu a programar. Gosto de protótipos rápidos e de cores ousadas.", null),
        ("Gabriel Luz", "gabriel.luz@codeconnect.dev", "gabriel_luz",
            "Back-end em .NET e SQL Server. Sempre de olho em performance e em boas APIs REST.", null),
        ("Marcela Lins", "marcela.lins@codeconnect.dev", "marcela.lins",
            "Estudante de desenvolvimento web, aprendendo em público um projeto por vez.", null),
        ("Ana Souza", "ana.souza@codeconnect.dev", "ana.souza",
            "Especialista em acessibilidade digital: leitores de tela, teclado e contraste.", null),
        ("Rafael Costa", "rafael.costa@codeconnect.dev", "rafael.costa",
            "Full-stack e entusiasta de testes automatizados.", null),
    ];

    private static readonly string[] Thumbnails =
    [
        "/media/seed/post-1.png",
        "/media/seed/post-2.jpg",
        "/media/seed/post-3.jpg",
        "/media/seed/post-4.jpg",
        "/media/seed/post-5.jpg",
        "/media/seed/post-6.jpg",
    ];

    /// <summary>URL que não existe: exercita o placeholder do front quando a imagem falha ao carregar.</summary>
    private const string BrokenThumbnail = "/media/seed/imagem-removida.png";

    private static readonly string[] Snippets =
    [
        """
        const pluckDeep = key => obj => key.split('.').reduce((accum, key) => accum[key], obj)

        const compose = (...fns) => res => fns.reduce((accum, next) => next(accum), res)

        const unfold = (f, seed) => {
          const go = (f, seed, acc) => {
            const res = f(seed)
            return res ? go(f, res[1], acc.concat([res[0]])) : acc
          }
          return go(f, seed, [])
        }
        """,
        """
        export function useDebounce<T>(value: T, delay = 300) {
          const [debounced, setDebounced] = useState(value)
          useEffect(() => {
            const id = setTimeout(() => setDebounced(value), delay)
            return () => clearTimeout(id)
          }, [value, delay])
          return debounced
        }
        """,
        """
        .card {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 1.5rem;
        }

        .card:focus-visible {
          outline: 2px solid var(--color-primary);
        }
        """,
        """
        app.MapGet("/api/v1/posts/{id:guid}", async (Guid id, AppDbContext db) =>
            await db.Posts.FindAsync(id) is { } post
                ? Results.Ok(post)
                : Results.NotFound());
        """,
        """
        <button type="button" aria-pressed="false" aria-label="Curtir">
          <svg aria-hidden="true" focusable="false"><use href="#icon-code" /></svg>
          <span>12</span>
        </button>
        """,
        """
        SELECT TOP (10) Title, LikesCount
        FROM Posts
        WHERE CONTAINS((Title, Description), '"react*"')
        ORDER BY LikesCount DESC;
        """,
    ];

    private static readonly (string Title, string Description, string[] Tags)[] SeedPosts =
    [
        ("Dashboard de login com glassmorphism", "Tela de login com cartões translúcidos, gradiente suave e validação em tempo real. Tudo responsivo e acessível via teclado.", ["React", "Front-end", "CSS"]),
        ("Kit de componentes para upload", "Componentes de upload de foto, notificações e botões circulares inspirados em interfaces de produtividade.", ["React", "UI Design"]),
        ("Botões neumórficos para player", "Coleção de botões com efeito neumórfico para um player de música: play, pausa, repetir e configurações.", ["CSS", "UI Design"]),
        ("App de delivery com cupons", "Protótipo mobile de delivery com tela de boas-vindas, cupons de desconto e listagem de serviços.", ["Mobile", "Front-end"]),
        ("Equalizador animado com Canvas", "Visualizador de áudio com barras animadas, sliders e controle de volume desenhados em Canvas.", ["JavaScript", "Front-end"]),
        ("Painel de configurações com toggles", "Painel claro com toggles, sliders e calendário, pensado para leitores de tela e navegação por teclado.", ["Acessibilidade", "React"]),
        ("Hook de debounce em TypeScript", "Um hook genérico e tipado para atrasar buscas enquanto a pessoa digita, com limpeza correta do timer.", ["React", "TypeScript"]),
        ("Grid responsivo sem media queries", "Como usar auto-fill e minmax para criar grids que se adaptam a qualquer largura de tela.", ["CSS", "Front-end"]),
        ("Minimal APIs no .NET 10", "Organizando endpoints por recurso com MapGroup, TypedResults e Problem Details no ASP.NET Core.", [".NET", "Back-end"]),
        ("Botão de curtir acessível", "aria-pressed, rótulos claros e foco visível: o que um botão de curtir precisa para funcionar com leitor de tela.", ["Acessibilidade", "HTML"]),
        ("Busca full-text no SQL Server", "Criando catálogo e índice full-text, e usando CONTAINS com prefixo para buscar posts.", ["SQL", "Back-end"]),
        ("Composição de funções em JavaScript", "compose, pipe e unfold: utilitários funcionais que deixam o código mais declarativo.", ["JavaScript"]),
        ("Formulário de cadastro com validação", "Validação no cliente e no servidor, com mensagens de erro associadas aos campos via aria-describedby.", ["React", "Acessibilidade"]),
        ("Tema escuro com tokens de design", "Centralizando cores e fontes em tokens do Tailwind v4 para manter a consistência do design system.", ["CSS", "UI Design"]),
        ("Paginação com React Router", "Mantendo busca, filtros e página na URL para que os links possam ser compartilhados.", ["React", "Front-end"]),
        ("JWT no ASP.NET Core", "Emitindo e validando tokens com JwtBearer, claims mínimas e chave de assinatura fora do código.", [".NET", "Segurança"]),
        ("Animações com prefers-reduced-motion", "Animações bonitas que respeitam quem pediu menos movimento no sistema operacional.", ["CSS", "Acessibilidade"]),
        ("Testes de componentes com Vitest", "Testando renderização e interações com React Testing Library e user-event.", ["React", "Testes"]),
        ("Cards de produto com skeleton", "Placeholders de carregamento que evitam layout shift enquanto as imagens chegam.", ["Front-end", "UI Design"]),
        ("Migrations com EF Core", "Gerando e aplicando migrations, e quando usar SQL puro (como em índices full-text).", [".NET", "SQL"]),
        ("Menu responsivo sidebar + bottom bar", "Uma mesma navegação que vira barra lateral no desktop e barra inferior no celular.", ["CSS", "Mobile"]),
        ("Upload de imagens com validação", "Checando o tipo real do arquivo pelos magic bytes, e não só pela extensão.", ["Back-end", "Segurança"]),
        ("Gráficos de progresso circulares", "Indicadores de progresso em SVG com stroke-dasharray e texto acessível.", ["JavaScript", "UI Design"]),
        ("Calendário acessível em React", "Navegação por setas, foco gerenciado e anúncios para leitores de tela num seletor de datas.", ["React", "Acessibilidade"]),
    ];

    private static readonly (string Body, string[] Replies)[] SeedComments =
    [
        ("Achei muito bom seu código, @julio, parabéns!", []),
        ("Quanto tempo você levou para finalizar esse projeto?", ["Até que foi rápido, uns 3 dias!"]),
        ("Espero chegar um dia nesse nível! Muito bom!", [
            "Poxa, obrigado Marcela, tenho certeza que você vai mandar muito bem, se precisar de ajuda é só entrar em contato!",
            "Oba! Vou mandar uma mensagem!",
        ]),
        ("Que paleta de cores incrível!", []),
        ("Dá para usar isso com Tailwind?", ["Dá sim, é só trocar as classes pelos tokens do tema."]),
    ];

    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        var now = timeProvider.GetUtcNow();
        if (await db.Posts.AnyAsync(cancellationToken))
        {
            // Bancos criados antes do perfil: completa bio, foto e compartilhamentos.
            await EnsureProfilesAsync(cancellationToken);
            await EnsureSharesAsync(cancellationToken);
            return;
        }

        var random = new Random(2026);

        var users = await EnsureUsersAsync(now, cancellationToken);

        var tags = SeedPosts
            .SelectMany(p => p.Tags)
            .Distinct()
            .ToDictionary(name => name, name => new Tag { Id = Guid.NewGuid(), Name = name, NormalizedName = Tag.Normalize(name) });

        var posts = new List<Post>();
        var likes = new List<PostLike>();
        var comments = new List<Comment>();

        for (var i = 0; i < SeedPosts.Length; i++)
        {
            var (title, description, postTags) = SeedPosts[i];
            var createdAt = now.AddHours(-(i * 9) - random.Next(0, 6));

            // ~1/3 dos posts sem imagem e dois com URL quebrada, para exercitar o placeholder.
            string? thumbnail = i switch
            {
                4 or 15 => BrokenThumbnail,
                _ when i % 3 == 2 => null,
                _ => Thumbnails[i % Thumbnails.Length],
            };

            var post = new Post
            {
                Id = Guid.NewGuid(),
                AuthorId = users[i % users.Count].Id,
                Title = title,
                Description = description,
                Code = Snippets[i % Snippets.Length],
                ThumbnailUrl = thumbnail,
                CreatedAt = createdAt,
                Tags = postTags.Select(name => tags[name]).ToList(),
            };

            var likers = users.OrderBy(_ => random.Next()).Take(random.Next(0, users.Count + 1)).ToList();
            likes.AddRange(likers.Select(u => new PostLike
            {
                PostId = post.Id,
                UserId = u.Id,
                CreatedAt = createdAt.AddMinutes(random.Next(1, 600)),
            }));
            post.LikesCount = likers.Count;

            var postComments = BuildComments(post, users, random);
            comments.AddRange(postComments);
            post.CommentsCount = postComments.Count;

            posts.Add(post);
        }

        db.Posts.AddRange(posts);
        db.PostLikes.AddRange(likes);
        db.Comments.AddRange(comments);
        await db.SaveChangesAsync(cancellationToken);
        await EnsureSharesAsync(cancellationToken);

        logger.LogInformation(
            "Seed de desenvolvimento: {Users} usuários (senha {Password}), {Posts} posts, {Comments} comentários.",
            users.Count, Password, posts.Count, comments.Count);
    }

    private async Task<List<User>> EnsureUsersAsync(DateTimeOffset now, CancellationToken cancellationToken)
    {
        var emails = SeedUsers.Select(u => User.NormalizeEmail(u.Email)).ToArray();
        var existing = await db.Users.Where(u => emails.Contains(u.NormalizedEmail)).ToListAsync(cancellationToken);

        var users = new List<User>();
        foreach (var (name, email, handle, bio, avatarUrl) in SeedUsers)
        {
            var user = existing.FirstOrDefault(u => u.NormalizedEmail == User.NormalizeEmail(email));
            if (user is null)
            {
                user = new User
                {
                    Id = Guid.NewGuid(),
                    Name = name,
                    Email = email,
                    NormalizedEmail = User.NormalizeEmail(email),
                    Handle = handle,
                    Bio = bio,
                    AvatarUrl = avatarUrl,
                    CreatedAt = now.AddDays(-30),
                };
                user.PasswordHash = passwordHasher.HashPassword(user, Password);
                db.Users.Add(user);
            }

            users.Add(user);
        }

        return users;
    }

    /// <summary>Preenche bio e foto dos usuários do seed que ainda não têm bio (o handle vem da migration).</summary>
    private async Task EnsureProfilesAsync(CancellationToken cancellationToken)
    {
        var emails = SeedUsers.Select(u => User.NormalizeEmail(u.Email)).ToArray();
        var users = await db.Users
            .Where(u => emails.Contains(u.NormalizedEmail) && u.Bio == null)
            .ToListAsync(cancellationToken);
        foreach (var user in users)
        {
            var seed = SeedUsers.First(s => User.NormalizeEmail(s.Email) == user.NormalizedEmail);
            user.Bio = seed.Bio;
            user.AvatarUrl ??= seed.AvatarUrl;
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Compartilhamentos de exemplo (aba "Compartilhados" do perfil), só se a tabela estiver vazia.</summary>
    private async Task EnsureSharesAsync(CancellationToken cancellationToken)
    {
        if (await db.PostShares.AnyAsync(cancellationToken))
        {
            return;
        }

        var random = new Random(2027);
        var userIds = await db.Users.OrderBy(u => u.CreatedAt).ThenBy(u => u.Id).Select(u => u.Id).ToListAsync(cancellationToken);
        var posts = await db.Posts.OrderBy(p => p.CreatedAt).ThenBy(p => p.Id).ToListAsync(cancellationToken);
        var shares = new List<PostShare>();
        foreach (var post in posts)
        {
            var sharers = userIds
                .Where(id => id != post.AuthorId)
                .OrderBy(_ => random.Next())
                .Take(random.Next(0, 4))
                .ToList();
            shares.AddRange(sharers.Select(id => new PostShare
            {
                PostId = post.Id,
                UserId = id,
                CreatedAt = post.CreatedAt.AddMinutes(random.Next(60, 900)),
            }));
            post.SharesCount = sharers.Count;
        }

        db.PostShares.AddRange(shares);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static List<Comment> BuildComments(Post post, List<User> users, Random random)
    {
        var comments = new List<Comment>();
        var count = random.Next(0, SeedComments.Length + 1);
        for (var c = 0; c < count; c++)
        {
            var (body, replies) = SeedComments[c];
            var createdAt = post.CreatedAt.AddMinutes(30 + c * 45);
            var root = new Comment
            {
                Id = Guid.NewGuid(),
                PostId = post.Id,
                AuthorId = users[(c + 1) % users.Count].Id,
                Body = body,
                CreatedAt = createdAt,
            };
            comments.Add(root);

            for (var r = 0; r < replies.Length; r++)
            {
                comments.Add(new Comment
                {
                    Id = Guid.NewGuid(),
                    PostId = post.Id,
                    // Alterna entre o autor do post e quem comentou, como na conversa do Figma.
                    AuthorId = r % 2 == 0 ? post.AuthorId : root.AuthorId,
                    ParentId = root.Id,
                    Body = replies[r],
                    CreatedAt = createdAt.AddMinutes(10 * (r + 1)),
                });
            }
        }

        return comments;
    }
}
