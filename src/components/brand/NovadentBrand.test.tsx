import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { NovadentBrand } from './NovadentBrand'

afterEach(cleanup)

describe('NovadentBrand', () => {
  it('exposes the clinic name and includes the smiling-tooth mark', () => {
    render(<NovadentBrand />)

    expect(screen.getByLabelText('NovaDent · Consultorio odontológico')).toBeInTheDocument()
    expect(screen.getByTestId('novadent-brand-smile')).toBeInTheDocument()
  })
})
