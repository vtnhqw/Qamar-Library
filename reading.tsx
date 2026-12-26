import { useState } from 'react'
import { ArrowRight, Bookmark, BookmarkCheck, BookOpen } from 'lucide-react'
import { books, statusOf, type Book, type Flags, type Settings } from './library'

type Save = (book: Book, changes: Flags) => void

export function Progress({ book, flags }: { book: Book; flags?: Flags }) {
  const page = flags?.page
  if (!page) return <>Reading</>
  return (
    <>
      <span className="pageCount">
        Page {page}
        {book.pages ? ' of ' + book.pages : ''}
      </span>
      {book.pages && <progress value={page} max={book.pages} aria-label="Reading progress" />}
    </>
  )
}

export function PageTracker({ book, flags = {}, save }: { book: Book; flags?: Flags; save: Save }) {
  const page = flags.page || 1
  const marks = flags.bookmarks ?? []
  const [draft, setDraft] = useState(String(page))
  const next = Number(draft)
  const valid = Number.isSafeInteger(next) && next >= 1 && next <= (book.pages ?? 999999)
  const marked = marks.includes(next)
  function jump(to: number) {
    setDraft(String(to))
    if (to !== page) save(book, { page: to })
  }
  return (
    <div className="tracker">
      <div className="pageLine">
        <label>
          Page
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max={book.pages ?? 999999}
            aria-label="Current page"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-invalid={!valid}
            onFocus={(e) => e.currentTarget.select()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
            }}
            onBlur={() => jump(valid ? next : page)}
          />
          {book.pages && <>of {book.pages}</>}
        </label>
        <button
          className="round"
          title={marked ? 'Remove bookmark' : 'Bookmark page'}
          disabled={!valid}
          onClick={() =>
            save(book, {
              page: next,
              bookmarks: marked ? marks.filter((n) => n !== next) : [...marks, next].sort((a, b) => a - b),
            })
          }
        >
          {marked ? <BookmarkCheck /> : <Bookmark />}
        </button>
      </div>
      {!valid && <small role="status">Enter a whole page number from 1 to {book.pages ?? 999999}.</small>}
      {book.pages && <progress aria-label="Reading progress" value={valid ? next : page} max={book.pages} />}
      {!!marks.length && (
        <div className="marks">
          {marks.map((n) => (
            <button key={n} aria-label={'Go to page ' + n} onClick={() => jump(n)}>
              <Bookmark />
              {n}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function ReadingList({
  prefs,
  save,
  open,
  browse,
  cover,
}: {
  prefs: Settings
  save: Save
  open: (b: Book) => void
  browse: () => void
  cover: (b: Book) => React.ReactNode
}) {
  const reading = books.filter((b) => statusOf(b, prefs) === 'Reading')
  const suggestions = books.filter((b) => statusOf(b, prefs) === 'Unread')
  const list = reading.length ? reading : (suggestions.length ? suggestions : books).slice(0, 3)
  return (
    <div className="readingList">
      <h1>Currently reading</h1>
      {!list.length ? (
        <p>Your library is empty.</p>
      ) : (
        !reading.length && (
          <>
            <p>
              Choose a book to get started. Mark it as <strong>Reading</strong> and it will appear here
              whenever you tap the armchair.
            </p>
            <h3>From your library</h3>
          </>
        )
      )}
      {list.map((b) => (
        <div className="readingRow" key={b.id}>
          <button className="readingBook" onClick={() => open(b)} aria-label={'Open ' + b.title}>
            {cover(b)}
            <span>
              <b>{b.title}</b>
              <small>{b.author}</small>
              {reading.length > 0 && (
                <small className="readingPage">
                  <Progress book={b} flags={prefs[b.id]} />
                </small>
              )}
            </span>
          </button>
          {!reading.length && (
            <button
              className="markReading"
              aria-label={'Mark ' + b.title + ' as reading'}
              onClick={() => save(b, { status: 'Reading' })}
            >
              <BookOpen /> Mark as reading
            </button>
          )}
        </div>
      ))}
      <button className="browseAll" onClick={browse}>
        Browse {books.length === 1 ? 'catalogue' : 'all ' + books.length + ' books'} <ArrowRight />
      </button>
    </div>
  )
}
