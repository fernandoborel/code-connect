import { isAxiosError } from 'axios'

/** Erro da API normalizado a partir do Problem Details (RFC 9457). */
export interface ApiError {
  /** Status HTTP; `0` quando não houve resposta (falha de rede). */
  status: number
  title: string
  detail?: string
  /** Primeira mensagem de cada campo de um ValidationProblem (chaves em camelCase). */
  fieldErrors?: Record<string, string>
}

interface ProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

export const NETWORK_ERROR_MESSAGE = 'Não foi possível conectar ao servidor. Tente novamente.'
export const UNEXPECTED_ERROR_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente.'

export function toApiError(error: unknown): ApiError {
  if (!isAxiosError(error) || !error.response) {
    return { status: 0, title: NETWORK_ERROR_MESSAGE }
  }

  const { status, data } = error.response
  const problem: ProblemDetails = data && typeof data === 'object' ? data : {}
  const apiError: ApiError = {
    status,
    title: problem.title ?? UNEXPECTED_ERROR_MESSAGE,
    detail: problem.detail,
  }

  if (problem.errors) {
    apiError.fieldErrors = Object.fromEntries(
      Object.entries(problem.errors)
        .filter(([, messages]) => messages.length > 0)
        .map(([field, messages]) => [field, messages[0]]),
    )
  }

  return apiError
}
