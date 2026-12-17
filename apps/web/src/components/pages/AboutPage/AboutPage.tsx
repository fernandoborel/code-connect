import { BackgroundSymbol } from '../../atoms/BackgroundSymbol'
import { ResponsiveImage } from '../../atoms/ResponsiveImage'
import type { ResponsiveImageSource } from '../../atoms/ResponsiveImage'
import { AppLayout } from '../../templates/AppLayout'
import { useSession } from '../../../session'

/** Larguras geradas por `pnpm web images` (scripts/optimize-images.mjs) — mantenha em sincronia. */
const WIDTHS = [640, 1024]

const sources = (name: string): ResponsiveImageSource[] =>
  [
    { ext: 'avif', type: 'image/avif' },
    { ext: 'webp', type: 'image/webp' },
  ].map(({ ext, type }) => ({ type, srcSet: WIDTHS.map((w) => `/${name}-${w}.${ext} ${w}w`).join(', ') }))

const paragraph = 'text-lg/normal text-offwhite md:text-xl/normal'
const sectionTitle = 'text-2xl/normal font-semibold text-muted lg:text-3xl/normal'

/** Página institucional (`/sobre`), pública. Conteúdo estático do frame "Sobre nós" do Figma. */
export function AboutPage() {
  const session = useSession()
  return (
    <>
      <title>Sobre nós | Code Connect</title>
      <meta
        name="description"
        content="Conheça o Code Connect, a comunidade onde desenvolvedores se conectam, aprendem e colaboram."
      />
      <AppLayout authenticated={session.authenticated} onLogout={session.logout} activeItem="sobre">
        <article className="flex flex-col gap-10 md:gap-14 lg:pb-20">
          {/* Recorte do Figma: imagem quadrada cobrindo a faixa, deslocada ~40% para baixo. */}
          <ResponsiveImage
            src="/sobre-hero.png"
            alt=""
            width={1024}
            height={1024}
            sources={sources('sobre-hero')}
            sizes="(min-width: 1024px) 996px, 100vw"
            priority
            className="h-[200px] w-full md:h-[300px] lg:h-[397px]"
            imageClassName="inset-0 size-full object-[50%_39.5%]"
          />

          <header className="flex flex-col gap-4 text-center font-medium">
            <h1 className="text-3xl/tight text-primary lg:text-5xl/tight">Bem-Vindo ao CodeConnect!</h1>
            <p className="text-2xl/tight text-muted lg:text-4xl/tight">Onde a comunidade e o código se unem!</p>
          </header>

          <p className={paragraph}>
            No coração da revolução digital está a colaboração. CodeConnect nasceu da visão de criar um espaço onde
            desenvolvedores, programadores e entusiastas da tecnologia podem se conectar, aprender e colaborar de
            maneira inigualável. Somos uma comunidade global apaixonada por código e estamos comprometidos em oferecer
            um ambiente inclusivo e inspirador para todos os níveis de habilidade.
          </p>

          <section aria-labelledby="sobre-missao" className="flex flex-col gap-10 md:flex-row md:gap-14">
            <div className="flex flex-1 flex-col gap-6">
              <h2 id="sobre-missao" className={sectionTitle}>
                Nossa Missão
              </h2>
              <p className={paragraph}>
                Na CodeConnect, acreditamos que a colaboração é a essência da inovação. Nossa missão é fornecer uma
                plataforma onde as mentes criativas podem se unir, compartilhar conhecimento, e desenvolver projetos
                extraordinários. Quer você seja um novato ansioso para aprender ou um veterano experiente, você
                encontrará aqui um lar para suas aspirações tecnológicas.
              </p>
            </div>
            {/* Recorte do Figma: imagem ampliada (145%) e centrada no rosto/tela. */}
            <ResponsiveImage
              src="/sobre-missao.png"
              alt=""
              width={1024}
              height={1024}
              sources={sources('sobre-missao')}
              sizes="(min-width: 1024px) 681px, 145vw"
              className="h-[368px] w-full md:w-auto md:flex-1"
              imageClassName="left-[-22.52%] top-[-36.45%] h-[185.05%] w-[145.05%]"
            />
          </section>

          <section aria-labelledby="sobre-junte-se" className="flex flex-col gap-6">
            <h2 id="sobre-junte-se" className={sectionTitle}>
              Junte-se a Nós!
            </h2>
            <p className={paragraph}>
              Estamos animados para ter você conosco nesta jornada empolgante. Junte-se à nossa comunidade vibrante e
              descubra o poder da colaboração no mundo do código.
            </p>
          </section>

          <div className="flex items-center gap-6 md:gap-8">
            <BackgroundSymbol tone="highlight" className="relative h-[87px] w-[75.18px] shrink-0" />
            <p className="text-xl/normal text-input lg:text-3xl/normal">
              Juntos, vamos transformar ideias em inovações e moldar o futuro digital.
            </p>
          </div>
        </article>
      </AppLayout>
    </>
  )
}
