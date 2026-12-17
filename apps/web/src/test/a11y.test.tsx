import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, it, vi } from 'vitest'
import { clearToken, getPost, getProfile, listComments, listPosts, listTags, setToken } from '../api'
import { BackgroundSymbol } from '../components/atoms/BackgroundSymbol'
import { Button } from '../components/atoms/Button'
import { Checkbox } from '../components/atoms/Checkbox'
import { Divider } from '../components/atoms/Divider'
import { Avatar } from '../components/atoms/Avatar'
import { Heading } from '../components/atoms/Heading'
import { PostThumbnail } from '../components/atoms/PostThumbnail'
import { Tag } from '../components/atoms/Tag'
import { Textarea } from '../components/atoms/Textarea'
import { Toast } from '../components/atoms/Toast'
import { Icon } from '../components/atoms/Icon'
import { Logo } from '../components/atoms/Logo'
import { SocialButton } from '../components/atoms/SocialButton'
import { TextLink } from '../components/atoms/TextLink'
import { AuthFooterLink } from '../components/molecules/AuthFooterLink'
import { ActionCounter } from '../components/molecules/ActionCounter'
import { AuthorBadge } from '../components/molecules/AuthorBadge'
import { CodeBlock } from '../components/molecules/CodeBlock'
import { CommentForm } from '../components/molecules/CommentForm'
import { CommentItem } from '../components/molecules/CommentItem'
import { FormField } from '../components/molecules/FormField'
import { ImagePicker } from '../components/molecules/ImagePicker'
import { MenuItem } from '../components/molecules/MenuItem'
import { ProfileStats } from '../components/molecules/ProfileStats'
import { SearchBox } from '../components/molecules/SearchBox'
import { Tabs } from '../components/molecules/Tabs'
import { TextareaField } from '../components/molecules/TextareaField'
import { SocialLogin } from '../components/molecules/SocialLogin'
import { AppMenu } from '../components/organisms/AppMenu'
import { CommentSection } from '../components/organisms/CommentSection'
import { FeedFilters } from '../components/organisms/FeedFilters'
import { LoginForm } from '../components/organisms/LoginForm'
import { PostCard } from '../components/organisms/PostCard'
import { PostForm } from '../components/organisms/PostForm'
import { ProfileForm } from '../components/organisms/ProfileForm'
import { ProfileHeader } from '../components/organisms/ProfileHeader'
import { RegisterForm } from '../components/organisms/RegisterForm'
import { AboutPage } from '../components/pages/AboutPage'
import { FeedPage } from '../components/pages/FeedPage'
import { NewPostPage } from '../components/pages/NewPostPage'
import { PostDetailsPage } from '../components/pages/PostDetailsPage'
import { EditProfilePage } from '../components/pages/EditProfilePage'
import { ProfilePage } from '../components/pages/ProfilePage'
import { makeComment, makePost, makeProfile, makeSummary, makeUser, page } from '../components/pages/testData'
import { SessionContext } from '../session/SessionContext'
import { LoginPage } from '../components/pages/LoginPage'
import { RegisterPage } from '../components/pages/RegisterPage'
import { socialProviders } from '../components/pages/socialProviders'
import { AppLayout } from '../components/templates/AppLayout'
import { AuthLayout } from '../components/templates/AuthLayout'
import { expectNoA11yViolations } from './axe'

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getCurrentUser: vi.fn(),
  listPosts: vi.fn(),
  listTags: vi.fn(),
  getPost: vi.fn(),
  listComments: vi.fn(),
  getProfile: vi.fn(),
}))

/**
 * Varredura automatizada de acessibilidade (WCAG 2.2 níveis A e AA) com axe-core,
 * componente a componente e em seus estados relevantes (ex.: com erro de validação).
 *
 * Limitações do jsdom: contraste de cor, tamanho de alvo, reflow e foco visível
 * são cobertos pelos testes do Playwright em `e2e/`.
 */

const noop = () => {}

function renderWithRouter(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

const cases: Array<[string, () => ReactElement]> = [
  ['atoms/BackgroundSymbol', () => <BackgroundSymbol />],
  ['atoms/Button', () => <Button icon={<Icon name="arrow-right" />}>Login</Button>],
  ['atoms/Button (disabled)', () => <Button disabled>Login</Button>],
  ['atoms/Checkbox', () => <Checkbox label="Lembrar-me" />],
  ['atoms/Checkbox (checked)', () => <Checkbox label="Lembrar-me" defaultChecked />],
  ['atoms/Divider', () => <Divider />],
  ['atoms/Divider (com label)', () => <Divider label="ou entre com outras contas" />],
  ['atoms/Heading (h1)', () => <Heading>Login</Heading>],
  ['atoms/Heading (h2)', () => <Heading level={2}>Boas-vindas!</Heading>],
  ['atoms/Logo', () => <Logo />],
  ['atoms/SocialButton', () => <SocialButton {...socialProviders[0]} />],
  ['atoms/TextLink (underline)', () => <TextLink href="/recuperar-senha">Esqueci a senha</TextLink>],
  [
    'atoms/TextLink (primary, rota interna)',
    () => (
      <TextLink to="/cadastro" variant="primary" icon={<Icon name="clipboard" />}>
        Crie seu cadastro!
      </TextLink>
    ),
  ],
  ['molecules/FormField', () => <FormField label="Nome" name="name" />],
  ['molecules/FormField (com erro)', () => <FormField label="Nome" name="name" error="Informe seu nome." />],
  [
    'molecules/AuthFooterLink (stacked)',
    () => <AuthFooterLink text="Ainda não tem conta?" linkLabel="Crie seu cadastro!" to="/cadastro" icon="clipboard" />,
  ],
  [
    'molecules/AuthFooterLink (inline)',
    () => <AuthFooterLink text="Já tem conta?" linkLabel="Faça seu login!" to="/" icon="login" layout="inline" />,
  ],
  ['molecules/SocialLogin', () => <SocialLogin providers={socialProviders} onSelect={noop} />],
  ['organisms/LoginForm', () => <LoginForm onSubmit={noop} />],
  ['organisms/RegisterForm', () => <RegisterForm onSubmit={noop} />],
  [
    'organisms/LoginForm (erro do servidor, enviando)',
    () => <LoginForm onSubmit={noop} submitting serverError="Email ou senha incorretos." />,
  ],
  [
    'organisms/RegisterForm (erro de campo do servidor)',
    () => <RegisterForm onSubmit={noop} fieldErrors={{ email: 'Este email já está cadastrado.' }} />,
  ],
  [
    'templates/AuthLayout',
    () => (
      <AuthLayout banner={{ src: "/banner-login.png", alt: "Banner", width: 1344, height: 896 }} title="Título" subtitle="Subtítulo" footer={<p>Rodapé</p>}>
        <p>Conteúdo</p>
      </AuthLayout>
    ),
  ],
  ['atoms/Avatar', () => <Avatar name="Julio Silva" />],
  ['atoms/Tag', () => <Tag label="React" />],
  ['atoms/Tag (removível)', () => <Tag label="React" onRemove={noop} />],
  ['atoms/Tag (clicável)', () => <Tag label="React" onClick={noop} />],
  ['atoms/PostThumbnail', () => <PostThumbnail src="/media/seed/post-1.png" alt="Imagem do projeto" />],
  ['atoms/PostThumbnail (placeholder)', () => <PostThumbnail src={null} alt="Imagem do projeto" />],
  ['atoms/Textarea', () => <Textarea aria-label="Descrição" />],
  ['atoms/Toast', () => <Toast message="Link copiado!" />],
  ['molecules/SearchBox', () => <SearchBox value="" onChange={noop} onSubmit={noop} />],
  [
    'molecules/Tabs',
    () => (
      <Tabs
        label="Ordenar posts"
        items={[
          { value: 'recent', label: 'Recentes' },
          { value: 'popular', label: 'Populares' },
        ]}
        value="recent"
        onChange={noop}
      />
    ),
  ],
  ['molecules/TextareaField (com erro)', () => <TextareaField label="Descrição" name="description" error="Descreva." />],
  ['molecules/ActionCounter', () => <ActionCounter icon="code" label="Curtir" count={3} onClick={noop} pressed={false} />],
  ['molecules/AuthorBadge', () => <AuthorBadge name="Julio" handle="julio" />],
  ['molecules/MenuItem', () => <MenuItem icon="feed" label="Feed" to="/" active />],
  ['molecules/MenuItem (desabilitado)', () => <MenuItem icon="info" label="Sobre nós" disabled />],
  ['molecules/CodeBlock', () => <CodeBlock code="const a = 1" />],
  ['molecules/CommentItem', () => <CommentItem author={{ name: 'Marcia', handle: 'marcia' }} body="Achei muito bom!" />],
  ['molecules/CommentForm', () => <CommentForm label="Escreva um comentário" onSubmit={noop} />],
  ['organisms/PostCard (feed, anônimo)', () => <PostCard post={makeSummary()} authenticated={false} onShare={noop} />],
  [
    'organisms/PostCard (detalhes, logado)',
    () => <PostCard post={makePost()} variant="details" authenticated onToggleLike={noop} onShare={noop} />,
  ],
  [
    'organisms/FeedFilters',
    () => (
      <FeedFilters
        query=""
        onQueryChange={noop}
        onQuerySubmit={noop}
        activeTags={['React']}
        suggestedTags={['CSS']}
        onAddTag={noop}
        onRemoveTag={noop}
        onClear={noop}
        sort="recent"
        onSortChange={noop}
      />
    ),
  ],
  [
    'organisms/CommentSection (logado)',
    () => <CommentSection comments={[makeComment({ replies: [makeComment({ id: 'c2', parentId: 'c1' })] })]} authenticated onSubmit={async () => {}} />,
  ],
  ['organisms/CommentSection (anônimo)', () => <CommentSection comments={[]} authenticated={false} onSubmit={async () => {}} />],
  ['organisms/PostForm', () => <PostForm onSubmit={noop} onDiscard={noop} />],
  [
    'molecules/ImagePicker (com erro)',
    () => <ImagePicker value={null} onChange={noop} error="Imagem inválida." renderPreview={() => <p>Sem imagem</p>} />,
  ],
  ['molecules/ProfileStats', () => <ProfileStats postsCount={3} connectionsCount={25} />],
  ['organisms/ProfileHeader (visitante)', () => <ProfileHeader profile={makeProfile()} isOwner={false} />],
  ['organisms/ProfileHeader (dono, sem foto)', () => <ProfileHeader profile={makeProfile({ avatarUrl: null })} isOwner />],
  [
    'organisms/ProfileForm',
    () => (
      <ProfileForm
        initial={{ name: 'Julio', handle: 'julio', bio: null, avatarUrl: '/media/seed/avatar-julio.png' }}
        onSubmit={noop}
        onDiscard={noop}
        fieldErrors={{ handle: 'Este @handle já está em uso.' }}
      />
    ),
  ],
  ['organisms/AppMenu (anônimo)', () => <AppMenu authenticated={false} onLogout={noop} />],
  ['organisms/AppMenu (logado)', () => <AppMenu authenticated onLogout={noop} active="feed" />],
  [
    'templates/AppLayout',
    () => (
      <AppLayout authenticated={false} onLogout={noop}>
        <h1>Conteúdo</h1>
      </AppLayout>
    ),
  ],
  ['pages/AboutPage', () => <AboutPage />],
  ['pages/LoginPage', () => <LoginPage />],
  ['pages/RegisterPage', () => <RegisterPage />],
]

describe('Acessibilidade (WCAG 2.2 AA) — axe-core', () => {
  it.each(cases)('%s não tem violações', async (_name, ui) => {
    const { container } = renderWithRouter(ui())
    await expectNoA11yViolations(container)
  })

  it.each([
    ['organisms/LoginForm', () => <LoginForm onSubmit={noop} />, 'Login'],
    ['organisms/RegisterForm', () => <RegisterForm onSubmit={noop} />, 'Cadastrar'],
  ] as const)('%s com erros de validação não tem violações', async (_name, ui, submitLabel) => {
    const { container } = renderWithRouter(ui())
    await userEvent.click(screen.getByRole('button', { name: new RegExp(submitLabel, 'i') }))
    await expectNoA11yViolations(container)
  })

  afterEach(() => {
    clearToken()
  })

  it('pages/FeedPage não tem violações', async () => {
    vi.mocked(listPosts).mockResolvedValue(page([makeSummary(), makeSummary({ id: 'p2', thumbnailUrl: null })]))
    vi.mocked(listTags).mockResolvedValue(page([{ name: 'React', postCount: 3 }]))
    const { container } = renderWithRouter(<FeedPage />)
    await screen.findAllByRole('heading', { level: 2, name: 'Dashboard com glassmorphism' })
    await expectNoA11yViolations(container)
  })

  it('pages/PostDetailsPage (logado) não tem violações', async () => {
    setToken('jwt', false)
    vi.mocked(getPost).mockResolvedValue(makePost())
    vi.mocked(listComments).mockResolvedValue(page([makeComment()]))
    const { container } = render(
      <MemoryRouter initialEntries={['/posts/p1']}>
        <Routes>
          <Route path="/posts/:postId" element={<PostDetailsPage />} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findByText('Achei muito bom!')
    await expectNoA11yViolations(container)
  })

  it('pages/ProfilePage não tem violações', async () => {
    vi.mocked(getProfile).mockResolvedValue(makeProfile())
    vi.mocked(listPosts).mockResolvedValue(page([makeSummary(), makeSummary({ id: 'p2', thumbnailUrl: null })]))
    const { container } = render(
      <MemoryRouter initialEntries={['/perfil/julio']}>
        <Routes>
          <Route path="/perfil/:handle" element={<ProfilePage />} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findAllByRole('heading', { level: 2, name: 'Dashboard com glassmorphism' })
    await expectNoA11yViolations(container)
  })

  it('pages/EditProfilePage (logado) não tem violações', async () => {
    const { container } = render(
      <SessionContext value={{ authenticated: true, user: makeUser(), refresh: noop, logout: noop }}>
        <MemoryRouter>
          <EditProfilePage />
        </MemoryRouter>
      </SessionContext>,
    )
    await screen.findByRole('form', { name: 'Editar perfil' })
    await expectNoA11yViolations(container)
  })

  it('pages/NewPostPage (logado) não tem violações', async () => {
    setToken('jwt', false)
    const { container } = renderWithRouter(<NewPostPage />)
    await expectNoA11yViolations(container)
  })
})
