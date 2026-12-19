import 'dotenv/config'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import applicationsRouter from './applications.js'
import { loginApplicant, loginStaff, logout, me, register, requireAuth } from './auth.js'
import { pool } from './db.js'

const app = express()
const port = Number(process.env.PORT || 3001)

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    return res.json({ status: 'ok', database: 'connected' })
  } catch (error) {
    console.error('Database health check failed.', error)
    return res.status(503).json({ status: 'degraded', database: 'unavailable' })
  }
})

app.post('/api/auth/register', register)
app.post('/api/auth/login', loginApplicant)
app.post('/api/auth/staff/login', loginStaff)
app.post('/api/auth/logout', logout)
app.get('/api/auth/me', requireAuth, me)
app.use('/api/applications', applicationsRouter)

app.use((error, _req, res, _next) => {
  console.error('API request failed.', error)
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500
  const message = status === 400 ? 'Invalid JSON request body.' : 'Unexpected server error.'
  return res.status(status).json({ message })
})

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`)
})
