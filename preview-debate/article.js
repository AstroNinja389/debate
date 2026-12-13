'use strict'

const byId = id => document.getElementById(id)
const accuracy = byId('accuracy')
const percent = value => String(Number((100 * value).toFixed(2))) + '%'

function updateForecasts() {
  const match = Number(accuracy.value) / 100
  // Alice reports true and preview 0. Bob's report is the complement.
  const alice = (0.75 * (1 - match)) / (0.75 * (1 - match) + 0.25 * match)
  byId('pct').textContent = percent(match)
  accuracy.setAttribute('aria-valuetext', percent(match))
  byId('alice').textContent = byId('abar').style.width = percent(alice)
  byId('bob').textContent = byId('bbar').style.width = percent(1 - alice)
  const difference = Number((Math.abs(2 * alice - 1) * 100).toFixed(2))
  byId('explanation').textContent = difference === 0
    ? 'Both accounts predict 50%. This check cannot distinguish them.'
    : (alice > 0.5 ? 'Alice' : 'Bob') + ' predicts a higher chance of 1. The gap is ' +
      difference + ' percentage points.'
}
accuracy.addEventListener('input', updateForecasts)
updateForecasts()
byId('experiment').hidden = false

const proofs = Array.from(document.querySelectorAll('details'))
const toggle = byId('proofs')
const allOpen = () => proofs.every(item => item.open)
function updateToggle() {
  toggle.textContent = allOpen() ? 'Close all proofs' : 'Open all proofs'
}
proofs.forEach(item => item.addEventListener('toggle', updateToggle))
toggle.addEventListener('click', () => {
  const expand = !allOpen()
  proofs.forEach(item => { item.open = expand })
  updateToggle()
})
toggle.hidden = false

function revealLink() {
  const target = byId(location.hash.slice(1))
  if (!target || target.tagName !== 'DETAILS') return
  target.open = true
  target.scrollIntoView()
}
window.addEventListener('hashchange', revealLink)
revealLink()
let prior
window.addEventListener('beforeprint', () => {
  prior = proofs.map(item => item.open)
  proofs.forEach(item => { item.open = true })
})
window.addEventListener('afterprint', () => {
  if (prior) proofs.forEach((item, index) => { item.open = prior[index] })
  prior = undefined
})
