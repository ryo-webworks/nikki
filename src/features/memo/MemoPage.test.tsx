import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithRepo } from '../../test/renderWithRepo'
import { MemoPage } from './MemoPage'

async function addMemo(text: string) {
  await userEvent.type(screen.getByLabelText('メモを書く'), text)
  await userEvent.click(screen.getByRole('button', { name: '保存' }))
}
const items = () => screen.queryAllByRole('listitem')

describe('MemoPage', () => {
  it('開くとすぐ入力欄にカーソルがある', () => {
    renderWithRepo(<MemoPage />)
    expect(screen.getByLabelText('メモを書く')).toHaveFocus()
  })

  it('保存すると一覧の先頭に出て、入力欄が空になる', async () => {
    const { repo } = renderWithRepo(<MemoPage />)
    await addMemo('一つ目')
    await addMemo('二つ目')
    expect(await screen.findByText('二つ目')).toBeInTheDocument()
    expect(items()[0]).toHaveTextContent('二つ目')
    expect(screen.getByLabelText('メモを書く')).toHaveValue('')
    expect(await repo.listMemos()).toHaveLength(2)
  })

  it('空白だけでは保存ボタンが押せない', async () => {
    renderWithRepo(<MemoPage />)
    await userEvent.type(screen.getByLabelText('メモを書く'), '   ')
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled()
  })

  it('印を付けて絞り込める。やることは完了にできる', async () => {
    const { repo } = renderWithRepo(<MemoPage />)
    await addMemo('アイデア')
    await addMemo('買い物')
    const idea = (await screen.findByText('アイデア')).closest('li')!
    const shop = screen.getByText('買い物').closest('li')!
    await userEvent.click(within(idea).getByRole('button', { name: '使える' }))
    await userEvent.click(within(shop).getByRole('button', { name: 'やること' }))

    await userEvent.click(screen.getByRole('tab', { name: '使える' }))
    expect(items()).toHaveLength(1)
    expect(items()[0]).toHaveTextContent('アイデア')

    await userEvent.click(screen.getByRole('tab', { name: 'やること' }))
    expect(items()).toHaveLength(1)
    await userEvent.click(within(items()[0]).getByRole('checkbox', { name: '完了' }))
    expect((await repo.listMemos()).find((m) => m.body === '買い物')?.done).toBe(true)

    await userEvent.click(screen.getByRole('tab', { name: '全部' }))
    expect(items()).toHaveLength(2)
  })

  async function doneTodo(body: string) {
    await addMemo(body)
    const li = (await screen.findByText(body)).closest('li')!
    await userEvent.click(within(li).getByRole('button', { name: 'やること' }))
    await userEvent.click(await within(li).findByRole('checkbox', { name: '完了' }))
    return li
  }

  it('やり終えた「やること」だけに「消す」が出る', async () => {
    renderWithRepo(<MemoPage />)
    await addMemo('ただのメモ')
    await addMemo('まだのやること')
    const todo = screen.getByText('まだのやること').closest('li')!
    await userEvent.click(within(todo).getByRole('button', { name: 'やること' }))
    const li = await doneTodo('終わったやること')
    expect(within(li).getByRole('button', { name: '消す' })).toBeInTheDocument()
    expect(within(todo).queryByRole('button', { name: '消す' })).toBeNull()
    expect(within(screen.getByText('ただのメモ').closest('li')!).queryByRole('button', { name: '消す' })).toBeNull()
  })

  it('「消す」を押すと一覧と保存先から消え、「元に戻す」で戻せる', async () => {
    const { repo } = renderWithRepo(<MemoPage />)
    const li = await doneTodo('牛乳を買う')
    await userEvent.click(within(li).getByRole('button', { name: '消す' }))
    await waitFor(() => expect(screen.queryByText('牛乳を買う')).toBeNull())
    expect(await repo.listMemos()).toHaveLength(0)

    expect(screen.getByRole('status')).toHaveTextContent('「牛乳を買う」を消しました')
    await userEvent.click(screen.getByRole('button', { name: '元に戻す' }))
    expect(await screen.findByText('牛乳を買う')).toBeInTheDocument()
    const back = await repo.listMemos()
    expect(back).toHaveLength(1)
    expect(back[0]).toMatchObject({ body: '牛乳を買う', todo: true, done: true })
  })
})

