/**
 * Умный поиск для RU/EN аудитории:
 * - понимает «ё = е»
 * - исправляет неверную раскладку клавиатуры («лф-ь» -> «ka-m», «мсс» -> «vss», «ь4» -> «m4», «cr» -> «ск»)
 * - игнорирует дефисы/пробелы при «слитном» поиске («ka m» -> «ka-m»)
 */

const RU_TO_EN: Record<string, string> = {
  й: 'q', ц: 'w', у: 'e', к: 'r', е: 't', н: 'y', г: 'u', ш: 'i', щ: 'o', з: 'p', х: '[', ъ: ']',
  ф: 'a', ы: 's', в: 'd', а: 'f', п: 'g', р: 'h', о: 'j', л: 'k', д: 'l', ж: ';', э: "'",
  я: 'z', ч: 'x', с: 'c', м: 'v', и: 'b', т: 'n', ь: 'm', б: ',', ю: '.',
}

const EN_TO_RU: Record<string, string> = Object.fromEntries(
  Object.entries(RU_TO_EN).map(([ru, en]) => [en, ru])
)

export function normalizeText(str: string): string {
  return str.toLowerCase().replace(/ё/g, 'е').trim()
}

export function compactText(str: string): string {
  return normalizeText(str).replace(/[\s\-_./×хx]+/g, '')
}

function swapLayout(str: string, map: Record<string, string>): string {
  let out = ''
  for (const ch of str) {
    out += map[ch] ?? ch
  }
  return out
}

export function getQueryVariants(rawQuery: string): string[] {
  const norm = normalizeText(rawQuery)
  if (!norm) return []
  const variants = new Set<string>([norm, compactText(norm)])

  const toEn = swapLayout(norm, RU_TO_EN)
  if (toEn !== norm) {
    variants.add(toEn)
    variants.add(compactText(toEn))
  }

  const toRu = swapLayout(norm, EN_TO_RU)
  if (toRu !== norm) {
    variants.add(toRu)
    variants.add(compactText(toRu))
  }

  return [...variants].filter(Boolean)
}

export function smartMatch(queryVariants: string[], ...fields: (string | string[] | undefined | null)[]): boolean {
  if (queryVariants.length === 0) return true

  const haystackParts: string[] = []
  for (const f of fields) {
    if (!f) continue
    if (Array.isArray(f)) {
      for (const item of f) haystackParts.push(item)
    } else {
      haystackParts.push(f)
    }
  }
  if (haystackParts.length === 0) return false

  const normHay = normalizeText(haystackParts.join(' '))
  const compactHay = compactText(haystackParts.join(' '))

  for (const q of queryVariants) {
    if (normHay.includes(q) || (q.length >= 2 && compactHay.includes(q))) {
      return true
    }
  }
  return false
}
