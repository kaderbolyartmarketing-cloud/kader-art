'use client'

import { useId, useMemo } from 'react'
import CENTROIDS from '@/lib/analytics/data/country-centroids.json'
import { formatNumber } from '@/lib/analytics/queries'

export type GeographyCountryRow = {
  country_code: string
  visits: number
  country_name: string
}

type Props = {
  countries: GeographyCountryRow[]
  totalVisits: number
}

const VIEW_W = 800
const VIEW_H = 400

function project(lat: number, lon: number) {
  const x = ((lon + 180) / 360) * VIEW_W
  const y = ((90 - lat) / 180) * VIEW_H
  return { x, y }
}

/** Interpolate #e5e7eb → #1f2937 by ratio 0..1 */
function fillForRatio(t: number) {
  const r = Math.round(229 + (31 - 229) * t)
  const g = Math.round(231 + (41 - 231) * t)
  const b = Math.round(235 + (55 - 235) * t)
  return `rgb(${r},${g},${b})`
}

/**
 * Equirectangular bubble map: each country with a known ISO code is placed at
 * its geographic centroid; size and fill reflect visit volume vs the top country in range.
 */
export function GeographyVisitsMap({ countries, totalVisits }: Props) {
  const gradId = useId().replace(/:/g, '')

  const { plotted, maxVisits, unknownVisits, skippedCodes } = useMemo(() => {
    const centroids = CENTROIDS as unknown as Record<string, readonly [number, number]>
    let unknownVisits = 0
    const rows = countries.filter((c) => {
      const code = (c.country_code || '').trim()
      if (!code || code === 'Unknown') {
        unknownVisits += c.visits
        return false
      }
      return true
    })
    const maxV = Math.max(1, ...rows.map((r) => r.visits))
    const skippedCodes: string[] = []
    const plotted: Array<{
      code: string
      name: string
      visits: number
      x: number
      y: number
      r: number
      fill: string
    }> = []

    for (const row of rows) {
      const code = row.country_code.trim()
      const ll = centroids[code]
      if (!ll) {
        skippedCodes.push(code)
        continue
      }
      const [lat, lon] = ll
      const { x, y } = project(lat, lon)
      const ratio = row.visits / maxV
      const r = 5 + Math.sqrt(ratio) * 26
      plotted.push({
        code,
        name: row.country_name,
        visits: row.visits,
        x,
        y,
        r: Math.min(r, 34),
        fill: fillForRatio(ratio),
      })
    }

    plotted.sort((a, b) => a.visits - b.visits)

    return {
      plotted,
      maxVisits: rows.length ? Math.max(...rows.map((r) => r.visits)) : 0,
      unknownVisits,
      skippedCodes,
    }
  }, [countries])

  if (totalVisits === 0) {
    return (
      <div className="admin-geography-map admin-geography-map--empty rounded-lg border border-gray-200 bg-slate-50 px-4 py-12 text-center text-sm text-gray-600">
        No visits in this period — country map will appear once sessions include a country code.
      </div>
    )
  }

  const longitudes = [-180, -120, -60, 0, 60, 120, 180]
  const latitudes = [-60, -30, 0, 30, 60]

  return (
    <div className="admin-geography-map">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="admin-world-map"
        role="img"
        aria-label={`World map of visits by country, ${formatNumber(totalVisits)} total visits`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
        </defs>
        <rect width={VIEW_W} height={VIEW_H} fill={`url(#${gradId})`} />

        {longitudes.map((lon) => {
          const x = ((lon + 180) / 360) * VIEW_W
          return (
            <line
              key={`lon-${lon}`}
              x1={x}
              y1={0}
              x2={x}
              y2={VIEW_H}
              stroke="#cbd5e1"
              strokeWidth={lon === 0 ? 0.9 : 0.45}
              opacity={0.65}
            />
          )
        })}
        {latitudes.map((lat) => {
          const y = ((90 - lat) / 180) * VIEW_H
          return (
            <line
              key={`lat-${lat}`}
              x1={0}
              y1={y}
              x2={VIEW_W}
              y2={y}
              stroke="#cbd5e1"
              strokeWidth={lat === 0 ? 0.9 : 0.45}
              opacity={0.65}
            />
          )
        })}

        {plotted.map((p) => (
          <g key={p.code}>
            <circle
              cx={p.x}
              cy={p.y}
              r={p.r}
              fill={p.fill}
              stroke="#ffffff"
              strokeWidth={1.5}
              opacity={0.95}
            >
              <title>
                {p.name} ({p.code}): {formatNumber(p.visits)} visits
              </title>
            </circle>
          </g>
        ))}
      </svg>

      {plotted.length > 0 && (
        <div className="admin-geography-map-legend">
          <span className="admin-geography-legend-min">0</span>
          <div className="admin-geography-legend-gradient" aria-hidden />
          <span className="admin-geography-legend-max">{formatNumber(Math.max(maxVisits, 1))}</span>
        </div>
      )}
      <p className="mt-2 text-xs text-gray-500">
        Bubble size and color scale to the busiest country in this date range (darker and larger = more visits). Hover a
        bubble for details.
      </p>
      {unknownVisits > 0 && (
        <p className="mt-1 text-xs text-gray-500">
          {formatNumber(unknownVisits)} visit{unknownVisits === 1 ? '' : 's'} not shown (unknown location).
        </p>
      )}
      {skippedCodes.length > 0 && (
        <p className="mt-1 text-xs text-amber-700">
          No map position for ISO code{skippedCodes.length > 1 ? 's' : ''}: {skippedCodes.join(', ')} — still listed in
          the table below.
        </p>
      )}
      {plotted.length === 0 && totalVisits > 0 && (
        <p className="mt-1 text-xs text-gray-600">No plottable country codes — see the table below.</p>
      )}
    </div>
  )
}
