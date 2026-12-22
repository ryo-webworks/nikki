import { describe, expect, it } from 'vitest'
import { appUrl, routerBasename } from './basePath'

describe('置き場所のパス', () => {
  it('ルートに置くときは basename なし', () => {
    expect(routerBasename('/')).toBeUndefined()
    expect(routerBasename('./')).toBeUndefined()
  })

  it('GitHub Pages のように /nikki/ に置くときは /nikki', () => {
    expect(routerBasename('/nikki/')).toBe('/nikki')
  })

  it('ログインのメールから戻る先は、置き場所のトップ', () => {
    expect(appUrl('https://ryo.github.io', '/nikki/')).toBe('https://ryo.github.io/nikki/')
    expect(appUrl('http://localhost:5179', '/')).toBe('http://localhost:5179/')
  })
})
