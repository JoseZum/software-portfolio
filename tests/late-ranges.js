// WebKit on iPhones (iOS 26) reads a range in text that opens with a ::first-letter late, by that
// letter's length. With window.lateRanges set, ranges here read the same way. The page's veil makes
// every colour transparent, so window.lateRanges may also be a selector for text known to be lettered.
export function lateRanges() {
  window.lateRanges = false
  const lateIn = (node) => {
    const el = node?.nodeType === 3 && node.parentElement
    if (!window.lateRanges || !el || [...el.childNodes].find((n) => n.nodeType === 3 && n.data.trim()) !== node) return 0
    // A selector names text known to open with a ::first-letter, even while the lit book veils its colours.
    const known = typeof window.lateRanges === 'string' && el.matches(window.lateRanges)
    const cs = getComputedStyle(el), fl = getComputedStyle(el, '::first-letter')
    if (!known && fl.fontSize === cs.fontSize && fl.fontFamily === cs.fontFamily && fl.color === cs.color && fl.cssFloat === 'none' &&
      !el.matches('[data-piece][data-lettering]')) return 0
    return node.data.match(/^[\s\p{P}]*[^\s\p{P}](\s*\p{P}+)?/u)?.[0].length || 0
  }
  for (const name of ['getClientRects', 'getBoundingClientRect']) {
    const real = Range.prototype[name]
    Range.prototype[name] = function () {
      const k = this.startContainer === this.endContainer ? lateIn(this.startContainer) : 0
      if (!k) return real.call(this)
      const r = document.createRange(), n = this.startContainer.data.length
      r.setStart(this.startContainer, Math.min(n, this.startOffset + k))
      r.setEnd(this.startContainer, Math.min(n, this.endOffset + k))
      return real.call(r)
    }
  }
}
