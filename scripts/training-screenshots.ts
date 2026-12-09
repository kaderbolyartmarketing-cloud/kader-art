/**
 * Lists the screenshots the training decks still need.
 *
 *   npm run training:screenshots
 *
 * To finish a screenshot:
 *   1. Sign in to the admin (use test data; crop out customer names and emails).
 *   2. Capture the described screen at a 16:10 ratio, for example 1600 x 1000 pixels.
 *   3. Save it to the path shown below, under public/.
 *   4. Delete the `pending: true` line on that slide so the player uses the file.
 *   5. Check the orange highlight boxes line up, and adjust the x / y / w / h percentages if not.
 *
 * `npm test` fails if a slide without `pending: true` points at a file that does not exist.
 */
import { existsSync } from 'node:fs'
import path from 'node:path'
import { DECKS } from '../src/lib/training/registry'

const publicDir = path.join(process.cwd(), 'public')
let missing = 0
let total = 0

for (const deck of DECKS) {
  const rows = deck.slides.flatMap((slide) => {
    if (slide.layout !== 'shot') return []
    total += 1
    const present = existsSync(path.join(publicDir, slide.image.src))
    if (!slide.image.pending && present) return []
    missing += 1
    const state = present ? 'file exists, still marked pending' : slide.image.pending ? 'pending' : 'MISSING FILE'
    return [`  - ${slide.image.src}  [${state}]\n      ${slide.image.alt}`]
  })
  if (rows.length) console.log(`\n${deck.title} (${deck.id})\n${rows.join('\n')}`)
}

console.log(`\n${total - missing} of ${total} screenshots captured.`)
