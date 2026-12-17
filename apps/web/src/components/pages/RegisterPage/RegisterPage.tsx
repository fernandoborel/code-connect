import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { login, registerUser, setToken, toApiError } from '../../../api'
import { useSession } from '../../../session'
import { AuthFooterLink } from '../../molecules/AuthFooterLink'
import { SocialLogin } from '../../molecules/SocialLogin'
import { RegisterForm } from '../../organisms/RegisterForm'
import type { RegisterFormErrors, RegisterFormValues } from '../../organisms/RegisterForm'
import { AuthLayout } from '../../templates/AuthLayout'
import { responsiveBanner } from '../banners'
import { redirectTarget } from '../redirectTarget'
import { socialProviders } from '../socialProviders'

const banner = responsiveBanner(
  'banner-cadastro',
  'Pessoa de óculos diante de um notebook, cercada por telas de código',
  '60% 100%',
)

export function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const session = useSession()
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<RegisterFormErrors>()

  async function handleRegister({ name, email, password, remember }: RegisterFormValues) {
    setSubmitting(true)
    setServerError(undefined)
    setFieldErrors(undefined)
    try {
      await registerUser({ name, email, password })
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 409) setFieldErrors({ email: 'Este email já está cadastrado.' })
      else if (apiError.fieldErrors) setFieldErrors(apiError.fieldErrors)
      else setServerError(apiError.detail ?? apiError.title)
      setSubmitting(false)
      return
    }

    // Conta criada: entra automaticamente com as mesmas credenciais.
    try {
      const { accessToken } = await login({ email, password })
      setToken(accessToken, remember)
      session.refresh()
      navigate(redirectTarget(location.state), { replace: true })
    } catch {
      navigate('/login', { replace: true, state: location.state })
    }
  }

  // TODO: iniciar o fluxo OAuth do provedor.
  function handleSocialLogin(providerId: string) {
    console.info('social login', providerId)
  }

  return (
    <>
      <title>Cadastro | Code Connect</title>
      <meta
        name="description"
        content="Crie sua conta no Code Connect e conecte-se com outras pessoas desenvolvedoras."
      />
      <AuthLayout
        banner={banner}
        title="Cadastro"
        subtitle="Olá! Preencha seus dados."
        footer={
          <>
            <SocialLogin providers={socialProviders} onSelect={handleSocialLogin} />
            <AuthFooterLink
              text="Já tem conta?"
              linkLabel="Faça seu login!"
              to="/login"
              icon="login"
              layout="inline"
            />
          </>
        }
      >
        <RegisterForm
          onSubmit={handleRegister}
          submitting={submitting}
          serverError={serverError}
          fieldErrors={fieldErrors}
        />
      </AuthLayout>
    </>
  )
}
