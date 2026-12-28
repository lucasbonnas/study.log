import { expect, it } from 'vitest'
import { videoPlayer, youtubeId } from './video'

it.each([
  ['https://www.youtube.com/watch?v=wjZofJX0v4M&list=PL1&index=2', 'wjZofJX0v4M'],
  ['https://youtu.be/VMj-3S1tku0?t=30', 'VMj-3S1tku0'],
  ['https://m.youtube.com/live/VMj-3S1tku0', 'VMj-3S1tku0'],
  ['https://www.youtube.com/playlist?list=PL1', undefined],
  ['https://youtube.com.exemplo.com/watch?v=wjZofJX0v4M', undefined],
  ['não é link', undefined],
  [null, undefined],
])('reconhece vídeos do YouTube: %s', (link, id) => {
  expect(youtubeId(link)).toBe(id)
})

it('não tenta tocar no app um vídeo que só abre no YouTube', () => {
  expect(videoPlayer('https://youtu.be/VMj-3S1tku0')).toMatch(/embed\/VMj-3S1tku0$/)
  expect(videoPlayer('https://www.youtube.com/watch?v=114i2Kz-LZA&index=1')).toBeUndefined()
})
