import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../atoms/Button'
import { Checkbox } from '../../atoms/Checkbox'
import { Icon } from '../../atoms/Icon'
import { TextLink } from '../../atoms/TextLink'
import { FormField } from '../../molecules/FormField'

export interface LoginFormValues {
  email: string
  password: string
  remember: boolean
}

export type LoginFormField = 'email' | 'password'

export type LoginFormErrors = Partial<Record<LoginFormField, string>>

export interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => void | Promise<void>
  forgotPasswordHref?: string
  /** Desabilita o envio enquanto a requisição está em andamento. */
  submitting?: boolean
  /** Erro geral vindo do servidor (ex.: credenciais inválidas). */
  serverError?: string
  /** Erros por campo vindos do servidor; os erros de validação local têm prioridade. */
  fieldErrors?: LoginFormErrors
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate({ email, password }: LoginFormValues): LoginFormErrors {
  const errors: LoginFormErrors = {}
  if (!email.trim()) errors.email = 'Informe seu email.'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Informe um email válido.'
  if (!password) errors.password = 'Informe sua senha.'
  return errors
}

export function LoginForm({
  onSubmit,
  forgotPasswordHref = '/recuperar-senha',
  submitting = false,
  serverError,
  fieldErrors,
}: LoginFormProps) {
  const [values, setValues] = useState<LoginFormValues>({
    email: '',
    password: '',
    remember: false,
  })
  const [errors, setErrors] = useState<LoginFormErrors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      void onSubmit({ ...values, email: values.email.trim() })
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={submitting} className="flex flex-col gap-4">
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="Digite seu email"
        value={values.email}
        error={errors.email ?? fieldErrors?.email}
        onChange={(event) => setValues((v) => ({ ...v, email: event.target.value }))}
      />
      <div className="flex flex-col gap-2">
        <FormField
          label="Senha"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="******"
          value={values.password}
          error={errors.password ?? fieldErrors?.password}
          onChange={(event) => setValues((v) => ({ ...v, password: event.target.value }))}
        />
        <div className="flex items-center justify-between gap-4">
          <Checkbox
            label="Lembrar-me"
            name="remember"
            checked={values.remember}
            onChange={(event) => setValues((v) => ({ ...v, remember: event.target.checked }))}
          />
          <TextLink href={forgotPasswordHref}>Esqueci a senha</TextLink>
        </div>
      </div>
      {serverError && (
        <p role="alert" className="text-sm text-danger">
          {serverError}
        </p>
      )}
      <Button
        type="submit"
        className="mt-4"
        disabled={submitting}
        icon={<Icon name="arrow-right" size={20} />}
      >
        {submitting ? 'Entrando…' : 'Login'}
      </Button>
    </form>
  )
}
