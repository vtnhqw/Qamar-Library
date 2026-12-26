import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  LibraryBig,
  Box,
  Search,
  Sun,
  Moon,
  CircleHelp,
  Ellipsis,
  Hand,
  Eye,
  EyeOff,
  Volume2,
  Armchair,
  Orbit,
  Footprints,
  Gamepad2,
  RotateCcw,
  Plus,
  Minus,
  Maximize,
  Monitor,
  Minimize,
  SlidersHorizontal,
  Sprout,
  ChartNoAxesCombined,
  UserRound,
  Mouse,
  Heart,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Shuffle,
  MapPin,
  MoveLeft,
  MoveRight,
  MoveUp,
  MoveDown,
  Target,
  Trash2,
} from 'lucide-react'
import {
  books,
  rows,
  pages,
  topics,
  rowOf,
  liked,
  thickness,
  statusOf,
  statuses,
  color,
  ink,
  type Book,
  type Flags,
  type Settings,
} from './library'
import type { Engine } from './engine'
import { PageTracker, Progress, ReadingList } from './reading'
import { useAmbience } from './ambience'

import './style.css'
import './desk.css'
import './library.css'

const deviceTheme = window.matchMedia('(prefers-color-scheme: dark)')
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const touch = window.matchMedia('(pointer: coarse), (max-width: 740px)')
const directions = [
  ['w', 'forward', MoveUp],
  ['a', 'left', MoveLeft],
  ['s', 'back', MoveDown],
  ['d', 'right', MoveRight],
] as const
const topicIcons: Record<string, typeof BookOpen> = {
  'Personal Growth': Sprout,
  Investing: ChartNoAxesCombined,
  Biography: UserRound,
}
function TopicIcon({ topic }: { topic: string }) {
  const Icon = topicIcons[topic] ?? BookOpen
  return <Icon aria-hidden="true" className="topicIcon" />
}
function FilterSelect({
  label,
  placeholder,
  options,
  value,
  change,
}: {
  label: string
  placeholder: string
  options: string[]
  value: string
  change: (value: string) => void
}) {
  return (
    <div className="selectField">
      <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" />
    </div>
  )
}

function jacket(b: Book) {
  return (
    <div className="cover" style={{ backgroundColor: color(b), color: ink(b) }}>
      <b>{b.title}</b>
      <span>✵</span>
      <i>{b.author}</i>
      {b.cover && <img src={b.cover} alt="" onError={(e) => (e.currentTarget.hidden = true)} />}
    </div>
  )
}
function App() {
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<Engine | null>(null),
    events = useRef<(s: string, v?: any) => void>(() => {})
  const surface = useRef<HTMLElement>(null)
  const catalogueScroll = useRef(0)
  const searchInput = useRef<HTMLInputElement>(null)
  const viewButton = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const [controls, showControls] = useState(false)
  const [immersive, immerse] = useState(false)
  const [chair, setChair] = useState(false)
  const [hint, setHint] = useState(() => {
    try {
      return !localStorage.getItem('qalam.explored')
    } catch {
      return true
    }
  })
  const [walkHint, setWalkHint] = useState(true)
  const [isTouch, setTouch] = useState(touch.matches)
  const { sound, volume, play, adjust } = useAmbience()
  const [screen, setScreen] = useState<{ width: number; height: number; top: number; left: number }>()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [expanded, expand] = useState(false)
  const [docking, setDocking] = useState(false)
  const [flipped, flip] = useState(false)
  const [ready, setReady] = useState(false),
    [error, setError] = useState(false)
  const [catalog, setCatalog] = useState(false),
    [night, setNight] = useState(() => deviceTheme.matches),
    [full, setFull] = useState(false)
  const [popup, pop] = useState(''),
    [mode, setMode] = useState('Orbit'),
    [row, setRow] = useState(0),
    [page, setPage] = useState(0)
  const [tip, setTip] = useState<any>(),
    [detail, choose] = useState<Book>(),
    [aim, setAim] = useState<any>()
  const [term, setTerm] = useState(''),
    [query, search] = useState(''),
    [topic, filter] = useState(''),
    [status, show] = useState(''),
    [fav, like] = useState(false)
  const [hunt, setHunt] = useState<Book>(),
    [notice, say] = useState(''),
    [shots, thrown] = useState(0),
    [score, point] = useState(0)
  const [prefs, setPrefs] = useState<Settings>(() => {
    try {
      return JSON.parse(localStorage.getItem('qalam.library') || '{}') || {}
    } catch {
      return {}
    }
  })
  const timer = useRef<number>(0)
  function note(s: string) {
    say(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => say(''), 2800)
  }
  function save(b: Book, value: Flags) {
    const next = { ...prefs, [b.id]: { ...prefs[b.id], ...value } }
    setPrefs(next)
    try {
      localStorage.setItem('qalam.library', JSON.stringify(next))
    } catch {
      note('Browser storage unavailable. Changes last for this session.')
    }
  }
  function close() {
    showControls(false)
    immerse(false)
    flip(false)
    pop('')
    choose(undefined)
    engine.current?.close()
    setTip(null)
    setTerm('')
  }
  function home() {
    close()
    setChair(false)
    setCatalog(false)
    setHunt(undefined)
    engine.current?.switchTo('Orbit')
  }
  function clearFilters() {
    search('')
    filter('')
    show('')
    like(false)
    setFiltersOpen(false)
  }
  function catalogue(reading = false) {
    home()
    setChair(reading)
    setCatalog(true)
  }
  function browseAll() {
    catalogueScroll.current = 0
    clearFilters()
    catalogue()
  }
  function explore() {
    showControls(false)
    if (mode === 'Walk') setWalkHint(false)
    if (mode === 'Orbit' && hint) {
      setHint(false)
      try {
        localStorage.setItem('qalam.explored', '1')
      } catch {
        /* session only */
      }
    }
  }
  function enterMac() {
    close()
    setChair(false)
    setScreen(undefined)
    setDocking(catalog)
    expand(false)
    setCatalog(true)
    setHunt(undefined)
    engine.current?.switchTo('Mac', catalog)
  }
  function panel(name: string) {
    close()
    say('')
    engine.current?.pause()
    pop(name)
  }
  function toggleLight() {
    setNight((v) => !v)
  }
  function open(b: Book) {
    if (hunt) {
      if (hunt !== b) {
        note('Try another spine')
        return
      }
      setHunt(undefined)
      note('You found it!')
    }
    close()
    choose(b)
    if (!catalog) engine.current?.inspect(b)
  }
  function find(b: Book) {
    close()
    setChair(false)
    setHunt(undefined)
    setCatalog(false)
    engine.current?.focus(rowOf(b), b)
    note(b.title)
  }
  function random() {
    const list = books.filter((b) => statusOf(b, prefs) === 'Unread')
    return (list.length ? list : books)[Math.floor(Math.random() * (list.length || books.length))]
  }
  function escape() {
    if (popup || detail) close()
    else if (controls || immersive) {
      showControls(false)
      immerse(false)
      requestAnimationFrame(() => viewButton.current?.focus())
    } else if (chair) catalogue()
    else if (mode === 'Mac') {
      if (expanded) expand(false)
      else home()
    } else if (mode === 'Shelf') engine.current?.switchTo('Orbit')
    else if (!catalog) home()
  }
  events.current = (name, v) => {
    switch (name) {
      case 'desktop':
        // Commit the interactive display in the same frame as the Three.js handoff.
        flushSync(() => {
          setScreen(v)
          setDocking(false)
        })
        break
      case 'mode':
        say('')
        setMode(v)
        showControls(false)
        if (v === 'Shelf') explore()
        if (v === 'Walk') setWalkHint(true)
        break
      case 'move':
        setWalkHint(false)
        break
      case 'page':
        setPage(v)
        break
      case 'row':
        setRow(v)
        break
      case 'tooltip':
        setTip(v)
        break
      case 'book':
        open(v)
        break
      case 'action':
        if (v === 'pc') enterMac()
        else if (v === 'clock') note(new Date().toLocaleTimeString())
        else if (v === 'chair') catalogue(true)
        else if (v === 'bin') startToss()
        else if (v === 'table') {
          if (books.length) open(random())
        } else toggleLight()
        break
      case 'notice':
        note(v)
        break
      case 'aim':
        setAim(v)
        break
      case 'score':
        point((n) => n + 1)
        note('In the basket!')
        break
      case 'throw':
        thrown((n) => n + 1)
        break
      case 'escape':
        escape()
        break
      case 'search':
        if (!popup && !detail && searchInput.current) {
          searchInput.current.focus()
          searchInput.current.select()
        } else panel('search')
        break
    }
  }
  useEffect(() => {
    const syncTheme = () => setNight(deviceTheme.matches)
    const syncTouch = () => setTouch(touch.matches)
    touch.addEventListener('change', syncTouch)
    deviceTheme.addEventListener('change', syncTheme)
    let active = true
    import('./engine')
      .then(({ build }) => {
        if (!active) return
        engine.current = build(canvas.current!, (...args) => events.current(...args))
        setReady(true)
      })
      .catch((e) => {
        console.error(e)
        setError(true)
        setCatalog(true)
      })
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !(e.target instanceof HTMLSelectElement)) events.current('escape')
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        events.current('search')
      }
    }
    const check = () => setFull(!!document.fullscreenElement)
    window.addEventListener('keydown', key)
    document.addEventListener('fullscreenchange', check)
    return () => {
      active = false
      touch.removeEventListener('change', syncTouch)
      deviceTheme.removeEventListener('change', syncTheme)
      window.clearTimeout(timer.current)
      engine.current?.destroy()
      window.removeEventListener('keydown', key)
      document.removeEventListener('fullscreenchange', check)
    }
  }, [])
  useLayoutEffect(() => {
    const root = document.documentElement
    root.style.colorScheme = night ? 'dark' : 'light'
    const base = getComputedStyle(canvas.current!).getPropertyValue('--base').trim()
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', base)
    engine.current?.night(night)
  }, [ready, night])
  useEffect(() => {
    engine.current?.reading(books.filter((b) => statusOf(b, prefs) === 'Reading'))
  }, [ready, prefs])
  function startToss() {
    home()
    thrown(0)
    point(0)
    engine.current?.switchTo('Toss')
  }
  const matches = books.filter((b) =>
    (b.title + ' ' + b.author + ' ' + b.category)
      .toLowerCase()
      .includes((popup === 'search' ? term : query).toLowerCase().trim()),
  )
  const results = matches.filter(
    (b) =>
      (!topic || b.category === topic) &&
      (!status || statusOf(b, prefs) === status) &&
      (!fav || liked(b, prefs)),
  )
  const navRow = (step: number) => engine.current?.focus((row + step + rows.length) % rows.length)
  const mobile = /Mac|iPhone/.test(navigator.platform)
  const mac = mode === 'Mac'
  const onScreen = mac && !expanded
  const previous = useRef<'room' | 'monitor' | 'page'>('room')
  // When entering from the catalogue, keep the page mounted until the glass is measured.
  const showPage = catalog && (!onScreen || docking)
  const view = showPage ? 'page' : onScreen && screen ? 'monitor' : 'room'
  useLayoutEffect(() => {
    if (popup || detail) return
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
    opener.current = null
  }, [popup, detail])
  useLayoutEffect(() => {
    const page = surface.current
    if (!page || view !== 'page') return
    page.scrollTop = chair ? 0 : catalogueScroll.current
  }, [view, chair])
  useEffect(() => {
    if (!controls) return
    function dismiss(e: PointerEvent) {
      if (!(e.target as Element).closest('.controls, .viewButton')) showControls(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [controls])
  useLayoutEffect(() => {
    const before = previous.current
    previous.current = view
    if (reduceMotion.matches || view === before) return
    const page = surface.current
    const timing = { duration: 260, easing: 'cubic-bezier(.2,.72,.28,1)' }
    if (page && screen && view === 'page' && before === 'monitor') {
      const { left, top, width, height } = screen
      const crop =
        'inset(' +
        top +
        'px ' +
        (page.clientWidth - width - left) +
        'px ' +
        (page.clientHeight - height - top) +
        'px ' +
        left +
        'px round 8px)'
      page.animate([{ clipPath: crop }, { clipPath: 'inset(0 round 0)' }], timing)
    } else {
      if (view === 'page')
        page?.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
      else if (before === 'page')
        canvas.current?.parentElement?.animate([{ opacity: 0.42 }, { opacity: 1 }], {
          duration: 180,
          easing: 'ease-out',
        })
    }
  }, [view, screen])
  const orbit = mode === 'Orbit',
    walk = mode === 'Walk',
    shelf = mode === 'Shelf',
    toss = mode === 'Toss'
  const heart = (b: Book) => (
    <button
      className={'round ' + (liked(b, prefs) ? 'liked' : '')}
      aria-label={liked(b, prefs) ? 'Remove favorite' : 'Add favorite'}
      onClick={() => save(b, { favorite: !liked(b, prefs) })}
    >
      <Heart fill={liked(b, prefs) ? 'currentColor' : 'none'} />
    </button>
  )
  const inRoom = !catalog && !mac
  const showSound = sound !== 'Off'
  return (
    <div
      className={[
        'app',
        night && 'night',
        inRoom && 'inRoom',
        immersive && 'immersive',
        detail && 'hasDetail',
      ]
        .filter(Boolean)
        .join(' ')}
      onClickCapture={(e) => {
        if (!popup && !detail) opener.current = (e.target as Element).closest('button')
      }}
    >
      <header inert={!!popup || !!detail || immersive}>
        <button className="brand" aria-label="Qalam Library home" onClick={home} disabled={error}>
          <img src="/qalam.svg" width="36" height="36" alt="" />
          Qalam<span>Library</span>
        </button>
        {onScreen && !showPage ? (
          <nav aria-label="iMac">
            <button onClick={home}>
              <ArrowLeft />
              Room
            </button>
            <button onClick={() => expand(true)}>
              <Maximize />
              Full catalogue
            </button>
          </nav>
        ) : (
          <nav>
            <button
              disabled={error}
              aria-label="3D Room"
              aria-pressed={!catalog}
              className={!catalog ? 'active' : ''}
              onClick={home}
            >
              <Box />
              <span>
                <span className="roomLabel">3D </span>Room
              </span>
            </button>
            <button
              aria-pressed={catalog && !chair}
              className={catalog && !chair ? 'active' : ''}
              onClick={() => catalogue()}
            >
              <LibraryBig />
              Catalogue
            </button>
          </nav>
        )}
        <div className="utilities">
          {!catalog && (
            <button
              className="search"
              aria-label="Search books"
              title="Search books"
              onClick={() => panel('search')}
            >
              <Search />
              <span>Search books...</span>
              <kbd>{mobile ? '⌘' : 'Ctrl'} K</kbd>
            </button>
          )}
          <button
            className="round themeSwitch"
            title={night ? 'Day mode' : 'Night mode'}
            onClick={toggleLight}
          >
            {night ? <Sun /> : <Moon />}
          </button>
          <button
            className={'round moreButton' + (showSound ? ' playing' : '')}
            title="More options"
            onClick={() => panel('more')}
          >
            <Ellipsis />
          </button>
        </div>
      </header>
      <main>
        <div
          inert={!!popup || catalog}
          className={'room ' + (showPage ? 'hidden' : '') + (mac ? ' atDesk' : '')}
        >
          <canvas ref={canvas} aria-label="Interactive reading room" onPointerDown={explore} />
          {!ready && (
            <div className="loading">
              <img src="/qalam.svg" width="38" height="38" alt="" />
              Opening the library…
            </div>
          )}
          {tip && !detail && !popup && !immersive && (
            <div
              className="tip"
              role="tooltip"
              style={{
                left: Math.max(116, Math.min(innerWidth - 116, tip.x)),
                top: tip.y < 182 ? tip.y + 108 : tip.y - 16,
              }}
            >
              {tip.text}
              <small>{tip.sub}</small>
            </div>
          )}
          {immersive && (
            <button className="restore bar" title="Show controls" onClick={() => immerse(false)}>
              <Eye />
            </button>
          )}
          {!immersive && !detail && ready && !mac && (
            <>
              {pages > 1 && !toss && (
                <div className="pages bar">
                  <button
                    title="Previous bookcase"
                    onClick={() => engine.current?.page((page - 1 + pages) % pages)}
                  >
                    <ChevronLeft />
                  </button>
                  Case {page + 1} / {pages}
                  <button title="Next bookcase" onClick={() => engine.current?.page((page + 1) % pages)}>
                    <ChevronRight />
                  </button>
                </div>
              )}
              {((walk && walkHint) || hunt || toss) && (
                <div className="banner bar">
                  {hunt ? (
                    <>
                      <Target />
                      Find {hunt.title}
                      <button title="End hunt" onClick={home}>
                        <X />
                      </button>
                    </>
                  ) : toss ? (
                    <>
                      <b>
                        {score} / {shots}
                      </b>{' '}
                      Swipe up to toss · Aim for the basket
                      <button title="Exit game" onClick={home}>
                        <X />
                      </button>
                    </>
                  ) : (
                    <>
                      <Footprints />
                      {isTouch ? 'Hold an arrow to move. Drag to look.' : 'WASD to move · Drag to look'}
                    </>
                  )}
                </div>
              )}
              {aim && (
                <svg className="aim">
                  <path
                    d={`M${aim.x} ${aim.y} l${aim.dx} ${aim.dy}`}
                    stroke="#fff"
                    strokeDasharray="8 8"
                    strokeWidth="4"
                  />
                  <circle cx={aim.x + aim.dx} cy={aim.y + aim.dy} r="7" fill="white" />
                </svg>
              )}
              {walk && (
                <div className="pad">
                  {directions.map(([k, direction, Icon]) => (
                    <button
                      key={k}
                      aria-label={'Move ' + direction}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') engine.current?.key(k, true)
                      }}
                      onKeyUp={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') engine.current?.key(k, false)
                      }}
                      onBlur={() => engine.current?.key(k, false)}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId)
                        engine.current?.key(k, true)
                      }}
                      onLostPointerCapture={() => engine.current?.key(k, false)}
                    >
                      <Icon />
                    </button>
                  ))}
                </div>
              )}
              {!toss && (
                <>
                  {orbit && !hunt && (!isTouch || hint) && (
                    <div className="hint">
                      {isTouch ? (
                        <>
                          <Hand /> Tap a shelf to see its books
                        </>
                      ) : (
                        <>
                          <Mouse />
                          Drag to orbit <i /> Scroll to zoom
                        </>
                      )}
                    </div>
                  )}
                  <div className={shelf ? 'dock bar focused' : 'dock bar'}>
                    {shelf ? (
                      <>
                        <button onClick={() => engine.current?.switchTo('Orbit')}>
                          <ArrowLeft />
                          Room
                        </button>
                        <em />
                        <button title="Previous shelf" onClick={() => navRow(-1)}>
                          <ChevronLeft />
                        </button>
                        <button onClick={() => panel('shelves')}>
                          <TopicIcon topic={rows[row][0].category} />
                          {rows[row][0].category}
                        </button>
                        <button title="Next shelf" onClick={() => navRow(1)}>
                          <ChevronRight />
                        </button>
                      </>
                    ) : (
                      <>
                        <button aria-pressed={orbit} className={orbit ? 'active' : ''} onClick={home}>
                          <Orbit />
                          Orbit
                        </button>
                        <button
                          aria-pressed={walk}
                          className={walk ? 'active' : ''}
                          onClick={() => {
                            home()
                            engine.current?.switchTo('Walk')
                          }}
                        >
                          <Footprints />
                          Walk
                        </button>
                        <em />
                        <button title="Browse shelves" onClick={() => panel('shelves')}>
                          <LibraryBig />
                          Shelves
                        </button>
                        <button onClick={() => panel('games')}>
                          <Gamepad2 />
                          Games
                        </button>
                      </>
                    )}
                    <button
                      className={'viewButton' + (controls ? ' active' : '')}
                      ref={viewButton}
                      aria-expanded={controls}
                      onClick={() => showControls(!controls)}
                    >
                      <SlidersHorizontal />
                      View
                    </button>
                  </div>
                  {controls && (
                    <div className="controls bar" role="group" aria-label="View controls">
                      <button title="Zoom out" onClick={() => engine.current?.zoom(0.6)}>
                        <Minus />
                      </button>
                      <button title="Zoom in" onClick={() => engine.current?.zoom(-0.6)}>
                        <Plus />
                      </button>
                      <em />
                      <button title="Reset view" onClick={home}>
                        <RotateCcw />
                      </button>
                      <button
                        title="Hide controls"
                        onClick={() => {
                          showControls(false)
                          immerse(true)
                        }}
                      >
                        <EyeOff />
                      </button>
                      <button title="Room sounds" onClick={() => panel('more')}>
                        <Volume2 />
                      </button>
                      {document.fullscreenEnabled && (
                        <button
                          title={full ? 'Exit fullscreen' : 'Fullscreen'}
                          onClick={() =>
                            document.fullscreenElement
                              ? document.exitFullscreen()
                              : document.documentElement.requestFullscreen()
                          }
                        >
                          {full ? <Minimize /> : <Maximize />}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {view !== 'room' && (
          <section
            ref={surface}
            onScroll={(e) => {
              if (showPage && !chair) catalogueScroll.current = e.currentTarget.scrollTop
            }}
            className={view === 'monitor' ? 'catalog desktop' : 'catalog'}
            style={view === 'monitor' ? screen : undefined}
            inert={!!detail || !!popup}
          >
            {error && <p>3D is unavailable. Enable WebGL in your browser to open the room.</p>}
            {chair ? (
              <ReadingList prefs={prefs} save={save} open={open} browse={browseAll} cover={jacket} />
            ) : (
              <>
                <div className="heading">
                  <h1>Catalogue</h1>
                  <span>
                    {results.length} {results.length === 1 ? 'book' : 'books'}
                  </span>
                  {showPage && ready && (
                    <button className="macSwitch" onClick={() => (mac ? expand(false) : enterMac())}>
                      <Monitor />
                      iMac view
                    </button>
                  )}
                  <button
                    className="primary"
                    aria-label="Surprise me"
                    title="Surprise me"
                    disabled={!books.length}
                    onClick={() => open(random())}
                  >
                    <Shuffle />
                    <span>Surprise me</span>
                  </button>
                </div>
                <div className={filtersOpen ? 'filters opened' : 'filters'}>
                  <label>
                    <Search />
                    <input
                      ref={searchInput}
                      type="search"
                      value={query}
                      aria-label="Search catalogue"
                      placeholder="Title, author or topic"
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>

                  <button
                    className={'filterToggle' + (topic || status || fav ? ' active' : '')}
                    aria-label="Filters"
                    aria-expanded={filtersOpen}
                    onClick={() => setFiltersOpen(!filtersOpen)}
                  >
                    <SlidersHorizontal />
                  </button>
                  <FilterSelect
                    label="Topic"
                    placeholder="All topics"
                    options={topics}
                    value={topic}
                    change={filter}
                  />
                  <FilterSelect
                    label="Reading status"
                    placeholder="All statuses"
                    options={statuses}
                    value={status}
                    change={show}
                  />
                  <button
                    aria-label="Favorites"
                    aria-pressed={fav}
                    className={fav ? 'active' : ''}
                    onClick={() => like(!fav)}
                  >
                    <Heart />
                    <span>Favorites</span>
                  </button>
                </div>
                {!filtersOpen && (topic || status || fav) && (
                  <div className="applied">
                    {topic && (
                      <button onClick={() => filter('')} aria-label={'Remove ' + topic + ' filter'}>
                        {topic}
                        <X />
                      </button>
                    )}
                    {status && (
                      <button onClick={() => show('')} aria-label={'Remove ' + status + ' filter'}>
                        {status}
                        <X />
                      </button>
                    )}
                    {fav && (
                      <button onClick={() => like(false)} aria-label="Remove favorites filter">
                        Favorites
                        <X />
                      </button>
                    )}
                  </div>
                )}
                <div className="grid">
                  {results.map((b) => (
                    <article key={b.id}>
                      <button className="item" onClick={() => open(b)}>
                        <div
                          className="jacket"
                          style={{ backgroundColor: `color-mix(in srgb, ${color(b)} 12%, var(--soft))` }}
                        >
                          {jacket(b)}
                        </div>
                        <b>{b.title}</b>
                        <small>{b.author}</small>
                        <span data-status={statusOf(b, prefs)}>
                          {statusOf(b, prefs) === 'Reading' && showPage ? (
                            <Progress book={b} flags={prefs[b.id]} />
                          ) : (
                            statusOf(b, prefs)
                          )}
                        </span>
                      </button>
                      {heart(b)}
                    </article>
                  ))}
                </div>
                {!results.length && (
                  <center>
                    <p>No matching books</p>
                    <button className="primary" onClick={() => clearFilters()}>
                      Clear filters
                    </button>
                  </center>
                )}
              </>
            )}
          </section>
        )}
        {detail && (
          <div
            className={'inspect ' + (catalog ? 'veil' : '')}
            onClick={(e) => {
              if (e.currentTarget === e.target) close()
            }}
          >
            {!catalog && (
              <button
                className="rotate"
                onClick={() => {
                  engine.current?.flip(!flipped)
                  flip(!flipped)
                }}
              >
                <RotateCcw />
                {flipped ? 'Front cover' : 'Back cover'}
              </button>
            )}
            <div className="card" role="dialog" aria-modal="true" aria-label="Book details">
              <div className="top">
                <span>{detail.category}</span>
                {heart(detail)}
                <button autoFocus className="round" title="Close" onClick={close}>
                  <X />
                </button>
              </div>
              <div className="cardBody scrollArea">
                {catalog && jacket(detail)}
                <h2>{detail.title}</h2>
                <p>
                  {detail.author}
                  {detail.publisher && <> &middot; {detail.publisher}</>}
                </p>
                {detail.pages && (
                  <p className="size">
                    {detail.pages} pages &middot; {detail.hardcover ? 'Hardcover' : 'Paperback'} &middot;{' '}
                    {detail.thicknessMm ? '' : 'Approx. '}
                    {thickness(detail)} mm thick
                  </p>
                )}
                {detail.location && (
                  <p>
                    <MapPin />
                    {detail.location}
                  </p>
                )}
                {detail.notes && <p>{detail.notes}</p>}
                <h4>Reading status</h4>
                <div className="states">
                  {statuses.map((s) => (
                    <button
                      key={s}
                      aria-pressed={statusOf(detail, prefs) === s}
                      className={statusOf(detail, prefs) === s ? 'active' : ''}
                      onClick={() =>
                        save(detail, { status: s, ...(s === 'Unread' ? { page: undefined } : {}) })
                      }
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {statusOf(detail, prefs) === 'Reading' && (
                  <PageTracker key={detail.id} book={detail} flags={prefs[detail.id]} save={save} />
                )}
                <button className="primary wide" disabled={!ready} onClick={() => find(detail)}>
                  <MapPin />
                  Find on shelf <ArrowRight />
                </button>
              </div>
            </div>
          </div>
        )}
        {popup && (
          <div
            className="veil"
            onClick={(e) => {
              if (e.currentTarget === e.target) close()
            }}
          >
            <div key={popup} className="modal" role="dialog" aria-modal="true" aria-labelledby="panel-title">
              <div className="top">
                <h2 id="panel-title">
                  {
                    {
                      search: 'Find a book',
                      help: 'Room guide',
                      games: 'Games',
                      shelves: 'Browse shelves',
                      more: 'Library options',
                    }[popup]
                  }
                </h2>
                <button autoFocus={popup !== 'search'} title="Close" className="round" onClick={close}>
                  <X />
                </button>
              </div>
              {popup === 'search' && (
                <label>
                  <Search />
                  <input
                    autoFocus
                    value={term}
                    aria-label="Search books"
                    placeholder="Search titles, authors or topics"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && matches.length) open(matches[0])
                    }}
                    onChange={(e) => setTerm(e.target.value)}
                  />
                </label>
              )}
              <div
                className={'panelBody scrollArea ' + popup + 'Panel'}
                tabIndex={popup === 'help' ? 0 : undefined}
              >
                {popup === 'more' && (
                  <>
                    <button className="line" onClick={() => catalogue(true)}>
                      <Armchair />
                      <span>Currently reading</span>
                      <ChevronRight />
                    </button>
                    {ready && !onScreen && (
                      <button
                        className="line"
                        onClick={() => {
                          close()
                          if (mac) expand(false)
                          else enterMac()
                        }}
                      >
                        <Monitor />
                        <span>iMac view</span>
                        <ChevronRight />
                      </button>
                    )}
                    <button className="line" onClick={toggleLight}>
                      {night ? <Sun /> : <Moon />}
                      <span>{night ? 'Day mode' : 'Night mode'}</span>
                    </button>
                    <button className="line" onClick={() => panel('help')}>
                      <CircleHelp />
                      <span>Room guide</span>
                      <ChevronRight />
                    </button>
                    <div className="sounds">
                      <h3>Room sounds</h3>
                      <div className="states">
                        {(['Off', 'Rain', 'Fireplace'] as const).map((s) => (
                          <button
                            key={s}
                            className={sound === s ? 'active' : ''}
                            aria-pressed={sound === s}
                            onClick={() => {
                              if (s !== sound)
                                void play(s).catch(() => note('Audio is unavailable in this browser.'))
                            }}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                      {showSound && (
                        <label>
                          <Volume2 />
                          <input
                            aria-label="Volume"
                            type="range"
                            value={volume}
                            min="0"
                            max="100"
                            onChange={(e) => adjust(Number(e.target.value))}
                          />
                          {volume}%
                        </label>
                      )}
                    </div>
                  </>
                )}
                {popup === 'search' && (
                  <>
                    {matches.map((b) => (
                      <button className="line" key={b.id} onClick={() => open(b)}>
                        {b.cover ? <img src={b.cover} alt="" /> : <i style={{ background: color(b) }} />}
                        <span>
                          {b.title}
                          <small>
                            {b.author} · {b.category}
                          </small>
                        </span>
                        <ArrowRight />
                      </button>
                    ))}
                    {!matches.length && <p>No matches. Try another title or author.</p>}
                  </>
                )}
                {popup === 'shelves' &&
                  rows.map((r, j) => (
                    <button
                      key={j}
                      className="line"
                      onClick={() => {
                        close()
                        engine.current?.focus(j)
                      }}
                    >
                      <TopicIcon topic={r[0].category} />
                      <span>
                        {r[0].category}
                        <small>
                          {r.length} {r.length === 1 ? 'book' : 'books'} · Shelf {j + 1}
                        </small>
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                {popup === 'games' && (
                  <>
                    <button className="line" onClick={startToss}>
                      <Trash2 />
                      <span>
                        Paper Toss<small>Flick a crumpled page into the basket.</small>
                      </span>
                      <ChevronRight />
                    </button>
                    <button
                      className="line"
                      disabled={!books.length}
                      onClick={() => {
                        home()
                        setHunt(books[Math.floor(Math.random() * books.length)])
                      }}
                    >
                      <Target />
                      <span>
                        Book Hunt<small>Track down a title by exploring the shelves.</small>
                      </span>
                      <ChevronRight />
                    </button>
                  </>
                )}
                {popup === 'help' && (
                  <>
                    <h3>Explore the room</h3>
                    <p>
                      Drag to change the angle. Pinch or scroll to zoom. In Walk, use WASD or the on-screen
                      arrows and drag to look around. View includes zoom, fullscreen and the option to hide
                      controls. Tap the eye or press Esc to show them again.
                    </p>
                    <h3>Browse books</h3>
                    <p>
                      Hover over a spine or tap a shelf to move closer. Drag across the shelf and select a
                      book to inspect it. Drag to rotate it or choose Back cover. A red ribbon marks a book in
                      progress. Choose Reading to save your page and add bookmarks. Use Esc to step back.
                    </p>
                    <h3>Try the furniture</h3>
                    <p>
                      The room follows your device appearance. Use the lamp or the sun and moon button for a
                      temporary change. Hold a finger on an object to see what it does. Select the iMac to
                      browse, the armchair for current reads, or the coffee table for a surprise. In Walk,
                      turn around to find the door opposite the shelves. Tap it to open it and step onto the
                      landing.
                    </p>
                    <h3>Your collection</h3>
                    <p>
                      Edit books.json to change the collection. Reading status and favorites are saved in this
                      browser.
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
