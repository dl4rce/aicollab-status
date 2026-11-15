const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const babel = require('@babel/core')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const source = fs.readFileSync(path.join(__dirname, 'maintenanceBanner.js'), 'utf8')
const code = babel.transformSync(source, {
  presets: [require.resolve('@babel/preset-react')],
  plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
  babelrc: false,
  configFile: false,
}).code

function render(end, now, enabled = true) {
  const config = { maintenance: {
    enabled, start: '2026-11-15T08:00:00Z', end,
    description: 'Final checks in progress',
  } }
  const module = { exports: {} }
  new Function('require', 'module', 'exports', 'React', code)(
    () => config, module, module.exports, React,
  )
  const originalNow = Date.now
  Date.now = () => Date.parse(now)
  try {
    return renderToStaticMarkup(React.createElement(module.exports.default))
  } finally {
    Date.now = originalNow
  }
}

test('open-ended notice stays active after the previous estimate and closes explicitly', () => {
  const html = render(null, '2026-11-16T12:00:00Z')
  assert.match(html, /ACTIVE/)
  assert.match(html, /No confirmed completion time/)
  assert.doesNotMatch(html, /Invalid Date/)
  assert.equal(render(null, '2026-11-16T12:00:00Z', false), '')
})

test('dated windows retain expiry and open-ended announcements retain planning bounds', () => {
  assert.equal(render('2026-11-15T11:00:00Z', '2026-11-15T11:01:00Z'), '')
  assert.match(render(null, '2026-11-14T12:00:00Z'), /PLANNED/)
  assert.equal(render(null, '2026-10-01T12:00:00Z'), '')
})
