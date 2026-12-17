import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'

/**
 * Varredura de acessibilidade WCAG 2.2 nível AA em navegador real.
 *
 * - axe-core com todas as regras A/AA (inclui contraste 1.4.3/1.4.11 e tamanho de alvo 2.5.8);
 * - verificações extras que o axe não faz: teclado (2.1.1/2.1.2), foco visível (2.4.7),
 *   reflow (1.4.10), espaçamento de texto (1.4.12) e título da página (2.4.2).
 */

const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa']

const pages = [
  { name: 'Login', path: '/login', submit: 'Login' },
  { name: 'Cadastro', path: '/cadastro', submit: 'Cadastrar' },
]

async function scan(page: Page, testInfo: TestInfo) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_AA_TAGS).analyze()
  await testInfo.attach('axe-results.json', {
    body: JSON.stringify(results.violations, null, 2),
    contentType: 'application/json',
  })
  return results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    criteria: v.tags.filter((tag) => /^wcag\d{3,}$/.test(tag)),
    help: v.help,
    nodes: v.nodes.map((node) => ({ target: node.target.join(' '), summary: node.failureSummary })),
  }))
}

/** Percorre a página com Tab e devolve os elementos focados, na ordem. */
async function tabThrough(page: Page) {
  const total = await page.locator('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').count()
  const visited: Array<{ id: string; label: string; focusedStyle: string }> = []
  for (let i = 0; i < total + 1; i++) {
    await page.keyboard.press('Tab')
    const info = await page.evaluate((index) => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      if (!el.dataset.a11yId) el.dataset.a11yId = String(index)
      const s = getComputedStyle(el)
      return {
        id: el.dataset.a11yId,
        label: el.getAttribute('aria-label') || el.textContent?.trim() || el.getAttribute('name') || el.tagName,
        focusedStyle: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} | ${s.boxShadow} | ${s.borderColor} | ${s.backgroundColor}`,
      }
    }, i)
    if (!info) continue
    if (visited.some((v) => v.id === info.id)) break
    visited.push(info)
  }
  return visited
}

for (const { name, path, submit } of pages) {
  test.describe(`${name} (${path})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
    })

    test('não tem violações WCAG 2.2 AA (axe) no estado inicial', async ({ page }, testInfo) => {
      expect(await scan(page, testInfo)).toEqual([])
    })

    test('não tem violações WCAG 2.2 AA (axe) com erros de validação', async ({ page }, testInfo) => {
      await page.getByRole('button', { name: submit }).click()
      await expect(page.getByRole('alert').first()).toBeVisible()
      expect(await scan(page, testInfo)).toEqual([])
    })

    test('2.4.2 título da página é único e descritivo', async ({ page }) => {
      const title = await page.title()
      expect(title.trim()).not.toBe('')
      expect(title, `o título "${title}" deveria identificar a página "${name}"`).toContain(name)
    })

    test('2.1.1/2.1.2 todos os controles são alcançáveis por teclado, sem armadilha', async ({ page }) => {
      const expected = await page
        .locator('a[href], button:not([disabled]), input:not([disabled]), select, textarea')
        .filter({ visible: true })
        .count()
      const visited = await tabThrough(page)
      expect(visited.map((v) => v.label)).toHaveLength(expected)
    })

    test('2.4.7 foco visível em todos os elementos focáveis', async ({ page }) => {
      const visited = await tabThrough(page)
      // Remove o foco e compara o estilo de cada elemento sem foco x com foco.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      const withoutFocus = await page.evaluate(() =>
        Object.fromEntries(
          [...document.querySelectorAll<HTMLElement>('[data-a11y-id]')].map((el) => {
            const s = getComputedStyle(el)
            return [
              el.dataset.a11yId,
              `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} | ${s.boxShadow} | ${s.borderColor} | ${s.backgroundColor}`,
            ]
          }),
        ),
      )
      const invisible = visited.filter((v) => v.focusedStyle === withoutFocus[v.id]).map((v) => v.label)
      expect(invisible, 'elementos sem indicador visual de foco').toEqual([])
    })

    test('1.4.10 reflow: sem rolagem horizontal em 320px de largura', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      expect(scrollWidth, 'conteúdo mais largo que a viewport (rolagem horizontal)').toBeLessThanOrEqual(clientWidth)
    })

    test('1.4.12 espaçamento de texto não corta conteúdo', async ({ page }) => {
      await page.addStyleTag({
        content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
                  p { margin-bottom: 2em !important; }`,
      })
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('body *')]
          .filter((el) => {
            const s = getComputedStyle(el)
            const hidesOverflow = [s.overflowX, s.overflowY].some((o) => o === 'hidden' || o === 'clip')
            const hasText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
            return hidesOverflow && hasText && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
          })
          .map((el) => el.textContent?.trim()),
      )
      expect(clipped, 'textos cortados com espaçamento aumentado').toEqual([])
    })
  })
}
