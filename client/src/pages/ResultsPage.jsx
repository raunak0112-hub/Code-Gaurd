import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  AlertTriangle,
  FileCode,
  Percent,
  Download,
  ArrowRight,
  Loader2,
  GitCompare,
  Timer
} from 'lucide-react'

import { getJobResults } from '../api/client'
import SimilarityHeatmap from '../components/SimilarityHeatmap'

const MIN_MATCH_TOKENS = 25

// Format percentages safely
const formatPercent = (value, decimal = false) => {
  if (!Number.isFinite(value)) return 'N/A'
  return `${(decimal ? value * 100 : value).toFixed(1)}%`
}

// Escape CSV values and prevent spreadsheet formula injection
const csvCell = (value) => {
  let text = String(value ?? '')

  if (typeof value === 'string' && /^[\s]*[=+\-@]/.test(text)) {
    text = "'" + text
  }

  return `"${text.replace(/"/g, '""')}"`
}

export default function ResultsPage() {
  const { jobId } = useParams()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [threshold, setThreshold] = useState(75)
  const [onlyFlagged, setOnlyFlagged] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    setLoading(true)
    setData(null)
    setError('')

    getJobResults(jobId)
      .then(res => {
        if (!active) return

        setData(res)

        if (res?.config?.threshold != null) {
          setThreshold(
            Math.round(res.config.threshold * 100)
          )
        }
      })
      .catch(err => {
        if (active) {
          setError(err.message || 'Unable to load results.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [jobId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh] text-[#a3a3a3] gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#ffa116]" />
        Loading analysis results...
      </div>
    )
  }

  if (!data || error) {
    return (
      <div className="max-w-5xl mx-auto p-8 space-y-4">
        <p className="text-[#ef4743]">
          {error || 'Results not found. Results may have been lost after refreshing.'}
        </p>

        <Link
          to="/"
          className="text-[#ffa116] text-sm hover:underline"
        >
          Return to home
        </Link>
      </div>
    )
  }

  const thresholdDecimal = threshold / 100

  const rankedPairs = [...data.pairs]
    .sort(
      (a, b) =>
        (b.reviewScore ?? -1) -
        (a.reviewScore ?? -1)
    )
    .map(pair => ({
      ...pair,

      isFlagged:
        Number.isFinite(pair.reviewScore) &&
        pair.reviewScore >= thresholdDecimal &&
        pair.longestMatch >= MIN_MATCH_TOKENS
    }))

  const visiblePairs = onlyFlagged
    ? rankedPairs.filter(p => p.isFlagged)
    : rankedPairs

  const flaggedCount = rankedPairs.filter(
    p => p.isFlagged
  ).length

  const maxScore = rankedPairs[0]?.reviewScore ?? null

  // Export complete analysis as CSV
  const exportCSV = () => {
    const header = [
      'File A',
      'File B',
      'Review Score (%)',
      'Jaccard (%)',
      'Containment (%)',
      'Coverage A (%)',
      'Coverage B (%)',
      'Longest Match (Tokens)',
      'Status'
    ]

    const asNumber = value =>
      Number.isFinite(value)
        ? Number(value.toFixed(2))
        : 'N/A'

    const rows = rankedPairs.map(p => [
      p.fileA.name,
      p.fileB.name,

      asNumber(
        p.reviewScore == null
          ? null
          : p.reviewScore * 100
      ),

      asNumber(
        p.jaccard == null ? null : p.jaccard * 100
      ),

      asNumber(
        p.containment == null
          ? null
          : p.containment * 100
      ),

      asNumber(p.coverageA),
      asNumber(p.coverageB),

      p.longestMatch,

      p.reviewScore == null
        ? 'INSUFFICIENT DATA'
        : p.isFlagged
          ? 'FLAGGED'
          : 'NOT FLAGGED'
    ])

    const csv = [header, ...rows]
      .map(row => row.map(csvCell).join(','))
      .join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = `codeguard-${jobId}.csv`

    document.body.appendChild(a)
    a.click()
    a.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const stats = [
    {
      label: 'Submissions',
      value: data.files.length,
      icon: FileCode,
      color: '#ffa116'
    },
    {
      label: 'Comparisons',
      value: data.pairs.length,
      icon: GitCompare,
      color: '#60a5fa'
    },
    {
      label: 'Flagged Pairs',
      value: flaggedCount,
      icon: AlertTriangle,
      color: '#ef4743'
    },
    {
      label: 'Highest Review Score',
      value: formatPercent(maxScore, true),
      icon: Percent,
      color: '#ffc01e'
    },
    {
      label: 'Engine Time',
      value: `${data.summary.executionTimeMs} ms`,
      icon: Timer,
      color: '#2cbb5d'
    }
  ]

  return (
    <main className="max-w-7xl mx-auto px-4 py-7 space-y-5">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">
            Analysis Results
          </h1>

          <p className="text-xs text-[#8a8a8a] font-mono mt-1 break-all">
            Job: {data.jobId} · k={data.config.k} ·
            w={data.config.windowSize} · C++
          </p>
        </div>

        <button
          onClick={exportCSV}
          className="flex items-center gap-2 bg-[#282828] hover:bg-[#333333] border border-[#3e3e3e] text-[#eff1f6] text-xs font-medium px-3.5 py-2 rounded-md transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#ffa116]" />
          Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">

        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-4 flex items-center gap-3"
          >
            <div
              className="p-2 rounded-md bg-[#333333]"
              style={{ color }}
            >
              <Icon className="w-5 h-5" />
            </div>

            <div>
              <p className="text-xs text-[#a3a3a3]">
                {label}
              </p>

              <p
                className="text-xl font-semibold font-mono mt-1"
                style={{ color }}
              >
                {value}
              </p>
            </div>
          </div>
        ))}

      </div>

      {/* Review Notice */}
      <div className="bg-[#ffa116]/5 border border-[#ffa116]/20 rounded-lg px-4 py-3 flex items-start gap-3">

        <AlertTriangle className="w-4 h-4 text-[#ffa116] shrink-0 mt-0.5" />

        <p className="text-xs text-[#a3a3a3] leading-relaxed">
          CodeGuard identifies suspicious source code similarity.
          A flagged pair requires manual inspection and does not
          independently prove plagiarism.
        </p>

      </div>

      {/* Base-code exclusion summary */}
      {data.baseCode?.enabled && (
        <div className="bg-[#2cbb5d]/5 border border-[#2cbb5d]/30 rounded-lg p-4 space-y-2">
          <h2 className="text-sm font-medium text-[#2cbb5d]">
            Base Code Exclusion Enabled
          </h2>

          <p className="text-xs text-[#a3a3a3]">
            Common starter code excluded from{' '}
            {data.baseCode.totalAffectedFiles} of {data.files.length} submissions.
            Similarity and coverage are calculated using non-excluded code.
          </p>

          {data.baseCode.totalAffectedFiles === 0 && (
            <p className="text-xs text-[#ffa116]">
              No complete matching starter-code prefix was found.
            </p>
          )}

          {data.baseCode.files?.some(file => file.applied) && (
            <details className="text-xs text-[#a3a3a3]">
              <summary className="cursor-pointer text-[#c7c7c7]">
                View excluded lines by submission
              </summary>
              <ul className="mt-2 space-y-1">
                {data.baseCode.files.map(file => (
                  <li key={file.fileId} className="break-all">
                    {file.fileName}: {file.applied
                      ? `${file.excludedLines} prefix lines excluded`
                      : 'No matching prefix excluded'}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {/* Similarity Heatmap */}
      <SimilarityHeatmap
        jobId={data.jobId}
        files={data.files}
        matrix={data.matrix}
        pairs={rankedPairs}
      />

      {/* Ranked Results */}
      <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-5 space-y-4">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h2 className="text-base font-semibold text-white">
              Ranked Submission Pairs
            </h2>

            <p className="text-xs text-[#8a8a8a] mt-1">
              Showing {visiblePairs.length} of {rankedPairs.length} comparisons
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm">

            <label className="flex items-center gap-2 text-[#c7c7c7]">

              <span className="text-xs text-[#a3a3a3]">
                Threshold: {threshold}%
              </span>

              <input
                type="range"
                min="10"
                max="95"
                step="5"
                value={threshold}
                onChange={e =>
                  setThreshold(Number(e.target.value))
                }
                className="w-28 accent-[#ffa116]"
              />

            </label>

            <label className="flex items-center gap-2 text-xs text-[#c7c7c7] cursor-pointer">

              <input
                type="checkbox"
                checked={onlyFlagged}
                onChange={e =>
                  setOnlyFlagged(e.target.checked)
                }
                className="accent-[#ffa116]"
              />

              Flagged only

            </label>

          </div>
        </div>

        {/* Flagging Rule */}
        <p className="text-xs text-[#8a8a8a]">
          Flagging requires a review score of at least
          {' '}{threshold}% and a contiguous matching region
          of at least {MIN_MATCH_TOKENS} tokens.
        </p>

        {/* Results Table */}
        <div className="overflow-x-auto">

          <table className="w-full text-sm text-left">

            <thead className="text-xs uppercase text-[#8a8a8a] border-b border-[#383838]">

              <tr>
                {[
                  'File A',
                  'File B',
                  'Review Score',
                  'Jaccard',
                  'Containment',
                  'Coverage A',
                  'Coverage B',
                  'Longest Match',
                  'Status',
                  'Action'
                ].map(column => (
                  <th
                    key={column}
                    className="py-3 px-3 whitespace-nowrap"
                  >
                    {column}
                  </th>
                ))}
              </tr>

            </thead>

            <tbody className="divide-y divide-[#333333]">

              {visiblePairs.map(p => (
                <tr
                  key={p.pairId}
                  className="hover:bg-[#323232] transition"
                >

                  <td className="py-3 px-3 font-mono text-xs text-[#eff1f6]">
                    {p.fileA.name}
                  </td>

                  <td className="py-3 px-3 font-mono text-xs text-[#eff1f6]">
                    {p.fileB.name}
                  </td>

                  {/* Review Score */}
                  <td className="py-3 px-3 min-w-28">

                    <span
                      className={`font-mono font-semibold ${
                        p.isFlagged
                          ? 'text-[#ef4743]'
                          : 'text-white'
                      }`}
                    >
                      {formatPercent(p.reviewScore, true)}
                    </span>

                    <div className="w-full bg-[#1a1a1a] rounded-full h-1.5 mt-2 overflow-hidden">

                      <div
                        className={`h-full rounded-full ${
                          p.isFlagged
                            ? 'bg-[#ef4743]'
                            : 'bg-[#2cbb5d]'
                        }`}
                        style={{
                          width: `${(p.reviewScore ?? 0) * 100}%`
                        }}
                      />

                    </div>

                  </td>

                  {/* Weighted Jaccard */}
                  <td className="py-3 px-3 font-mono text-[#c7c7c7]">
                    {formatPercent(p.jaccard, true)}
                  </td>

                  {/* Weighted Containment */}
                  <td className="py-3 px-3 font-mono text-[#c7c7c7]">
                    {formatPercent(p.containment, true)}
                  </td>

                  {/* Coverage A */}
                  <td className="py-3 px-3 font-mono text-[#ffa116]">
                    {formatPercent(p.coverageA)}
                  </td>

                  {/* Coverage B */}
                  <td className="py-3 px-3 font-mono text-[#ffa116]">
                    {formatPercent(p.coverageB)}
                  </td>

                  {/* Longest Matching Region */}
                  <td className="py-3 px-3 font-mono text-[#a3a3a3] whitespace-nowrap">
                    {p.longestMatch} tokens
                  </td>

                  {/* Status */}
                  <td className="py-3 px-3 whitespace-nowrap">

                    {p.reviewScore == null ? (
                      <span className="px-2 py-1 text-xs rounded bg-[#383838] text-[#a3a3a3]">
                        Insufficient data
                      </span>
                    ) : p.isFlagged ? (
                      <span className="px-2 py-1 text-xs font-medium rounded bg-[#ef4743]/15 text-[#ef4743]">
                        Flagged
                      </span>
                    ) : (
                      <span className="px-2 py-1 text-xs font-medium rounded bg-[#2cbb5d]/15 text-[#2cbb5d]">
                        Not flagged
                      </span>
                    )}

                  </td>

                  {/* Inspect */}
                  <td className="py-3 px-3 text-right">

                    <Link
                      to={`/compare/${data.jobId}/${p.pairId}`}
                      className="inline-flex items-center gap-1 text-xs text-[#ffa116] hover:underline font-medium"
                    >
                      Inspect
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                  </td>

                </tr>
              ))}

              {visiblePairs.length === 0 && (
                <tr>
                  <td
                    colSpan={10}
                    className="py-10 text-center text-sm text-[#8a8a8a]"
                  >
                    No submission pairs match the selected filter.
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>
      </div>

    </main>
  )
}
