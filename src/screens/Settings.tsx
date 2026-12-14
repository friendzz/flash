import { useRef, useState, type ReactNode } from 'react'
import {
  Check, ChevronRight, Database, Download, FlaskConical, LocateFixed, MapPin, Monitor, Moon, Pencil, Plus,
  Sparkles, Sun, Trash2, Upload, X,
} from 'lucide-react'
import { useStore } from '../store'
import type { Card, Theme } from '../lib/types'
import { money, readableOn } from '../lib/format'
import { getPosition } from '../lib/geo'
import { CardIcon } from '../lib/icons'
import { buildBackup, parseBackup, saveBackup, type Backup } from '../lib/backup'
import { RELEASE_NOTES } from '../releaseNotes'
import { Logo } from '../components/Logo'
import { Sheet } from '../components/Sheet'

export function Settings({ onEditCard, toast }: { onEditCard: (c?: Card) => void; toast: (m: string) => void }) {
  const s = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [locating, setLocating] = useState<string | null>(null)
  const [newPlace, setNewPlace] = useState('')
  const [pendingImport, setPendingImport] = useState<Backup | null>(null)
  const [showNotes, setShowNotes] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const places = [...s.places].sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name))

  const markHere = async (id: string) => {
    setLocating(id)
    const pos = await getPosition()
    setLocating(null)
    if (!pos) return toast('Não consegui pegar a localização')
    s.setPlaceCoords(id, pos)
    toast(`Local salvo (precisão ~${Math.round(pos.accuracy)} m)`)
  }

  const addPlace = () => {
    if (!newPlace.trim()) return
    if (s.addPlace(newPlace)) {
      toast(`"${newPlace.trim()}" cadastrado`)
      setNewPlace('')
    } else toast('Esse estabelecimento já existe')
  }

  const doExport = async () => {
    const r = await saveBackup(buildBackup(s))
    if (r !== 'cancelled') toast('Backup exportado')
  }

  const onPickFile = async (f?: File) => {
    if (!f) return
    try {
      setPendingImport(parseBackup(await f.text()))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-extrabold">Ajustes</h1>

      <Section title="Aparência">
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
          {(
            [
              ['system', 'Sistema', Monitor],
              ['light', 'Claro', Sun],
              ['dark', 'Escuro', Moon],
            ] as [Theme, string, typeof Sun][]
          ).map(([v, label, I]) => (
            <button
              key={v}
              onClick={() => s.setTheme(v)}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold ${
                s.theme === v ? 'bg-surface shadow-sm' : 'text-muted'
              }`}
            >
              <I size={16} /> {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Flashes">
        <div className="rounded-[22px] bg-surface p-1.5 ring-1 ring-line">
          {s.cards.map((c) => (
            <button key={c.id} onClick={() => onEditCard(c)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left active:bg-surface-2">
              <span className="grid size-10 place-items-center rounded-xl" style={{ background: c.color, color: readableOn(c.color) }}>
                <CardIcon name={c.icon} size={18} strokeWidth={2.2} />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{c.name}</span>
                <span className="block text-xs text-muted">
                  {money(c.amount)} · recarga dia {c.rechargeDay}
                </span>
              </span>
              <ChevronRight size={18} className="text-muted" />
            </button>
          ))}
          <button onClick={() => onEditCard()} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 font-semibold text-brand">
            <span className="grid size-10 place-items-center rounded-xl bg-brand/10">
              <Plus size={18} />
            </span>
            Adicionar flash
          </button>
        </div>
      </Section>

      <Section title={`Estabelecimentos (${places.length})`}>
        <div className="rounded-[22px] bg-surface p-1.5 ring-1 ring-line">
          <form
            className="flex items-center gap-2 p-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              addPlace()
            }}
          >
            <input
              value={newPlace}
              onChange={(e) => setNewPlace(e.target.value)}
              placeholder="Novo estabelecimento (ex.: Padaria)"
              className="input h-11 flex-1"
              enterKeyHint="done"
            />
            <button
              type="submit"
              disabled={!newPlace.trim()}
              className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-brand-fg disabled:opacity-40"
              aria-label="Cadastrar estabelecimento"
            >
              <Plus size={20} />
            </button>
          </form>

          {places.length === 0 && (
            <p className="px-3 pt-1 pb-3 text-sm text-muted">Cadastre aqui ou eles aparecem sozinhos conforme você lança gastos.</p>
          )}

          {places.map((p) => (
            <div key={p.id} className="flex items-center gap-2 px-2 py-2">
              {editing?.id === p.id ? (
                <>
                  <input
                    autoFocus
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="input h-10 flex-1"
                  />
                  <IconBtn
                    label="Salvar"
                    onClick={() => {
                      if (editing.name.trim()) s.renamePlace(p.id, editing.name.trim())
                      setEditing(null)
                    }}
                  >
                    <Check size={16} />
                  </IconBtn>
                  <IconBtn label="Cancelar" onClick={() => setEditing(null)}>
                    <X size={16} />
                  </IconBtn>
                </>
              ) : (
                <>
                  <MapPin size={16} className={p.lat != null ? 'text-brand' : 'text-line'} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="block text-xs text-muted">
                      {p.uses} {p.uses === 1 ? 'uso' : 'usos'}
                      {p.lat != null ? ' · com localização' : ''}
                    </span>
                  </span>
                  <IconBtn label="Estou aqui: salvar localização atual" onClick={() => markHere(p.id)}>
                    <LocateFixed size={16} className={locating === p.id ? 'animate-pulse' : ''} />
                  </IconBtn>
                  <IconBtn label="Renomear" onClick={() => setEditing({ id: p.id, name: p.name })}>
                    <Pencil size={16} />
                  </IconBtn>
                  <IconBtn label="Remover" onClick={() => s.removePlace(p.id)}>
                    <Trash2 size={16} />
                  </IconBtn>
                </>
              )}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Backup">
        <div className="space-y-3 rounded-[22px] bg-surface p-4 ring-1 ring-line">
          <p className="text-sm text-muted">
            Seus dados ficam só neste aparelho. Exporte de vez em quando pra não perder nada.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={doExport} className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-brand-fg">
              <Download size={16} /> Exportar JSON
            </button>
            <button onClick={() => fileRef.current?.click()} className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-surface-2 text-sm font-bold">
              <Upload size={16} /> Importar JSON
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => onPickFile(e.target.files?.[0])}
          />

          {pendingImport && (
            <div className="anim-pop rounded-2xl bg-bad-soft p-3 text-sm">
              <p className="font-semibold text-bad">Substituir TODOS os dados atuais por este backup?</p>
              <p className="mt-1 text-muted">
                {pendingImport.cards.length} flashes · {pendingImport.places.length} estabelecimentos ·{' '}
                {pendingImport.txs.length} lançamentos
                {pendingImport.exportedAt && ` · de ${new Date(pendingImport.exportedAt).toLocaleDateString('pt-BR')}`}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => setPendingImport(null)} className="h-10 rounded-xl bg-surface font-bold">
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    s.importData(pendingImport)
                    setPendingImport(null)
                    toast('Backup importado')
                  }}
                  className="h-10 rounded-xl bg-bad font-bold text-white"
                >
                  Substituir
                </button>
              </div>
            </div>
          )}
        </div>
      </Section>

      <Section title="Sobre">
        <div className="rounded-[22px] bg-surface p-1.5 ring-1 ring-line">
          <button onClick={() => setShowNotes(true)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left active:bg-surface-2">
            <span className="grid size-10 place-items-center rounded-xl bg-accent/25 text-fg">
              <Sparkles size={18} />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">Novidades</span>
              <span className="block text-xs text-muted">O que tem na versão {__APP_VERSION__}</span>
            </span>
            <ChevronRight size={18} className="text-muted" />
          </button>
        </div>
      </Section>

      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-muted">
          <FlaskConical size={16} /> Modo teste
          <ChevronRight size={16} className="transition group-open:rotate-90" />
        </summary>
        <div className="mt-2 space-y-3 rounded-[22px] bg-surface p-4 ring-1 ring-line">
          <label className="block">
            <span className="text-sm font-semibold">Simular que estou em…</span>
            <select value={s.simPlaceId ?? ''} onChange={(e) => s.setSimPlace(e.target.value || null)} className="input mt-1.5">
              <option value="">GPS real</option>
              {places
                .filter((p) => p.lat != null)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                s.loadFake()
                toast('Dados fake carregados (no caminho)')
              }}
              className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-ok-soft text-sm font-bold text-ok"
            >
              <Database size={16} /> Fake: econômico
            </button>
            <button
              onClick={() => {
                s.loadFake('gastao')
                toast('Dados fake carregados (gastão 💸)')
              }}
              className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-bad-soft text-sm font-bold text-bad"
            >
              <Database size={16} /> Fake: gastão
            </button>
            <button
              onClick={() => {
                if (!confirmReset) return setConfirmReset(true)
                s.resetAll()
                setConfirmReset(false)
                toast('Tudo apagado')
              }}
              className={`col-span-2 flex h-11 items-center justify-center gap-2 rounded-2xl text-sm font-bold ${
                confirmReset ? 'bg-bad text-white' : 'bg-surface-2 text-muted'
              }`}
            >
              <Trash2 size={16} /> {confirmReset ? 'Confirmar: apagar tudo' : 'Apagar tudo'}
            </button>
          </div>
          <p className="text-xs text-muted">Os dados fake SUBSTITUEM tudo por 2 flashes e ~45 dias de gastos. Exporte antes se tiver dados reais.</p>
        </div>
      </details>

      <div className="flex flex-col items-center gap-2 pt-4 pb-2 text-xs text-muted">
        <Logo size={36} />
        Tem Flash? · v{__APP_VERSION__} · offline · dados só neste aparelho
      </div>

      {showNotes && (
        <Sheet title="Novidades" onClose={() => setShowNotes(false)}>
          <div className="space-y-5 pb-4">
            {RELEASE_NOTES.map((r) => (
              <section key={r.version}>
                <div className="flex items-baseline gap-2">
                  <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-brand-fg">v{r.version}</span>
                  <span className="text-xs text-muted">{new Date(`${r.date}T12:00`).toLocaleDateString('pt-BR')}</span>
                </div>
                <h3 className="mt-2 font-bold">{r.title}</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {r.items.map((it) => (
                    <li key={it} className="flex gap-2">
                      <Check size={16} className="mt-0.5 shrink-0 text-ok" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-bold text-muted">{title}</h2>
      {children}
    </section>
  )
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="grid size-9 place-items-center rounded-xl bg-surface-2 text-muted">
      {children}
    </button>
  )
}
