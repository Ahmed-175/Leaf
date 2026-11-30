import DOMPurify from 'dompurify'

const ALLOWED_TAGS = [
  'p',
  'div',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'code',
  'pre',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'blockquote',
  'hr'
]

export function sanitizeNote(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: [],
    FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'img', 'a'],
    KEEP_CONTENT: true
  })
}

export function noteText(html: string): string {
  if (!html) return ''
  const document = new DOMParser().parseFromString(sanitizeNote(html), 'text/html')
  return (document.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}

export function isNoteEmpty(html: string): boolean {
  return noteText(html).length === 0
}

export function noteSnippet(html: string, maxLength = 180): string {
  const text = noteText(html)
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength).trimEnd()}…`
}
