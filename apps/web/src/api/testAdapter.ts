import { AxiosError } from 'axios'
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { api } from './client'

export interface FakeResponse {
  status: number
  data?: unknown
}

/**
 * Substitui o adapter HTTP do `api` nos testes: registra cada requisição e responde
 * com `respond(config)`. Status >= 400 é rejeitado como o axios faria.
 */
export function mockApi(respond: (config: InternalAxiosRequestConfig) => FakeResponse) {
  const requests: InternalAxiosRequestConfig[] = []
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config)
    const { status, data } = respond(config)
    const response: AxiosResponse = { status, statusText: '', data, headers: {}, config }
    if (status >= 400) {
      throw new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_REQUEST', config, {}, response)
    }
    return response
  }
  const original = api.defaults.adapter
  api.defaults.adapter = adapter
  return {
    requests,
    restore: () => {
      api.defaults.adapter = original
    },
  }
}

/** Cria um erro do axios com resposta HTTP, como o lançado pelas funções da API. */
export function httpError(status: number, data?: unknown) {
  const config = { headers: {} } as InternalAxiosRequestConfig
  const response: AxiosResponse = { status, statusText: '', data, headers: {}, config }
  return new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_REQUEST', config, {}, response)
}
