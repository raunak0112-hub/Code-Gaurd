import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UploadCloud,
  FileCode,
  X,
  Sliders,
  Loader2,
  ShieldCheck
} from 'lucide-react'

import { uploadSubmissions } from '../api/client'

const ALLOWED_EXT = [
  '.cpp', '.cc', '.cxx', '.hpp', '.h'
]

const MAX_FILES = 60
const MAX_FILE_SIZE = 16 * 1024

export default function UploadPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [files, setFiles] = useState([])
  const [baseCodeFile, setBaseCodeFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [kSize, setKSize] = useState(5)
  const [windowSize, setWindowSize] = useState(4)
  const [threshold, setThreshold] = useState(75)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addFiles = (incoming) => {
    if (loading) return

    setError('')

    const selected = Array.from(incoming)

    const invalid = selected.some(file =>
      !ALLOWED_EXT.some(ext =>
        file.name.toLowerCase().endsWith(ext)
      )
    )

    if (invalid) {
      setError('Only C++ source files are supported.')
      return
    }

    if (selected.some(f => f.size > MAX_FILE_SIZE)) {
      setError('Maximum file size is 16 KB.')
      return
    }

    if (files.length + selected.length > MAX_FILES) {
      setError(`You can upload a maximum of ${MAX_FILES} files.`)
      return
    }

    setFiles(prev => [...prev, ...selected])
  }

  const removeFile = (index) => {
    setFiles(prev =>
      prev.filter((_, i) => i !== index)
    )
    setError('')
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)

    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (loading) return

    if (files.length < 2 || files.length > MAX_FILES) {
      setError(`Upload between 2 and ${MAX_FILES} C++ files.`)
      return
    }

    setError('')
    setLoading(true)

    try {
      const formData = new FormData()

      files.forEach(file =>
        formData.append('files', file)
      )

      formData.append('k', kSize)
      formData.append('windowSize', windowSize)
      formData.append(
        'threshold',
        (threshold / 100).toFixed(2)
      )

      if (baseCodeFile) {
        const baseCode = await baseCodeFile.text()

        if (!baseCode.trim() || baseCode.includes('\0')) {
          throw new Error('Base code must contain valid, non-empty text.')
        }

        formData.append('baseCode', baseCode)
      }

      const { jobId } = await uploadSubmissions(formData)

      navigate(`/results/${jobId}`)

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Analysis failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">

      {/* Page Heading */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-white">
          New Plagiarism Check
        </h1>

        <p className="text-sm text-[#a3a3a3] mt-1">
          Upload C++ source files to run token normalization,
          Winnowing fingerprinting and similarity analysis.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-5"
      >

        {/* Upload Section */}
        <div className="lg:col-span-2 space-y-4">

          <div
            onDragOver={(e) => {
              e.preventDefault()
              if (!loading) setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => {
              if (!loading) fileInputRef.current?.click()
            }}
            className={`border border-dashed rounded-lg p-10
              text-center cursor-pointer transition ${
                dragging
                  ? 'border-[#ffa116] bg-[#ffa116]/5'
                  : 'border-[#454545] bg-[#282828] hover:border-[#666666]'
              }`}
          >
            <UploadCloud className="w-9 h-9 text-[#ffa116] mx-auto mb-3" />

            <p className="text-sm text-[#eff1f6] font-medium">
              Drag & drop C++ files or click to browse
            </p>

            <p className="text-xs text-[#8a8a8a] mt-2">
              Supports .cpp, .cc, .cxx, .hpp, .h
            </p>

            <p className="text-xs text-[#8a8a8a] mt-1">
              2–{MAX_FILES} files · Maximum 16 KB per file
            </p>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              disabled={loading}
              accept={ALLOWED_EXT.join(',')}
              onClick={e => e.stopPropagation()}
              onChange={e => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
              className="hidden"
            />
          </div>

          {/* Selected Files */}
          {files.length > 0 && (
            <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-4">

              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-[#eff1f6]">
                  Selected Files ({files.length}/{MAX_FILES})
                </span>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setFiles([])
                    setError('')
                  }}
                  className="text-xs text-[#ef4743] hover:underline cursor-pointer disabled:opacity-50"
                >
                  Clear all
                </button>
              </div>

              <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1">

                {files.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="flex items-center justify-between bg-[#1f1f1f] border border-[#333333] px-3 py-2 rounded-md text-sm"
                  >
                    <div className="flex items-center gap-2 truncate">

                      <FileCode className="w-4 h-4 text-[#ffa116] shrink-0" />

                      <span className="truncate font-mono text-xs text-[#eff1f6]">
                        {file.name}
                      </span>

                      <span className="text-xs text-[#7a7a7a] shrink-0">
                        {(file.size / 1024).toFixed(1)} KB
                      </span>

                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => removeFile(index)}
                      className="text-[#8a8a8a] hover:text-[#ef4743] ml-2 cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </li>
                ))}

              </ul>
            </div>
          )}

          {/* Optional Base Code */}
          <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-4 space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Base Code Exclusion (Optional)
            </h2>

            <p className="text-xs text-[#a3a3a3]">
              Upload the instructor-provided starter template.
              Matching prefixes will be excluded from similarity analysis.
              Maximum 16 KB. This file does not count as a submission.
            </p>

            <input
              type="file"
              accept={ALLOWED_EXT.join(',')}
              disabled={loading}
              onChange={e => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return

                if (
                  file.size === 0 ||
                  file.size > MAX_FILE_SIZE ||
                  !ALLOWED_EXT.some(ext =>
                    file.name.toLowerCase().endsWith(ext)
                  )
                ) {
                  setError('Invalid base code file. Choose a non-empty C++ file up to 16 KB.')
                  return
                }

                setBaseCodeFile(file)
                setError('')
              }}
              className="text-xs text-[#a3a3a3] w-full"
            />

            {baseCodeFile && (
              <div className="flex items-center justify-between gap-2 bg-[#1a1a1a] rounded-md p-3">
                <span className="text-xs font-mono text-[#ffa116] truncate">
                  {baseCodeFile.name}
                </span>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setBaseCodeFile(null)
                    setError('')
                  }}
                  className="text-xs text-[#ef4743] shrink-0"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Errors */}
          {error && (
            <div className="bg-[#ef4743]/10 border border-[#ef4743]/40 text-[#ef4743] text-sm px-4 py-3 rounded-md">
              {error}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-4">

              <div className="flex items-center gap-3 text-[#ffa116]">
                <Loader2 className="w-5 h-5 animate-spin" />

                <span className="text-sm font-medium">
                  Analyzing submissions...
                </span>
              </div>

              <p className="text-xs text-[#a3a3a3] mt-2">
                Generating fingerprints and comparing source files.
              </p>

            </div>
          )}

        </div>

        {/* Detection Settings */}
        <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-5 space-y-5 h-fit">

          <div className="flex items-center gap-2 text-sm text-white font-semibold border-b border-[#383838] pb-3">
            <Sliders className="w-4 h-4 text-[#ffa116]" />
            <span>Detection Settings</span>
          </div>

          {/* Language */}
          <div>
            <label className="block text-xs text-[#a3a3a3] mb-1.5">
              Language
            </label>

            <div className="w-full bg-[#1a1a1a] border border-[#3e3e3e] rounded-md px-3 py-2 text-sm text-[#eff1f6]">
              C++
            </div>
          </div>

          {/* k-gram Size */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#a3a3a3]">
                k-gram size (k)
              </span>

              <span className="text-[#ffa116] font-mono">
                {kSize}
              </span>
            </div>

            <input
              type="range"
              min="3"
              max="12"
              disabled={loading}
              value={kSize}
              onChange={e => setKSize(Number(e.target.value))}
              className="w-full accent-[#ffa116]"
            />
          </div>

          {/* Winnowing Window */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#a3a3a3]">
                Winnowing window (w)
              </span>

              <span className="text-[#ffa116] font-mono">
                {windowSize}
              </span>
            </div>

            <input
              type="range"
              min="2"
              max="20"
              disabled={loading}
              value={windowSize}
              onChange={e =>
                setWindowSize(Number(e.target.value))
              }
              className="w-full accent-[#ffa116]"
            />
          </div>

          {/* Threshold */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#a3a3a3]">
                Flag Threshold
              </span>

              <span className="text-[#ffa116] font-mono">
                {threshold}%
              </span>
            </div>

            <input
              type="range"
              min="10"
              max="95"
              step="5"
              disabled={loading}
              value={threshold}
              onChange={e =>
                setThreshold(Number(e.target.value))
              }
              className="w-full accent-[#ffa116]"
            />
          </div>

          {/* Comparison Count */}
          <div className="bg-[#1a1a1a] border border-[#3e3e3e] rounded-md p-3">

            <p className="text-xs text-[#a3a3a3]">
              Pairwise comparisons
            </p>

            <p className="text-xl font-semibold text-white mt-1">
              {files.length * (files.length - 1) / 2}
            </p>

          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || files.length < 2}
            className="w-full flex items-center justify-center gap-2 bg-[#2cbb5d] hover:bg-[#26a350] disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-md transition cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}

            {loading
              ? 'Analyzing...'
              : 'Run Plagiarism Check'}
          </button>

          <p className="text-[11px] text-[#8a8a8a] text-center">
            Similarity indicates potential copying, not proof
            of plagiarism.
          </p>

        </div>
      </form>
    </main>
  )
}
