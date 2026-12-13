(() => {
  const element = id => document.getElementById(id)
  const container = element('explore')
  const buttons = []
  const bits = n => n.toString(2).padStart(3, '0')
  const initial = () => [new Set([0]), new Set([3, 4])]
  let allowed = initial()

  function describe([zero, one]) {
    if (!zero.size || !one.size) return 'Each parent value needs at least one allowed triple.'
    const differences = new Set()
    for (const x of zero) {
      for (const y of one) {
        if (x === y) return 'Error floor p. Both parent values allow ' + bits(x) + '.'
        differences.add(x ^ y)
      }
    }
    const masks = [4, 2, 1]
    const singles = masks.filter(mask => differences.has(mask))
    const position = mask => masks.indexOf(mask) + 1
    if (!singles.length) return 'Θ(log t). At least two children must change.'
    if (singles.length > 1) {
      return 'Θ(t). Each of these children can change alone — ' + singles.map(position).join(', ') + '.'
    }
    const j = singles[0]
    if ([...differences].every(mask => mask & j)) return 'Θ(log t). Child ' + position(j) + ' always changes.'
    return 'Θ((log t)²). Child ' + position(j) + ' can change alone, or the other two can change together.'
  }

  function draw() {
    for (const {button, parent, value} of buttons) {
      button.setAttribute('aria-pressed', String(allowed[parent].has(value)))
    }
    element('result').textContent = describe(allowed)
  }

  for (const parent of [0, 1]) {
    for (let value = 0; value < 8; value++) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = bits(value)
      button.addEventListener('click', () => {
        const row = allowed[parent]
        if (row.has(value)) row.delete(value)
        else row.add(value)
        draw()
      })
      buttons.push({button, parent, value})
      element(parent ? 'one' : 'zero').appendChild(button)
    }
  }
  element('reset').addEventListener('click', () => {
    allowed = initial()
    draw()
  })
  draw()
  container.hidden = false
})()
