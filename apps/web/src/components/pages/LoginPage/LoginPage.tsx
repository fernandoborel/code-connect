import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { login, setToken, toApiError } from '../../../api'
import { useSession } from '../../../session'
import { AuthFooterLink } from '../../molecules/AuthFooterLink'
import { SocialLogin } from '../../molecules/SocialLogin'
import { LoginForm } from '../../organisms/LoginForm'
import type { LoginFormErrors, LoginFormValues } from '../../organisms/LoginForm'
import { AuthLayout } from '../../templates/AuthLayout'
import { responsiveBanner } from '../banners'
import { redirectTarget } from '../redirectTarget'
import { socialProviders } from '../socialProviders'

const banner = responsiveBanner(
  'banner-login',
  'Pessoa sorrindo enquanto programa em um ambiente com telas de código',
  '51% 70%',
)

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const session = useSession()
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>()

  async function handleLogin({ email, password, remember }: LoginFormValues) {
    setSubmitting(true)
    setServerError(undefined)
    setFieldErrors(undefined)
    try {
      const { accessToken } = await login({ email, password })
      setToken(accessToken, remember)
      session.refresh()
      navigate(redirectTarget(location.state), { replace: true })
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.fieldErrors) setFieldErrors(apiError.fieldErrors)
      else setServerError(apiError.detail ?? apiError.title)
      setSubmitting(false)
    }
  }

  // TODO: iniciar o fluxo OAuth do provedor.
  function handleSocialLogin(providerId: string) {
    console.info('social login', providerId)
  }

  return (
    <>
      <title>Login | Code Connect</title>
      <meta
        name="description"
        content="Entre na sua conta do Code Connect com email, Github ou Gmail."
      />
      <AuthLayout
        banner={banner}
        title="Login"
        subtitle="Boas-vindas! Faça seu login."
        footer={
          <>
            <SocialLogin providers={socialProviders} onSelect={handleSocialLogin} />
            <AuthFooterLink
              text="Ainda não tem conta?"
              linkLabel="Crie seu cadastro!"
              to="/cadastro"
              icon="clipboard"
            />
          </>
        }
      >
        <LoginForm
          onSubmit={handleLogin}
          submitting={submitting}
          serverError={serverError}
          fieldErrors={fieldErrors}
        />
      </AuthLayout>
    </>
  )
}
