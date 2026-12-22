/** アプリを置く場所（import.meta.env.BASE_URL）から、画面の移動の基準パスを作る。'/nikki/' → '/nikki' */
export function routerBasename(baseUrl: string): string | undefined {
  if (!baseUrl.startsWith('/') || baseUrl === '/') return undefined
  return baseUrl.replace(/\/+$/, '')
}

/** アプリのトップの URL。ログインのメールから戻ってくる先 */
export function appUrl(origin: string, baseUrl: string): string {
  return origin + (baseUrl.startsWith('/') ? baseUrl : '/')
}
