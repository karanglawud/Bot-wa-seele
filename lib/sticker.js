import wsf from 'wa-sticker-formatter'
import { STICKER_PACK, STICKER_AUTHOR } from '../config.js'

const { Sticker, StickerTypes, Exif } = wsf
export { StickerTypes }

// gambar/video -> stiker webp (sudah ada metadata pack & author)
export const mkSticker = (data, { pack = STICKER_PACK, author = STICKER_AUTHOR, type = StickerTypes.FULL, quality = 60 } = {}) =>
  new Sticker(data, { pack, author, type, quality }).build()

// ganti metadata pack/author di stiker webp yang sudah jadi (animasi tetap utuh)
export const retag = (webp, pack, author) => new Exif({ pack, author }).add(webp)
