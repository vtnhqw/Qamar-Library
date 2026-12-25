import data from './books.json'

export type Book = {
  id: string
  title: string
  author: string
  category: string
  status?: string
  favorite?: boolean
  isbn?: string
  hardcover?: boolean
  heightMm?: number
  widthMm?: number
  thicknessMm?: number
  backCover?: string
  corners?: number[]
  pages?: number
  spineColor?: string
  spine?: string
  spineCrop?: number[]
  cover?: string
  location?: string
  notes?: string
  publisher?: string
}
// Each paper leaf has two pages. Use 0.11 mm stock and allow for both boards and the binding.
export function thickness(b: Book) {
  return (
    b.thicknessMm ?? (b.pages ? Math.round(Math.ceil(b.pages / 2) * 0.11 + (b.hardcover ? 6 : 2)) : undefined)
  )
}
export const books: Book[] = data
export const topics = [...new Set(books.map((b) => b.category))]
export const rows: Book[][] = []
for (const category of topics) {
  const list = books.filter((b) => b.category === category)
  for (let i = 0; i < list.length; i += 11) rows.push(list.slice(i, i + 11))
}
export const pages = Math.max(1, Math.ceil(rows.length / 12))
export const rowOf = (b: Book) => rows.findIndex((r) => r.includes(b))
export function seed(b: Book) {
  let h = 83
  for (const c of b.id + b.title) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}
const colors = [
  '#2b5551',
  '#467388',
  '#b14128',
  '#e2bd75',
  '#d5874d',
  '#304360',
  '#8b3737',
  '#f3d99e',
  '#617654',
  '#cf633d',
  '#336662',
  '#edc797',
  '#87392b',
  '#467782',
  '#b77934',
  '#42593c',
  '#f4dfb3',
  '#743e47',
  '#243c50',
  '#cc8743',
  '#87a49a',
]
export const color = (b: Book) => b.spineColor || colors[seed(b) % colors.length]
export const ink = (b: Book) => (parseInt(color(b).slice(1, 3), 16) > 193 ? '#442913' : '#ffedbe')
export const weight = (b: Book) => 0.59 + ((seed(b) >> 8) & 255) / 310
export type Flags = { status?: string; favorite?: boolean; page?: number; bookmarks?: number[] }
export type Settings = Record<string, Flags>
export const statusOf = (b: Book, s: Settings) => s[b.id]?.status ?? b.status ?? 'Unread'
export const liked = (b: Book, s: Settings) => s[b.id]?.favorite ?? b.favorite ?? false
export const statuses = ['Unread', 'Reading', 'Read']
