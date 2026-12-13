import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { RadioPills } from './Fields'

function Harness() {
  const [value, setValue] = useState('low')
  const options = ['low', 'moderate', 'high'].map((v) => ({ value: v, label: v }))
  return <RadioPills label="Noise" options={options} value={value} onChange={setValue} />
}

describe('RadioPills', () => {
  it('se parcourt au clavier comme des boutons radio : une seule tabulation, puis les flèches', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.tab()
    expect(screen.getByRole('radio', { name: 'low' })).toHaveFocus()

    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'moderate' })).toHaveFocus()
    expect(screen.getByRole('radio', { name: 'moderate' })).toHaveAttribute('aria-checked', 'true')

    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(screen.getByRole('radio', { name: 'high' })).toHaveAttribute('aria-checked', 'true')
  })
})
