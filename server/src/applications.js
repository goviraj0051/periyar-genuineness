import { randomUUID } from 'node:crypto'
import { mkdir, unlink } from 'node:fs/promises'
import path from 'node:path'
import express from 'express'
import { fileTypeFromFile } from 'file-type'
import multer from 'multer'
import { z } from 'zod'
import { pool } from './db.js'
import { requireAuth, requireRole } from './auth.js'

const router = express.Router()
const maxFileSize = 20 * 1024 * 1024
const uploadDirectory = path.resolve(process.env.UPLOAD_DIR || 'secure_uploads')
const expectedMimeByExtension = new Map([
  ['.pdf', 'application/pdf'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
])

const applicationSchema = z.object({
  applicantType: z.enum(['individual', 'organization']),
  organizationName: z.string().trim().max(200).optional().default(''),
  address: z.string().trim().min(10).max(500),
  candidateName: z.string().trim().min(2).max(120),
  registerNumber: z.string().trim().min(1).max(60),
  certificateType: z.string().trim().min(2).max(100),
  courseName: z.string().trim().min(2).max(160),
  department: z.string().trim().min(2).max(160),
  passingYear: z.coerce.number().int().min(1900).max(new Date().getFullYear()),
  semester: z.string().trim().max(40).optional().default(''),
  purpose: z.enum([
    'higher_education',
    'employment',
    'visa_embassy',
    'government_purpose',
    'other',
  ]),
}).superRefine((details, context) => {
  if (details.applicantType === 'organization' && !details.organizationName) {
    context.addIssue({
      code: 'custom',
      path: ['organizationName'],
      message: 'Organization name is required for organization applications.',
    })
  }
})

const storage = multer.diskStorage({
  destination(_req, _file, callback) {
    mkdir(uploadDirectory, { recursive: true })
      .then(() => callback(null, uploadDirectory))
      .catch(callback)
  },
  filename(_req, _file, callback) {
    callback(null, randomUUID())
  },
})

const upload = multer({
  storage,
  limits: {
    fileSize: maxFileSize,
    files: 4,
    fields: 20,
  },
  fileFilter(_req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase()
    const expectedMime = expectedMimeByExtension.get(extension)
    if (!expectedMime || (file.mimetype !== expectedMime && file.mimetype !== 'application/octet-stream')) {
      callback(new Error('Upload only PDF, JPG, JPEG, or PNG documents.'))
      return
    }
    callback(null, true)
  },
})

function receiveDocuments(req, res, next) {
  upload.fields([
    { name: 'original_certificate', maxCount: 1 },
    { name: 'marksheet', maxCount: 1 },
    { name: 'applicant_id', maxCount: 1 },
    { name: 'authorization_letter', maxCount: 1 },
  ])(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
      return res.status(status).json({
        message: status === 413
          ? 'Each document must be 20 MB or smaller.'
          : 'Invalid document upload.',
      })
    }
    if (error) {
      return res.status(400).json({ message: error.message || 'Invalid document upload.' })
    }
    return next()
  })
}

function uploadedFiles(req) {
  return Object.values(req.files || {}).flat()
}

async function removeUploadedFiles(files) {
  await Promise.all(files.map(async (file) => {
    try {
      await unlink(file.path)
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.error('Unable to remove an uncommitted application document.', error)
      }
    }
  }))
}

function cleanOriginalFilename(filename) {
  const basename = filename.split(/[\\/]/).pop() || 'document'
  const safeName = Array.from(basename)
    .filter((character) => {
      const code = character.codePointAt(0)
      return code >= 32 && code !== 127
    })
    .join('')
  return safeName.slice(0, 255) || 'document'
}

function toPublicDocument(row, applicationId) {
  return {
    id: row.id,
    type: row.document_type,
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    fileSize: Number(row.file_size),
    uploadedAt: row.uploaded_at,
    downloadUrl: `/api/applications/${applicationId}/documents/${row.id}`,
  }
}

function toPublicApplication(row, documents = []) {
  return {
    id: row.id,
    applicationNumber: row.application_number,
    applicantType: row.applicant_type,
    applicantName: row.applicant_name,
    organizationName: row.organization_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    issuingUniversity: row.issuing_university,
    candidateName: row.candidate_name,
    registerNumber: row.register_number,
    certificateType: row.certificate_type,
    courseName: row.course_name,
    department: row.department,
    passingYear: row.passing_year,
    semester: row.semester,
    purpose: row.verification_purpose,
    status: row.status,
    submittedAt: row.created_at,
    documents,
  }
}

async function findDocuments(applicationIds) {
  if (applicationIds.length === 0) return new Map()
  const result = await pool.query(
    `SELECT id, application_id, document_type, original_filename, mime_type, file_size, uploaded_at
     FROM documents
     WHERE application_id = ANY($1::uuid[])
     ORDER BY uploaded_at`,
    [applicationIds],
  )
  const documentsByApplication = new Map()
  for (const row of result.rows) {
    const documents = documentsByApplication.get(row.application_id) || []
    documents.push(toPublicDocument(row, row.application_id))
    documentsByApplication.set(row.application_id, documents)
  }
  return documentsByApplication
}

async function listApplications(req, res) {
  try {
    const result = await pool.query(
      `SELECT * FROM applications
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.sub],
    )
    const documentsByApplication = await findDocuments(result.rows.map((row) => row.id))
    res.set('Cache-Control', 'private, no-store')
    return res.json({
      applications: result.rows.map((row) => (
        toPublicApplication(row, documentsByApplication.get(row.id) || [])
      )),
    })
  } catch (error) {
    console.error('Unable to list applicant applications.', error)
    return res.status(500).json({ message: 'Unable to load applications.' })
  }
}

async function getApplication(req, res) {
  const id = z.string().uuid().safeParse(req.params.applicationId)
  if (!id.success) return res.status(404).json({ message: 'Application not found.' })

  try {
    const result = await pool.query(
      `SELECT * FROM applications
       WHERE id = $1 AND user_id = $2`,
      [id.data, req.user.sub],
    )
    const row = result.rows[0]
    if (!row) return res.status(404).json({ message: 'Application not found.' })

    const documentsByApplication = await findDocuments([row.id])
    res.set('Cache-Control', 'private, no-store')
    return res.json({
      application: toPublicApplication(row, documentsByApplication.get(row.id) || []),
    })
  } catch (error) {
    console.error('Unable to load applicant application.', error)
    return res.status(500).json({ message: 'Unable to load application.' })
  }
}

async function submitApplication(req, res) {
  const files = uploadedFiles(req)
  let client
  let committed = false

  try {
    const parsed = applicationSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        message: 'Please correct the application details.',
        issues: parsed.error.flatten(),
      })
    }

    const { applicantType, organizationName, ...details } = parsed.data
    const certificate = req.files?.original_certificate?.[0]
    const applicantId = req.files?.applicant_id?.[0]
    const authorizationLetter = req.files?.authorization_letter?.[0]
    if (!certificate || !applicantId) {
      return res.status(400).json({
        message: 'Certificate copy and applicant ID proof are required.',
      })
    }
    if (applicantType === 'organization' && !authorizationLetter) {
      return res.status(400).json({
        message: 'An authorization letter is required for organization applications.',
      })
    }

    for (const file of files) {
      const expectedMime = expectedMimeByExtension.get(path.extname(file.originalname).toLowerCase())
      const detectedType = await fileTypeFromFile(file.path)
      if (!detectedType || detectedType.mime !== expectedMime) {
        return res.status(400).json({
          message: `${cleanOriginalFilename(file.originalname)} is not a valid PDF, JPG, or PNG file.`,
        })
      }
    }

    client = await pool.connect()
    await client.query('BEGIN')
    const year = new Date().getFullYear()
    const counter = await client.query(
      `INSERT INTO application_number_counters (application_year, last_value)
       VALUES ($1, 1)
       ON CONFLICT (application_year)
       DO UPDATE SET last_value = application_number_counters.last_value + 1
       RETURNING last_value`,
      [year],
    )
    const applicationNumber = `PU-GV-${year}-${String(counter.rows[0].last_value).padStart(6, '0')}`

    const applicationResult = await client.query(
      `INSERT INTO applications (
         user_id, application_number, applicant_type, applicant_name, organization_name,
         email, phone, address, issuing_university, candidate_name, register_number,
         certificate_type, course_name, department, passing_year, semester, verification_purpose
       )
       SELECT id, $2, $3, name, $4, email, phone, $5, 'Periyar University',
              $6, $7, $8, $9, $10, $11, $12, $13
       FROM users
       WHERE id = $1 AND role = 'applicant'
       RETURNING *`,
      [
        req.user.sub,
        applicationNumber,
        applicantType,
        applicantType === 'organization' ? organizationName : null,
        details.address,
        details.candidateName,
        details.registerNumber,
        details.certificateType,
        details.courseName,
        details.department,
        details.passingYear,
        details.semester || null,
        details.purpose,
      ],
    )

    if (!applicationResult.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(401).json({ message: 'Applicant account is no longer available.' })
    }

    const application = applicationResult.rows[0]
    const documentTypes = [
      ['original_certificate', certificate],
      ['marksheet', req.files?.marksheet?.[0]],
      ['applicant_id', applicantId],
      ['authorization_letter', authorizationLetter],
    ]
    const documentRows = []
    for (const [documentType, file] of documentTypes) {
      if (!file) continue
      const expectedMime = expectedMimeByExtension.get(path.extname(file.originalname).toLowerCase())
      const result = await client.query(
        `INSERT INTO documents (
           application_id, document_type, original_filename, stored_filename, mime_type, file_size
         )
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, application_id, document_type, original_filename, mime_type, file_size, uploaded_at`,
        [
          application.id,
          documentType,
          cleanOriginalFilename(file.originalname),
          file.filename,
          expectedMime,
          file.size,
        ],
      )
      documentRows.push(result.rows[0])
    }

    await client.query('COMMIT')
    committed = true
    res.set('Cache-Control', 'private, no-store')
    return res.status(201).json({
      application: toPublicApplication(
        application,
        documentRows.map((row) => toPublicDocument(row, application.id)),
      ),
    })
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackError) {
        console.error('Unable to roll back application submission.', rollbackError)
      }
    }
    console.error('Application submission failed.', error)
    return res.status(500).json({ message: 'Unable to submit the application.' })
  } finally {
    if (client) client.release()
    if (!committed) await removeUploadedFiles(files)
  }
}

async function downloadDocument(req, res) {
  const params = z.object({
    applicationId: z.string().uuid(),
    documentId: z.string().uuid(),
  }).safeParse(req.params)
  if (!params.success) return res.status(404).json({ message: 'Document not found.' })

  try {
    const result = await pool.query(
      `SELECT d.stored_filename, d.original_filename
       FROM documents d
       JOIN applications a ON a.id = d.application_id
       WHERE a.id = $1 AND d.id = $2 AND a.user_id = $3`,
      [params.data.applicationId, params.data.documentId, req.user.sub],
    )
    const document = result.rows[0]
    if (!document) return res.status(404).json({ message: 'Document not found.' })

    res.set('Cache-Control', 'private, no-store')
    res.set('X-Content-Type-Options', 'nosniff')
    return res.download(
      path.join(uploadDirectory, document.stored_filename),
      document.original_filename,
      (error) => {
        if (error && !res.headersSent) {
          if (error.code === 'ENOENT') {
            return res.status(404).json({ message: 'Document file is unavailable.' })
          }
          console.error('Unable to download applicant document.', error)
          return res.status(500).json({ message: 'Unable to download document.' })
        }
        return undefined
      },
    )
  } catch (error) {
    console.error('Unable to authorize document download.', error)
    return res.status(500).json({ message: 'Unable to download document.' })
  }
}

router.get('/', requireAuth, requireRole('applicant'), listApplications)
router.post('/', requireAuth, requireRole('applicant'), receiveDocuments, submitApplication)
router.get('/:applicationId/documents/:documentId', requireAuth, requireRole('applicant'), downloadDocument)
router.get('/:applicationId', requireAuth, requireRole('applicant'), getApplication)

export default router
