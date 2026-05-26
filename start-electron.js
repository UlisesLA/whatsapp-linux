const { spawn } = require('child_process')
const path = require('path')

const electronBinary = path.join(
  __dirname,
  'node_modules',
  '.bin',
  'electron'
)

const mainFile = path.join(
  __dirname,
  'out',
  'main',
  'index.js'
)

console.log('Electron binary:', electronBinary)
console.log('Main file:', mainFile)

const child = spawn(
  electronBinary,
  [
    '--inspect=5858',
    mainFile
  ],
  {
    stdio: 'inherit',
    cwd: __dirname
  }
)

child.on('error', (err) => {
  console.error('SPAWN ERROR:', err)
})

child.on('close', (code) => {
  console.log('Electron exited:', code)
})
