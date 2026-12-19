import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { pool } from './db.js'

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  phone: z.string().trim().min(7).max(30),
  password: z.string().min(8).max(72),
})

const loginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(72),
})

function setSessionCookie(res, user) {
  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  )

  res.cookie('periyar_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000,
  })
}

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
  }
}

export async function register(req, res) {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Invalid registration details',
      issues: parsed.error.flatten(),
    })
  }

  const { name, email, phone, password } = parsed.data
  const passwordHash = await bcrypt.hash(password, 12)

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'applicant')
       RETURNING id, name, email, phone, role`,
      [name, email, phone, passwordHash],
    )
    const user = publicUser(result.rows[0])
    setSessionCookie(res, result.rows[0])
    return res.status(201).json({ user })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'An account already exists with that email.' })
    }
    console.error('Registration failed.', error)
    return res.status(500).json({ message: 'Unable to register account.' })
  }
}

async function loginWithRoles(req, res, allowedRoles) {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid login details' })
  }

  const { email, password } = parsed.data
  const result = await pool.query(
    `SELECT id, name, email, phone, role, password_hash
     FROM users WHERE email = $1`,
    [email],
  )
  const row = result.rows[0]

  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    return res.status(401).json({ message: 'Invalid email or password.' })
  }

  if (!allowedRoles.includes(row.role)) {
    return res.status(403).json({ message: 'This account does not have access to this portal.' })
  }

  const user = publicUser(row)
  setSessionCookie(res, row)
  return res.json({ user })
}

export function loginApplicant(req, res) {
  return loginWithRoles(req, res, ['applicant'])
}

export function loginStaff(req, res) {
  return loginWithRoles(req, res, ['staff', 'admin'])
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.periyar_session
  if (!token) {
    return res.status(401).json({ message: 'Authentication required.' })
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    return next()
  } catch {
    return res.status(401).json({ message: 'Session has expired.' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ message: 'You do not have access to this resource.' })
    }
    return next()
  }
}

export async function me(req, res) {
  const result = await pool.query(
    `SELECT id, name, email, phone, role FROM users WHERE id = $1`,
    [req.user.sub],
  )

  if (!result.rows[0]) {
    return res.status(404).json({ message: 'Account not found.' })
  }
  return res.json({ user: publicUser(result.rows[0]) })
}

export function logout(_req, res) {
  res.clearCookie('periyar_session', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  return res.status(204).end()
}
