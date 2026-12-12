import { useEffect, useMemo, useState } from 'react'

export type TourRole = 'ADMINISTRADOR' | 'ODONTOLOGO' | 'RECEPCIONISTA' | 'PACIENTE'

export type TourStep = {
  id: string
  target: string
  title: string
  description: string
  roles: TourRole[]
}

type RoleAwareTourProps = {
  role: TourRole
  version: string
  steps: TourStep[]
}

const storageKey = (role: TourRole, version: string) =>
  `novadent.tour:${role}:${version}`

export function RoleAwareTour({ role, version, steps }: RoleAwareTourProps) {
  const eligibleSteps = useMemo(() => steps.filter(step => step.roles.includes(role)), [role, steps])
  const [availableSteps, setAvailableSteps] = useState<TourStep[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [closed, setClosed] = useState(() => {
    if (typeof window === 'undefined') return false
    return Boolean(window.localStorage.getItem(storageKey(role, version)))
  })

  useEffect(() => {
    if (closed) return
    const visible = eligibleSteps.filter(step => document.querySelector(step.target))
    setAvailableSteps(visible)
    setCurrentIndex(0)
  }, [closed, eligibleSteps])

  const currentStep = availableSteps[currentIndex]

  useEffect(() => {
    if (!currentStep) return
    const target = document.querySelector<HTMLElement>(currentStep.target)
    if (!target) return
    target.setAttribute('data-tour-active', 'true')
    const previousOutline = target.style.outline
    const previousShadow = target.style.boxShadow
    target.style.outline = '3px solid #2563eb'
    target.style.boxShadow = '0 0 0 6px rgba(37, 99, 235, 0.18)'
    target.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
    return () => {
      target.removeAttribute('data-tour-active')
      target.style.outline = previousOutline
      target.style.boxShadow = previousShadow
    }
  }, [currentStep])

  useEffect(() => {
    if (!currentStep || closed) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        finish('dismissed')
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [closed, currentStep])

  const finish = (value: 'completed' | 'dismissed') => {
    window.localStorage.setItem(storageKey(role, version), value)
    setClosed(true)
  }

  if (closed || !currentStep) return null

  const isLast = currentIndex === availableSteps.length - 1

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={currentStep.title}
      className="fixed bottom-5 right-5 z-[100] w-[min(23rem,calc(100vw-2rem))] rounded-2xl border border-blue-200 bg-white p-5 text-slate-900 shadow-2xl"
    >
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700">
            Recorrido guiado
          </p>
          <h2 className="text-lg font-extrabold">{currentStep.title}</h2>
        </div>
        <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700">
          {currentIndex + 1}/{availableSteps.length}
        </span>
      </div>
      <p className="text-sm leading-6 text-slate-600">{currentStep.description}</p>
      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => finish('dismissed')}
          className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
        >
          Omitir recorrido
        </button>
        <button
          type="button"
          onClick={() => (isLast ? finish('completed') : setCurrentIndex(index => index + 1))}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
        >
          {isLast ? 'Finalizar recorrido' : 'Siguiente'}
        </button>
      </div>
    </div>
  )
}
