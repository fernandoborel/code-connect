import axe from 'axe-core'
import type { Result, RunOptions } from 'axe-core'
import { expect } from 'vitest'

/** Tags do axe-core que cobrem os critérios de sucesso WCAG nível A e AA (2.0, 2.1 e 2.2). */
export const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa']

const options: RunOptions = {
  runOnly: { type: 'tag', values: WCAG_AA_TAGS },
  rules: {
    // O jsdom não calcula layout nem cores renderizadas: contraste e tamanho de alvo
    // são verificados nos testes do Playwright (e2e/), em um navegador real.
    'color-contrast': { enabled: false },
    'target-size': { enabled: false },
  },
}

/** Formata as violações de forma legível para a saída do teste. */
export function formatViolations(violations: Result[]): string[] {
  return violations.map((violation) => {
    const criteria = violation.tags.filter((tag) => /^wcag\d{3,}$/.test(tag)).join(', ')
    const nodes = violation.nodes.map((node) => `    - ${node.target.join(' ')}`).join('\n')
    return `[${violation.impact}] ${violation.id} (${criteria}): ${violation.help}\n${nodes}\n    ${violation.helpUrl}`
  })
}

/** Roda o axe-core sobre o elemento e falha o teste listando cada violação WCAG A/AA. */
export async function expectNoA11yViolations(element: Element) {
  const results = await axe.run(element, options)
  expect(formatViolations(results.violations)).toEqual([])
}
