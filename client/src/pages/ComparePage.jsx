
import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import {
  ArrowLeft,
  Loader2,
  GitCompare
} from 'lucide-react'

import { getPairDetails } from '../api/client'

const formatPercent = (value, decimal = false) => {
  if (!Number.isFinite(value)) return 'N/A'

  return `${(decimal ? value * 100 : value).toFixed(1)}%`
}

function applyHighlights(
  editor,
  monaco,
  matches,
  side,
  activeMatch,
  decsRef
) {
  if (!editor || !monaco || !matches) return

  const model = editor.getModel()
  if (!model) return

  const decorations = matches.map(match => {
    const [start, end] =
      side === 'A' ? match.rangeA : match.rangeB

    return {
      range: new monaco.Range(
        start,
        1,
        end,
        model.getLineMaxColumn(end)
      ),

      options: {
        isWholeLine: true,
        className:
          activeMatch === match.id
            ? 'active-match-highlight'
            : 'matched-line-highlight'
      }
    }
  })

  decsRef.current = editor.deltaDecorations(
    decsRef.current,
    decorations
  )
}

export default function ComparePage() {
  const { jobId, pairId } = useParams()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeMatch, setActiveMatch] = useState(null)
  const [error, setError] = useState('')

  const editorARef = useRef(null)
  const editorBRef = useRef(null)

  const monacoARef = useRef(null)
  const monacoBRef = useRef(null)

  const decsARef = useRef([])
  const decsBRef = useRef([])

  useEffect(() => {
    let active = true

    setLoading(true)
    setData(null)
    setActiveMatch(null)
    setError('')

    getPairDetails(jobId, pairId)
      .then(res => {
        if (active) setData(res)
      })
      .catch(err => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [jobId, pairId])

  useEffect(() => {
    if (!data || loading) return

    applyHighlights(
      editorARef.current,
      monacoARef.current,
      data.matches,
      'A',
      activeMatch,
      decsARef
    )

    applyHighlights(
      editorBRef.current,
      monacoBRef.current,
      data.matches,
      'B',
      activeMatch,
      decsBRef
    )
  }, [data, activeMatch, loading])

  const jumpToMatch = match => {
    setActiveMatch(match.id)

    editorARef.current?.revealLineInCenter(
      match.rangeA[0]
    )

    editorBRef.current?.revealLineInCenter(
      match.rangeB[0]
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh] text-[#a3a3a3] gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#ffa116]" />
        Loading comparison...
      </div>
    )
  }

  if (!data || error) {
    return (
      <div className="max-w-5xl mx-auto p-8 space-y-4">
        <p className="text-[#ef4743]">
          {error || 'Pair details not found.'}
        </p>

        <Link to="/" className="text-[#ffa116] text-sm">
          Return to upload
        </Link>
      </div>
    )
  }

  const editorOptions = {
    readOnly: true,
    minimap: { enabled: false },
    fontSize: 13,
    scrollBeyondLastLine: false,
    renderLineHighlight: 'none',
    automaticLayout: true,
    wordWrap: 'off'
  }

  const metrics = [
    {
      label: 'Review Score',
      value: formatPercent(data.reviewScore, true),
      color: '#ef4743'
    },
    {
      label: 'Jaccard',
      value: formatPercent(data.jaccard, true),
      color: '#ffc01e'
    },
    {
      label: 'Containment',
      value: formatPercent(data.containment, true),
      color: '#60a5fa'
    },
    {
      label: 'Coverage A',
      value: formatPercent(data.coverageA),
      color: '#ffa116'
    },
    {
      label: 'Coverage B',
      value: formatPercent(data.coverageB),
      color: '#ffa116'
    },
    {
      label: 'Longest Match',
      value: `${data.longestMatch} tokens`,
      color: '#2cbb5d'
    }
  ]

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-5">

      {/* Header */}
      <div className="space-y-2">

        <Link
          to={`/results/${jobId}`}
          className="inline-flex items-center gap-1.5 text-xs text-[#ffa116] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Results
        </Link>

        <h1 className="text-lg font-semibold text-white flex flex-wrap items-center gap-2">
          <GitCompare className="w-5 h-5 text-[#ffa116]" />

          <span className="font-mono">
            {data.fileA.name}
          </span>

          <span className="text-[#7a7a7a] text-xs">
            vs
          </span>

          <span className="font-mono">
            {data.fileB.name}
          </span>
        </h1>

      </div>

      {/* Similarity Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">

        {metrics.map(metric => (
          <div
            key={metric.label}
            className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-4"
          >
            <p className="text-xs text-[#a3a3a3]">
              {metric.label}
            </p>

            <p
              className="text-lg font-semibold font-mono mt-2"
              style={{ color: metric.color }}
            >
              {metric.value}
            </p>
          </div>
        ))}

      </div>

      {/* Strict and Relaxed Breakdown */}
      <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-4">

        <h2 className="text-sm font-semibold text-white mb-3">
          Detection Breakdown
        </h2>

        <table className="w-full text-sm text-left">

          <thead className="text-xs text-[#8a8a8a]">
            <tr>
              <th className="pb-3">Normalization</th>
              <th className="pb-3">Jaccard</th>
              <th className="pb-3">Containment</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#383838]">

            {['relaxed', 'strict', 'final'].map(mode => (
              <tr key={mode}>

                <td className="py-3 capitalize text-[#c7c7c7]">
                  {mode === 'final' ? 'Weighted' : mode}
                </td>

                <td className="py-3 font-mono text-white">
                  {formatPercent(
                    data.similarity?.[mode]?.jaccard
                  )}
                </td>

                <td className="py-3 font-mono text-white">
                  {formatPercent(
                    data.similarity?.[mode]?.containment
                  )}
                </td>

              </tr>
            ))}

          </tbody>
        </table>
      </div>

      {/* Matching Regions */}
      <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-4 space-y-3">

        <h2 className="text-sm font-semibold text-white">
          Matched Regions ({data.matches.length})
        </h2>

        <p className="text-xs text-[#8a8a8a]">
          Select a region to inspect the corresponding lines
          in both source files.
        </p>

        <div className="flex flex-wrap items-center gap-2">

          {data.matches.map(match => (
            <button
              key={match.id}
              onClick={() => jumpToMatch(match)}
              className={`text-xs px-3 py-2 rounded font-mono transition cursor-pointer ${
                activeMatch === match.id
                  ? 'bg-[#ffa116] text-[#1a1a1a]'
                  : 'bg-[#1a1a1a] border border-[#3e3e3e] text-[#c7c7c7] hover:border-[#ffa116]'
              }`}
            >
              Block #{match.id}
              {' · '}
              {match.tokenCount} tokens
              {' · '}
              L{match.rangeA[0]}–{match.rangeA[1]}
              {' ↔ '}
              L{match.rangeB[0]}–{match.rangeB[1]}
            </button>
          ))}

          {data.matches.length === 0 && (
            <p className="text-xs text-[#8a8a8a]">
              No matching regions detected.
            </p>
          )}

        </div>
      </div>

      {/* Side-by-Side Editors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* File A */}
        <div className="min-w-0 border border-[#3e3e3e] rounded-lg overflow-hidden bg-[#1e1e1e]">

          <div className="px-4 py-3 bg-[#282828] border-b border-[#3e3e3e] text-xs font-mono text-[#c7c7c7]">
            {data.fileA.name}
          </div>

          <Editor
            key={`${jobId}-${pairId}-A`}
            height="520px"
            theme="vs-dark"
            language="cpp"
            value={data.fileA.code}
            options={editorOptions}
            onMount={(editor, monaco) => {
              editorARef.current = editor
              monacoARef.current = monaco
              decsARef.current = []

              applyHighlights(
                editor,
                monaco,
                data.matches,
                'A',
                activeMatch,
                decsARef
              )
            }}
          />

        </div>

        {/* File B */}
        <div className="min-w-0 border border-[#3e3e3e] rounded-lg overflow-hidden bg-[#1e1e1e]">

          <div className="px-4 py-3 bg-[#282828] border-b border-[#3e3e3e] text-xs font-mono text-[#c7c7c7]">
            {data.fileB.name}
          </div>

          <Editor
            key={`${jobId}-${pairId}-B`}
            height="520px"
            theme="vs-dark"
            language="cpp"
            value={data.fileB.code}
            options={editorOptions}
            onMount={(editor, monaco) => {
              editorBRef.current = editor
              monacoBRef.current = monaco
              decsBRef.current = []

              applyHighlights(
                editor,
                monaco,
                data.matches,
                'B',
                activeMatch,
                decsBRef
              )
            }}
          />

        </div>

      </div>

      <p className="text-xs text-[#8a8a8a] text-center">
        Highlighted regions represent matching normalized
        code, not definitive proof of plagiarism.
      </p>

    </main>
  )
}
