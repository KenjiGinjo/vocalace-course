import { describe, expect, test } from 'bun:test'
import remarkAppLink from './remark-app-link.mjs'

type LinkNode = { type: string, url: string, children?: LinkNode[] }

function apply(origin: string, url: string) {
  const tree: LinkNode = {
    type: 'root',
    url: '',
    children: [{ type: 'link', url, children: [] }],
  }
  remarkAppLink({ origin })(tree)
  return tree.children![0].url
}

describe('remark-app-link', () => {
  test('海外站换成 .com', () => {
    expect(apply('https://www.vocalace.com/', 'app:/')).toBe('https://www.vocalace.com/')
    expect(apply('https://www.vocalace.com/', 'app:/phonetics/mouth/')).toBe(
      'https://www.vocalace.com/phonetics/mouth/',
    )
  })

  test('国内站换成 .com.cn', () => {
    expect(apply('https://www.vocalace.com.cn/', 'app:/phonetics/mouth/')).toBe(
      'https://www.vocalace.com.cn/phonetics/mouth/',
    )
  })

  test('站内链接不动', () => {
    expect(apply('https://www.vocalace.com/', '/appendix/mouth/')).toBe('/appendix/mouth/')
  })

  test('路径不是 / 开头则失败', () => {
    expect(() => apply('https://www.vocalace.com/', 'app:phonetics')).toThrow(/must start with \//)
  })
})
