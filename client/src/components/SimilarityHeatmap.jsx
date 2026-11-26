import { useNavigate } from 'react-router-dom'

function getCellStyle(score, isSelf) {
  if (isSelf) return 'bg-[#1f1f1f] text-[#555555] cursor-default'
  if (!Number.isFinite(score)) return 'bg-[#333333] text-[#8a8a8a] cursor-pointer'
  if (score >= 0.75) return 'bg-[#ef4743]/85 hover:bg-[#ef4743] text-white font-semibold cursor-pointer'
  if (score >= 0.5) return 'bg-[#ffc01e]/85 hover:bg-[#ffc01e] text-[#1a1a1a] font-semibold cursor-pointer'
  if (score >= 0.25) return 'bg-[#2cbb5d]/30 hover:bg-[#2cbb5d]/45 text-[#2cbb5d] cursor-pointer'
  return 'bg-[#1f1f1f] hover:bg-[#333333] text-[#8a8a8a] cursor-pointer'
}

export default function SimilarityHeatmap({ jobId, files, matrix, pairs }) {
  const navigate = useNavigate()

  const handleCellClick = (i, j) => {
    if (i === j) return
    const idA = files[i].id
    const idB = files[j].id
    const match = pairs.find(
      (p) =>
        (p.fileA.id === idA && p.fileB.id === idB) ||
        (p.fileA.id === idB && p.fileB.id === idA)
    )
    if (match) navigate(`/compare/${jobId}/${match.pairId}`)
  }

  return (
    <div className="bg-[#282828] border border-[#3e3e3e] rounded-lg p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-base font-semibold text-white">Pairwise Review Score Matrix</h2>
        <div className="flex items-center gap-3 text-xs text-[#a3a3a3]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#1f1f1f] border border-[#3e3e3e]" /> &lt;25%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#2cbb5d]/40" /> 25–49%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#ffc01e]/85" /> 50–74%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#ef4743]/85" /> 75%+
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-[#8a8a8a] font-medium">File</th>
              {files.map((f) => (
                <th
                  key={f.id}
                  title={f.name}
                  className="p-2 text-center text-[#c7c7c7] font-mono max-w-[120px] truncate"
                >
                  {f.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {files.map((rowFile, i) => (
              <tr key={rowFile.id}>
                <td
                  title={rowFile.name}
                  className="p-2 text-[#c7c7c7] font-mono max-w-[150px] truncate"
                >
                  {rowFile.name}
                </td>
                {matrix[i].map((score, j) => (
                  <td key={`${i}-${j}`} className="p-0">
                    <button
                      type="button"
                      disabled={i === j}
                      onClick={() => handleCellClick(i, j)}
                      title={ i === j ? 'Self comparison' : `${rowFile.name} vs ${files[j].name}`}
                      className={`w-full h-9 rounded-sm transition font-mono ${getCellStyle(
                      score,
                      i === j
                )}`}>
                {i === j ? '—' : Number.isFinite(score) ? `${(score * 100).toFixed(1)}%`: 'N/A'}
                  </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}