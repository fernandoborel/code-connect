import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../atoms/Button'
import { Checkbox } from '../../atoms/Checkbox'
import { Icon } from '../../atoms/Icon'
import { FormField } from '../../molecules/FormField'

export interface RegisterFormValues {
  name: string
  email: string
  password: string
  remember: boolean
}

export type RegisterFormField = 'name' | 'email' | 'password'

export type RegisterFormErrors = Partial<Record<RegisterFormField, string>>

export interface RegisterFormProps {
  onSubmit: (values: RegisterFormValues) => void | Promise<void>
  /** Desabilita o envio enquanto a requisição está em andamento. */
  submitting?: boolean
  /** Erro geral vindo do servidor. */
  serverError?: string
  /** Erros por campo vindos do servidor; os erros de validação local têm prioridade. */
  fieldErrors?: RegisterFormErrors
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

function validate({ name, email, password }: RegisterFormValues): RegisterFormErrors {
  const errors: RegisterFormErrors = {}
  if (!name.trim()) errors.name = 'Informe seu nome.'
  if (!email.trim()) errors.email = 'Informe seu email.'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Informe um email válido.'
  if (!password) errors.password = 'Informe uma senha.'
  else if (password.length < MIN_PASSWORD_LENGTH)
    errors.password = `A senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres.`
  return errors
}

export function RegisterForm({
  onSubmit,
  submitting = false,
  serverError,
  fieldErrors,
}: RegisterFormProps) {
  const [values, setValues] = useState<RegisterFormValues>({
    name: '',
    email: '',
    password: '',
    remember: false,
  })
  const [errors, setErrors] = useState<RegisterFormErrors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      void onSubmit({ ...values, name: values.name.trim(), email: values.email.trim() })
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={submitting} className="flex flex-col gap-4">
      <FormField
        label="Nome"
        name="name"
        autoComplete="name"
        placeholder="Nome completo"
        value={values.name}
        error={errors.name ?? fieldErrors?.name}
        onChange={(event) => setValues((v) => ({ ...v, name: event.target.value }))}
      />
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
          autoComplete="new-password"
          placeholder="******"
          value={values.password}
          error={errors.password ?? fieldErrors?.password}
          onChange={(event) => setValues((v) => ({ ...v, password: event.target.value }))}
        />
        <Checkbox
          label="Lembrar-me"
          name="remember"
          checked={values.remember}
          onChange={(event) => setValues((v) => ({ ...v, remember: event.target.checked }))}
        />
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
        {submitting ? 'Cadastrando…' : 'Cadastrar'}
      </Button>
    </form>
  )
}
