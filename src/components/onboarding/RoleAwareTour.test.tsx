import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RoleAwareTour, type TourStep } from './RoleAwareTour'

const VERSION = 'onboarding-v1'

const steps: TourStep[] = [
  {
    id: 'staff-navigation',
    target: '[data-tour="staff-navigation"]',
    title: 'Gestioná tu clínica',
    description: 'Accedé a los módulos habilitados para tu rol.',
    roles: ['ADMINISTRADOR', 'ODONTOLOGO', 'RECEPCIONISTA'],
  },
  {
    id: 'patient-navigation',
    target: '[data-tour="patient-navigation"]',
    title: 'Recorré tu portal',
    description: 'Consultá tus turnos y tratamientos.',
    roles: ['PACIENTE'],
  },
]

function addTarget(name: string) {
  const target = document.createElement('div')
  target.dataset.tour = name
  document.body.appendChild(target)
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.body.innerHTML = ''
})

describe('RoleAwareTour', () => {
  it.each([
    ['ODONTOLOGO', 'staff-navigation', 'Gestioná tu clínica', 'Recorré tu portal'],
    ['PACIENTE', 'patient-navigation', 'Recorré tu portal', 'Gestioná tu clínica'],
  ] as const)('shows only steps allowed for the %s role', async (role, target, visibleTitle, hiddenTitle) => {
    addTarget(target)

    render(<RoleAwareTour role={role} version={VERSION} steps={steps} />)

    expect(await screen.findByRole('dialog', { name: visibleTitle })).toBeInTheDocument()
    expect(screen.queryByText(hiddenTitle)).not.toBeInTheDocument()
  })

  it('persists completion with a role and version scoped key', async () => {
    const user = userEvent.setup()
    addTarget('staff-navigation')

    const { unmount } = render(
      <RoleAwareTour role="ODONTOLOGO" version={VERSION} steps={steps} />,
    )

    await user.click(await screen.findByRole('button', { name: 'Finalizar recorrido' }))

    expect(localStorage.getItem('novadent.tour:ODONTOLOGO:onboarding-v1')).toBe('completed')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    unmount()
    render(<RoleAwareTour role="ODONTOLOGO" version={VERSION} steps={steps} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('offers keyboard-operable controls and persists Escape dismissal', async () => {
    const user = userEvent.setup()
    addTarget('staff-navigation')

    render(<RoleAwareTour role="RECEPCIONISTA" version={VERSION} steps={steps} />)

    const dismissButton = await screen.findByRole('button', { name: 'Omitir recorrido' })
    dismissButton.focus()
    expect(dismissButton).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(localStorage.getItem('novadent.tour:RECEPCIONISTA:onboarding-v1')).toBe('dismissed')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    localStorage.clear()
    render(<RoleAwareTour role="RECEPCIONISTA" version={VERSION} steps={steps} />)
    await screen.findByRole('dialog', { name: 'Gestioná tu clínica' })
    await user.keyboard('{Escape}')

    expect(localStorage.getItem('novadent.tour:RECEPCIONISTA:onboarding-v1')).toBe('dismissed')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('skips absent targets without throwing and advances to the next available step', async () => {
    addTarget('available-action')
    const stepsWithMissingTarget: TourStep[] = [
      {
        id: 'missing-action',
        target: '[data-tour="missing-action"]',
        title: 'Acción ausente',
        description: 'Este target no está en el DOM.',
        roles: ['ODONTOLOGO'],
      },
      {
        id: 'available-action',
        target: '[data-tour="available-action"]',
        title: 'Acción disponible',
        description: 'Este target sí está disponible.',
        roles: ['ODONTOLOGO'],
      },
    ]

    expect(() => render(
      <RoleAwareTour role="ODONTOLOGO" version={VERSION} steps={stepsWithMissingTarget} />,
    )).not.toThrow()

    expect(await screen.findByRole('dialog', { name: 'Acción disponible' })).toBeInTheDocument()
    expect(screen.queryByText('Acción ausente')).not.toBeInTheDocument()
  })

  it('renders nothing when no role-compatible target exists', async () => {
    expect(() => render(
      <RoleAwareTour role="PACIENTE" version={VERSION} steps={steps} />,
    )).not.toThrow()

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
