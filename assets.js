// Local cut sizes shared with tools/phone.cjs. Width, WebP quality and
// optional alpha quality at the largest size used by a painted mobile leaf.
export const phoneCuts = {
  'opening/rete':[388,73,42], 'opening/sol':[256,83], 'opening/tendril':[468,80],
  'opening/device':[568,81], 'opening/letter-d':[392,83], 'opening/patmos':[1032,81],
  'opening/evangelist':[496,80], 'opening/castle':[212,78], 'opening/luna':[152,79],
  bruges:[596,79], troyes:[692,81], wear:[720,72,24], patina:[896,67,25],
  scribe:[344,80], sprig:[208,76], flourish:[278,79], piper:[160,76], hare:[310,79],
  'coast-tee':[1032,78], 'coast-ufc':[1032,78],
  itinerary:[1600,86,65],
  'chronicle-voyage':[1080,84,62], 'chronicle-annals':[1080,84,62],
  'map-elephant':[263,81], 'map-lionfish':[183,81], 'map-serpent':[206,81], 'map-lanterna':[110,81],
  'chart-arcade':[144,81], 'chart-citadel':[176,81], 'chart-dome':[199,81],
  'chart-great':[196,81], 'chart-keep':[198,81], 'chart-mount':[178,81],
  'chart-port':[204,81], 'chart-pass':[195,81], 'chart-rampart':[216,81],
  'chart-rose':[202,81], 'chart-ship':[244,81], 'chart-wood':[78,81],
  'tee-capital-s':[218,80], 'tee-capital-t':[269,80], 'tee-market':[1008,80],
  'tee-margin':[276,78], 'tee-foot':[939,76],
  'ufc-capital-a':[210,79], 'ufc-capital-u':[266,79], 'ufc-tournament':[990,80],
  'ufc-scroll':[602,78], 'ufc-margin':[242,80],
  'exo-passage':[1040,81], 'exo-apian':[402,79], 'exo-capital-e':[316,79],
  'exo-margin':[256,79], 'exo-sphere':[244,78], 'exo-watch':[986,79],
  'exo-cnn':[1000,80], 'exo-mamba':[1000,79], 'exo-roll':[985,78],
  'exo-cartouche':[930,77], 'exo-chart':[360,79], 'exo-star':[360,79], 'exo-sun':[360,79]
}

export function asset(path) {
  if (globalThis.codexResources) return globalThis.codexResources[path] ?? path
  if (document.documentElement.hasAttribute('data-phone') && path.startsWith('art/') &&
      path.endsWith('.webp') && Object.hasOwn(phoneCuts, path.slice(4,-5)))
    return 'art/phone/' + path.slice(path.lastIndexOf('/') + 1)
  return path
}
