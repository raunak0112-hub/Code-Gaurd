
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  History,
  ArrowRight,
  Loader2,
  Plus,
  Clock
} from 'lucide-react'

import { getAnalysisHistory } from '../api/client'

export default function HistoryPage() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getAnalysisHistory()
      .then(setHistory)
      .catch(err => {
        setError(err.message || 'Failed to load history')
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh] gap-2 text-[#a3a3a3]">
        <Loader2 className="w-5 h-5 animate-spin text-[#ffa116]" />
        Loading analysis history...
      </div>
    )
  }

  return (
    <main className="max-w-7xl mx-auto px-4 py-8 space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-white">
            <History className="w-5 h-5 text-[#ffa116]" />
            Analysis History
          </h1>

          <p className="text-sm text-[#a3a3a3] mt-1">
            View previously saved plagiarism checks.
          </p>
        </div>

        <Link
          to="/"
          className="flex items-center gap-2 bg-[#2cbb5d] hover:bg-[#26a350] text-white text-sm px-4 py-2 rounded-md"
        >
          <Plus className="w-4 h-4" />
          New Analysis
        </Link>
      </div>

      {error && (
        <div className="bg-[#ef4743]/10 border border-[#ef4743]/40 text-[#ef4743] rounded-md p-4 text-sm">
          {error}
        </div>
      )}

      <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-4">

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm font-semibold text-white">
            Recent Analyses
          </h2>

          <span className="text-xs text-[#8a8a8a]">
            {history.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">

            <thead className="text-xs uppercase text-[#8a8a8a] border-b border-[#383838]">
              <tr>
                {[
                  'Analysis ID',
                  'Date',
                  'Files',
                  'Comparisons',
                  'Flagged',
                  'Engine Time',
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

              {history.map(item => (
                <tr
                  key={item.jobId}
                  className="hover:bg-[#323232] transition"
                >
                  <td className="py-4 px-3 font-mono text-xs text-[#ffa116]">
                    #{item.jobId.slice(-8)}
                  </td>

                  <td className="py-4 px-3 text-xs text-[#c7c7c7] whitespace-nowrap">
                    <span className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#8a8a8a]" />

                      {new Date(item.createdAt).toLocaleString('en-IN')}
                    </span>
                  </td>

                  <td className="py-4 px-3 font-mono text-white">
                    {item.summary.totalFiles}
                  </td>

                  <td className="py-4 px-3 font-mono text-white">
                    {item.summary.totalComparisons}
                  </td>

                  <td className="py-4 px-3">
                    <span
                      className={`font-mono px-2 py-1 rounded text-xs ${
                        item.summary.flaggedPairs > 0
                          ? 'bg-[#ef4743]/15 text-[#ef4743]'
                          : 'bg-[#2cbb5d]/15 text-[#2cbb5d]'
                      }`}
                    >
                      {item.summary.flaggedPairs}
                    </span>
                  </td>

                  <td className="py-4 px-3 font-mono text-[#a3a3a3] whitespace-nowrap">
                    {item.summary.executionTimeMs} ms
                  </td>

                  <td className="py-4 px-3">
                    <Link
                      to={`/results/${item.jobId}`}
                      className="inline-flex items-center gap-1 text-xs text-[#ffa116] hover:underline whitespace-nowrap"
                    >
                      View Results
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}

              {history.length === 0 && !error && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-[#8a8a8a]"
                  >
                    No previous analyses found.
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
