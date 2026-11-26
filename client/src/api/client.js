
import axios from 'axios'

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'http://127.0.0.1:5001/api',
})

const toDecimal = value =>
  value == null ? null : value / 100

// Format backend response for frontend
function formatJob(data) {
  const files = data.files.map(file => ({
    ...file,
    language: 'cpp',
    code: file.source,
    lines: file.source.split('\n').length,
  }))

  const pairs = data.pairs.map(pair => ({
    pairId: pair.id,

    fileA: files.find(
      f => f.id === pair.fileAId
    ),

    fileB: files.find(
      f => f.id === pair.fileBId
    ),

    jaccard: toDecimal(
      pair.similarity.final.jaccard
    ),

    containment: toDecimal(
      pair.similarity.final.containment
    ),

    reviewScore: toDecimal(pair.reviewScore),

    matchedTokens: Math.max(
      pair.coverage.fileA.matchedTokens,
      pair.coverage.fileB.matchedTokens
    ),

    coverageA: pair.coverage.fileA.coverage,
    coverageB: pair.coverage.fileB.coverage,

    longestMatch: pair.longestMatch,
    flagged: pair.flagged,

    similarity: pair.similarity,

    matches: pair.regions.map((region, index) => ({
      id: index + 1,

      rangeA: [
        region.fileA.startLine,
        region.fileA.endLine
      ],

      rangeB: [
        region.fileB.startLine,
        region.fileB.endLine
      ],

      tokenCount: region.tokenCount
    }))
  }))

  const matrix = files.map(a =>
    files.map(b => {
      if (a.id === b.id) return 1

      const pair = pairs.find(p =>
        (p.fileA.id === a.id &&
         p.fileB.id === b.id) ||
        (p.fileA.id === b.id &&
         p.fileB.id === a.id)
      )

      return pair?.reviewScore ?? null
    })
  )

  return {
    jobId: data.jobId,
    status: 'done',

    config: {
      k: data.settings.k,
      windowSize: data.settings.w,
      threshold: data.settings.threshold / 100,
      language: 'cpp'
    },

    summary: data.summary,
    createdAt: data.createdAt,

    // Base-code exclusion metadata
    baseCode: data.baseCode ?? null,

    files,
    pairs,
    matrix
  }
}

// Upload submissions and wait for background processing
export async function uploadSubmissions(formData) {
  const payload = new FormData()

  for (const file of formData.getAll('files')) {
    payload.append('files', file)
  }

  payload.append(
    'k',
    formData.get('k') || 5
  )

  payload.append(
    'w',
    formData.get('windowSize') || 4
  )

  payload.append(
    'threshold',
    Number(formData.get('threshold') || 0.75) * 100
  )

  // Forward optional base code
  const baseCode = formData.get('baseCode')

  if (typeof baseCode === 'string' && baseCode.trim()) {
    payload.append('baseCode', baseCode)
  }

  // Submit analysis job to BullMQ
  const { data } = await api.post(
    '/analyze',
    payload
  )

  const jobId = data.jobId

  // Poll job status until analysis completes
  for (let attempt = 0; attempt < 120; attempt++) {
    const job = await getJobStatus(jobId)

    if (job.status === 'done') {
      return { jobId }
    }

    if (job.status === 'failed') {
      throw new Error('Plagiarism analysis failed')
    }

    // Wait for one second before checking again
    await new Promise(resolve =>
      setTimeout(resolve, 1000)
    )
  }

  throw new Error(
    'Analysis is taking longer than expected. Check History later.'
  )
}

// Fetch job status from Redis or MongoDB
export async function getJobStatus(jobId) {
  const { data } = await api.get(
    `/analyze/${jobId}/status`
  )

  return data
}

// Fetch persisted analysis from MongoDB
export async function getJobResults(jobId) {
  try {
    const { data } = await api.get(
      `/analyze/${jobId}`
    )

    return formatJob(data)

  } catch (error) {
    if (
      error.response?.status === 404 ||
      error.response?.status === 400
    ) {
      return null
    }

    throw error
  }
}

// Fetch individual pair details
export async function getPairDetails(jobId, pairId) {
  const job = await getJobResults(jobId)

  const pair = job?.pairs.find(
    p => p.pairId === pairId
  )

  if (!pair) return null

  return {
    ...pair,
    language: 'cpp'
  }
}

// Fetch previous analyses from MongoDB
export async function getAnalysisHistory() {
  const { data } = await api.get('/analyze')

  return data.history
}
