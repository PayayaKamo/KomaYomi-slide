/** Fit a balloon without inserting layout-specific newlines into the saved translation.
 * All distances here are ems. Candidate breaks respect hard returns, CJK punctuation
 * and English words. A very narrow translated balloon can split a long English word.
 */
export function wrapBalloon(
  text: string,
  width: number,
  height: number,
  vertical: boolean,
  measure: (text: string) => number,
) {
  if (text.length > 512) return text.split('\n')
  const paragraphs = text.split('\n').map((line) => {
    const words = line.trim().match(/[a-zA-Z0-9'’–-]+[,.!?…:;”]*|\s+|.[，、。！？…」』）]*/gu) ?? []
    return words.map((word) => ({ word, advance: vertical ? Array.from(word).length : measure(word) }))
  })
  const along = vertical ? height : width
  const across = vertical ? width : height
  let best = 0
  let result = [text]
  const seen = new Set<string>()
  function candidate(limit: number, split: boolean) {
    const lines: string[] = []
    let longest = 0
    let breaks = 0
    function flush(line: string, size: number) {
      lines.push(line.trim())
      longest = Math.max(longest, size)
    }
    for (const paragraph of paragraphs) {
      let line = ''
      let size = 0
      let space = 0
      for (const item of paragraph) {
        let { word, advance } = item
        if (!word.trim()) {
          if (line) space = advance
          continue
        }
        if (line && size + advance + space > limit) {
          flush(line, size)
          size = space = 0
          line = ''
        }
        if (split && advance > limit && /^[a-z]/i.test(word)) {
          while (/^[a-z]{7}/i.test(word) && advance > limit) {
            let count = word.match(/^[a-z]+/i)![0].length - 3
            while (count > 3 && measure(word.slice(0, count) + '-') > limit) count--
            flush(word.slice(0, count) + '-', measure(word.slice(0, count) + '-'))
            word = word.slice(count)
            advance = measure(word)
            breaks++
          }
        }
        line += (space ? ' ' : '') + word
        size += advance + space
        space = 0
      }
      flush(line, size)
    }
    const value = Math.min(1, along / (longest + 0.22), across / (1.22 + (lines.length - 1) * 1.17))
    const key = lines.join('\n')
    if (seen.has(key)) return
    seen.add(key)
    const score = value / (1 + breaks * 0.5)
    if (score > best) {
      best = score
      result = lines
    }
  }
  const max = paragraphs.reduce(
    (longest, line) =>
      Math.max(
        longest,
        line.reduce((n, t) => n + t.advance, 0),
      ),
    1,
  )
  // Bound the work for imported projects, even for a very long unbroken paragraph.
  const step = Math.max(vertical ? 1 : 0.33, max / 48)
  for (let limit = max; limit > 0; limit -= step) {
    candidate(limit, false)
    if (!vertical && limit >= 2 && limit <= 7) candidate(limit, true)
  }
  return result
}
