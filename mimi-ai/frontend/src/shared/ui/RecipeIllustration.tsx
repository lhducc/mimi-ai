import { useId } from 'react'

export function RecipeIllustration({
  kind,
  light,
  className = '',
}: {
  kind: 'ice' | 'sugar'
  light: boolean
  className?: string
}) {
  const id = useId()
  const ice = kind === 'ice'
  const cubes = light
    ? [{ x: 21, y: 15, scale: 1 }]
    : [
        { x: 10, y: 17, scale: 0.9 },
        { x: 32, y: 17, scale: 0.9 },
        { x: 21, y: 6, scale: 1 },
      ]
  return (
    <svg className={className} viewBox="0 0 64 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-face`} x2="0.8" y2="1">
          <stop stopColor={ice ? '#f5fdff' : '#fff9ed'} />
          <stop offset="1" stopColor={ice ? '#bfdff5' : '#efd4ac'} />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="42" rx={light ? 14 : 25} ry="3" fill="#b68bc7" opacity=".15" />
      {cubes.map(({ x, y, scale }, index) => (
        <g key={index} transform={`translate(${x} ${y}) scale(${scale})`} strokeLinejoin="round">
          <path
            d="M0 8 11 2 23 8 12 15Z"
            fill={ice ? '#effcff' : '#fffaf0'}
            stroke={ice ? '#92bfd9' : '#d9b78f'}
          />
          <path
            d="M0 8 12 15 12 28 0 21Z"
            fill={`url(#${id}-face)`}
            stroke={ice ? '#92bfd9' : '#d9b78f'}
          />
          <path
            d="M12 15 23 8 23 21 12 28Z"
            fill={ice ? '#b8d4ed' : '#e8c99e'}
            stroke={ice ? '#92bfd9' : '#d9b78f'}
          />
          {ice ? (
            <path
              d="m4 11 4 2m-4 2v4m11-3 4-2"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <g fill="#cba36e" opacity=".65">
              <circle cx="5" cy="16" r=".7" />
              <circle cx="8" cy="21" r=".7" />
              <circle cx="17" cy="18" r=".7" />
              <circle cx="19" cy="13" r=".7" />
              <circle cx="10" cy="7" r=".7" />
            </g>
          )}
        </g>
      ))}
      {ice && (
        <path d="m53 5 1.5 3.5L58 10l-3.5 1.5L53 15l-1.5-3.5L48 10l3.5-1.5Z" fill="#b37acb" />
      )}
    </svg>
  )
}
