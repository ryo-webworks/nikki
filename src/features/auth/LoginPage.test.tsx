import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { LoginPage } from './LoginPage'

it('メールアドレスを入れて送ると、ログイン用リンクを送り、確認を促す', async () => {
  const onSend = vi.fn().mockResolvedValue(undefined)
  render(<LoginPage onSend={onSend} />)
  await userEvent.type(screen.getByLabelText('メールアドレス'), 'me@example.com')
  await userEvent.click(screen.getByRole('button', { name: 'ログイン用のリンクを送る' }))
  expect(onSend).toHaveBeenCalledWith('me@example.com')
  expect(await screen.findByText(/メールを確認してください/)).toBeInTheDocument()
})

it('送れなかったときは、その旨を表示する', async () => {
  render(<LoginPage onSend={vi.fn().mockRejectedValue(new Error('x'))} />)
  await userEvent.type(screen.getByLabelText('メールアドレス'), 'me@example.com')
  await userEvent.click(screen.getByRole('button', { name: 'ログイン用のリンクを送る' }))
  expect(await screen.findByText(/送れませんでした/)).toBeInTheDocument()
})
