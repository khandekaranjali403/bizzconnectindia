import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { hashPassword, validatePassword } from '../auth/password.js'
import { openDatabase } from '../models/database.js'

async function readPassword() {
  if (!stdin.isTTY) throw new Error('An interactive terminal is required to enter the password securely.')
  stdout.write('Password (minimum 8 characters): ')
  stdin.setRawMode(true)
  stdin.resume()
  let password = ''
  try {
    for await (const chunk of stdin) {
      const text = chunk.toString()
      for (const character of text) {
        if (character === '\u0003') throw new Error('Cancelled.')
        if (character === '\r' || character === '\n') {
          stdout.write('\n')
          return password
        }
        if (character === '\u007f' || character === '\b') password = password.slice(0, -1)
        else if (character >= ' ' && password.length < 128) password += character
      }
    }
    throw new Error('Input closed before password was entered.')
  } finally {
    stdin.setRawMode(false)
    stdin.pause()
  }
}

async function main() {
  const prompt = createInterface({ input: stdin, output: stdout })
  const name = (await prompt.question('Admin name: ')).trim()
  const email = (await prompt.question('Admin email: ')).trim().toLowerCase()
  prompt.close()
  if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid name and email.')
  }
  const password = await readPassword()
  if (!validatePassword(password)) throw new Error('Password must contain 8–128 characters.')
  const db = openDatabase()
  try {
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      throw new Error('An account with this email already exists.')
    }
    db.prepare('INSERT INTO users (name, email, role, password_hash) VALUES (?, ?, ?, ?)')
      .run(name, email, 'admin', await hashPassword(password))
    console.log('Admin account created.')
  } finally {
    db.close()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
