import React, { useRef, useState, useEffect } from 'react'
import { yzeRoll } from '../../lib/rolls'

type Token = { id: string, name: string, x: number, y: number, hp: number, color: string }
type GridPoint = { gx: number, gy: number }
type TileKind = 'void' | 'deck' | 'bulkhead' | 'hazard' | 'liquid' | 'tech'
type MapTool = 'paint' | 'erase' | 'line' | 'rect' | 'segment'
type SegmentKind = 'wall' | 'door' | 'cover'
type MapSegment = { id: string, a: GridPoint, b: GridPoint, kind: SegmentKind }
type CornerJoin = { point: GridPoint, segmentCount: number, kinds: SegmentKind[] }

const staticImageModules = import.meta.glob('/assets/**/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default'
}) as Record<string, string>

const STATIC_IMAGE_OPTIONS = Object.entries(staticImageModules)
  .map(([path, src]) => {
    const shortPath = path.replace(/^\/assets\//, '')
    return { src, path: shortPath, label: shortPath }
  })
  .sort((a, b) => a.path.localeCompare(b.path))

const TILE_STYLES: Record<TileKind, { label: string, fill: string, stroke: string }> = {
  void: { label: 'Void', fill: 'rgba(8,12,18,0.18)', stroke: 'rgba(80,120,160,0.12)' },
  deck: { label: 'Deck', fill: 'rgba(90,130,150,0.35)', stroke: 'rgba(140,220,255,0.35)' },
  bulkhead: { label: 'Bulkhead', fill: 'rgba(140,120,85,0.45)', stroke: 'rgba(230,200,140,0.45)' },
  hazard: { label: 'Hazard', fill: 'rgba(180,60,45,0.50)', stroke: 'rgba(255,140,110,0.50)' },
  liquid: { label: 'Liquid', fill: 'rgba(35,90,140,0.45)', stroke: 'rgba(120,190,255,0.45)' },
  tech: { label: 'Tech', fill: 'rgba(70,145,80,0.42)', stroke: 'rgba(150,240,170,0.45)' }
}

function createGrid(cols: number, rows: number, fill: TileKind = 'void'): TileKind[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => fill))
}

function cloneGrid(grid: TileKind[][]): TileKind[][] {
  return grid.map((row) => [...row])
}

function bresenham(start: GridPoint, end: GridPoint): GridPoint[] {
  const points: GridPoint[] = []
  let x0 = start.gx
  let y0 = start.gy
  const x1 = end.gx
  const y1 = end.gy
  const dx = Math.abs(x1 - x0)
  const sx = x0 < x1 ? 1 : -1
  const dy = -Math.abs(y1 - y0)
  const sy = y0 < y1 ? 1 : -1
  let err = dx + dy

  while(true){
    points.push({ gx: x0, gy: y0 })
    if(x0 === x1 && y0 === y1) break
    const e2 = 2 * err
    if(e2 >= dy){ err += dy; x0 += sx }
    if(e2 <= dx){ err += dx; y0 += sy }
  }

  return points
}

export default function SkirmishBuilder({ chars }: any){
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const [mapUrl, setMapUrl] = useState<string | null>(null)
  const [selectedAssetMap, setSelectedAssetMap] = useState<string>('')

  const [tokens, setTokens] = useState<Token[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mode, setMode] = useState<'select'|'add'|'move'|'obstacle'>('select')
  const [editorMode, setEditorMode] = useState<'tokens' | 'map'>('tokens')

  const [mapTool, setMapTool] = useState<MapTool>('paint')
  const [segmentKind, setSegmentKind] = useState<SegmentKind>('wall')
  const [selectedTile, setSelectedTile] = useState<TileKind>('deck')

  const [gridSize, setGridSize] = useState<number>(32)
  const [gridCols, setGridCols] = useState<number>(40)
  const [gridRows, setGridRows] = useState<number>(18)
  const [gridColsInput, setGridColsInput] = useState<number>(40)
  const [gridRowsInput, setGridRowsInput] = useState<number>(18)

  const [tileGrid, setTileGrid] = useState<TileKind[][]>(() => createGrid(40, 18))
  const [mapSegments, setMapSegments] = useState<MapSegment[]>([])
  const [lineStart, setLineStart] = useState<GridPoint | null>(null)
  const [segmentStart, setSegmentStart] = useState<GridPoint | null>(null)
  const [paintActive, setPaintActive] = useState(false)

  const [message, setMessage] = useState<string>('')
  const dragRef = useRef<{ id: string, offsetX: number, offsetY: number } | null>(null)
  const [obstacles, setObstacles] = useState<Record<string, boolean>>({})

  const [charsState, setCharsState] = useState<any[]>([])
  const charsRef = chars || charsState
  const [attackerCharId, setAttackerCharId] = useState<string | null>(null)
  const [selectedWeaponId, setSelectedWeaponId] = useState<string | null>(null)
  const [pushAttack, setPushAttack] = useState<boolean>(false)

  useEffect(()=>{
    draw()
    window.addEventListener('resize', draw)
    return ()=> window.removeEventListener('resize', draw)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapUrl, tokens, selectedId, obstacles, tileGrid, mapSegments, gridCols, gridRows, gridSize, lineStart, segmentStart])

  useEffect(()=>{
    try{ const s = localStorage.getItem('alien-tape:tokens'); if(s) setTokens(JSON.parse(s)) }catch(_e){}
    try{ const c = localStorage.getItem('alien-tape:characters'); if(c) setCharsState(JSON.parse(c)) }catch(_e){}
    try{ const o = localStorage.getItem('alien-tape:obstacles'); if(o) setObstacles(JSON.parse(o)) }catch(_e){}
    try{ const m = localStorage.getItem('alien-tape:mapUrl'); if(m) setMapUrl(m || null) }catch(_e){}
    try{
      const raw = localStorage.getItem('alien-tape:mapBuilder:v1')
      if(raw){
        const parsed = JSON.parse(raw)
        const nextCols = Math.max(8, Number(parsed.cols) || 40)
        const nextRows = Math.max(8, Number(parsed.rows) || 18)
        const nextGridSize = Math.max(16, Math.min(64, Number(parsed.cell) || 32))
        setGridCols(nextCols)
        setGridRows(nextRows)
        setGridColsInput(nextCols)
        setGridRowsInput(nextRows)
        setGridSize(nextGridSize)
        if(Array.isArray(parsed.tiles)) setTileGrid(parsed.tiles)
        if(Array.isArray(parsed.segments)) setMapSegments(parsed.segments)
      }
    }catch(_e){}
  }, [])

  useEffect(()=>{
    const el = document.getElementById('terminal-status')
    if(el) el.textContent = message
  }, [message])

  useEffect(()=>{ try{ localStorage.setItem('alien-tape:tokens', JSON.stringify(tokens)) }catch(_e){} }, [tokens])
  useEffect(()=>{ try{ localStorage.setItem('alien-tape:obstacles', JSON.stringify(obstacles)) }catch(_e){} }, [obstacles])
  useEffect(()=>{ try{ localStorage.setItem('alien-tape:mapUrl', mapUrl || '') }catch(_e){} }, [mapUrl])
  useEffect(()=>{
    try{
      localStorage.setItem('alien-tape:mapBuilder:v1', JSON.stringify({
        cols: gridCols,
        rows: gridRows,
        cell: gridSize,
        tiles: tileGrid,
        segments: mapSegments
      }))
    }catch(_e){}
  }, [gridCols, gridRows, gridSize, tileGrid, mapSegments])

  function setMapFromFile(f: File | null){
    if(!f) return
    const url = URL.createObjectURL(f)
    setMapUrl(url)
    setMessage(`Loaded map from file: ${f.name}`)
  }

  function setMapFromAsset(src: string){
    if(!src) return
    setMapUrl(src)
    setSelectedAssetMap(src)
    const option = STATIC_IMAGE_OPTIONS.find((x) => x.src === src)
    setMessage(`Loaded map from assets: ${option?.path || 'image'}`)
  }

  function clearMapBackground(){
    setMapUrl(null)
    setSelectedAssetMap('')
    setMessage('Cleared map background image')
  }

  function addTokenAt(x: number, y: number){
    const id = Math.random().toString(36).slice(2, 9)
    const color = ['#ff66cc', '#66ffdd', '#ffd166', '#88aaff'][tokens.length % 4]
    const t: Token = { id, name: `T${tokens.length + 1}`, x, y, hp: 10, color }
    setTokens(ts => [...ts, t])
    setSelectedId(id)
  }

  function screenToWorld(canvas: HTMLCanvasElement, e: React.PointerEvent){
    const rect = canvas.getBoundingClientRect()
    const sx = canvas.width / Math.max(1, rect.width)
    const sy = canvas.height / Math.max(1, rect.height)
    return {
      x: Math.round((e.clientX - rect.left) * sx),
      y: Math.round((e.clientY - rect.top) * sy)
    }
  }

  function toGridPoint(x: number, y: number): GridPoint {
    return {
      gx: Math.max(0, Math.min(gridCols - 1, Math.floor(x / gridSize))),
      gy: Math.max(0, Math.min(gridRows - 1, Math.floor(y / gridSize)))
    }
  }

  function applyTileAt(point: GridPoint, tile: TileKind){
    setTileGrid(prev => {
      const next = cloneGrid(prev)
      if(!next[point.gy] || next[point.gy][point.gx] == null) return prev
      next[point.gy][point.gx] = tile
      return next
    })
  }

  function applyTileLine(a: GridPoint, b: GridPoint, tile: TileKind){
    const points = bresenham(a, b)
    setTileGrid(prev => {
      const next = cloneGrid(prev)
      for(const p of points){
        if(next[p.gy] && next[p.gy][p.gx] != null) next[p.gy][p.gx] = tile
      }
      return next
    })
  }

  function applyTileRect(a: GridPoint, b: GridPoint, tile: TileKind){
    const minX = Math.min(a.gx, b.gx)
    const maxX = Math.max(a.gx, b.gx)
    const minY = Math.min(a.gy, b.gy)
    const maxY = Math.max(a.gy, b.gy)
    setTileGrid(prev => {
      const next = cloneGrid(prev)
      for(let gy = minY; gy <= maxY; gy++){
        for(let gx = minX; gx <= maxX; gx++){
          if(next[gy] && next[gy][gx] != null) next[gy][gx] = tile
        }
      }
      return next
    })
  }

  function addSegment(a: GridPoint, b: GridPoint){
    const id = Math.random().toString(36).slice(2, 10)
    setMapSegments(prev => [...prev, { id, a, b, kind: segmentKind }])
  }

  function getCornerJoins(): CornerJoin[] {
    const cornersMap: Record<string, { kinds: Set<SegmentKind>, count: number }> = {}
    
    mapSegments.forEach(seg => {
      const aKey = `${seg.a.gx},${seg.a.gy}`
      const bKey = `${seg.b.gx},${seg.b.gy}`
      
      if (!cornersMap[aKey]) cornersMap[aKey] = { kinds: new Set(), count: 0 }
      if (!cornersMap[bKey]) cornersMap[bKey] = { kinds: new Set(), count: 0 }
      
      cornersMap[aKey].kinds.add(seg.kind)
      cornersMap[aKey].count += 1
      cornersMap[bKey].kinds.add(seg.kind)
      cornersMap[bKey].count += 1
    })

    return Object.entries(cornersMap)
      .filter(([_, data]) => data.count > 1)
      .map(([key, data]) => {
        const [gx, gy] = key.split(',').map(Number)
        return {
          point: { gx, gy },
          segmentCount: data.count,
          kinds: Array.from(data.kinds)
        }
      })
  }

  function distancePointToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number){
    const dx = x2 - x1
    const dy = y2 - y1
    if(dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1)
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)))
    const cx = x1 + t * dx
    const cy = y1 + t * dy
    return Math.hypot(px - cx, py - cy)
  }

  function eraseAt(point: GridPoint){
    applyTileAt(point, 'void')
    const px = point.gx * gridSize + Math.floor(gridSize / 2)
    const py = point.gy * gridSize + Math.floor(gridSize / 2)
    setMapSegments(prev => prev.filter((seg) => {
      const x1 = seg.a.gx * gridSize + Math.floor(gridSize / 2)
      const y1 = seg.a.gy * gridSize + Math.floor(gridSize / 2)
      const x2 = seg.b.gx * gridSize + Math.floor(gridSize / 2)
      const y2 = seg.b.gy * gridSize + Math.floor(gridSize / 2)
      return distancePointToSegment(px, py, x1, y1, x2, y2) > gridSize * 0.35
    }))
  }

  function onCanvasPointerDown(e: React.PointerEvent){
    const canvas = canvasRef.current
    if(!canvas) return
    const { x, y } = screenToWorld(canvas, e)

    if(editorMode === 'map'){
      const point = toGridPoint(x, y)
      if(mapTool === 'paint'){
        applyTileAt(point, selectedTile)
        setPaintActive(true)
        setMessage(`Painted ${TILE_STYLES[selectedTile].label}`)
        return
      }
      if(mapTool === 'erase'){
        eraseAt(point)
        setPaintActive(true)
        setMessage('Erased tile/nearby segment')
        return
      }
      if(mapTool === 'line'){
        if(!lineStart){
          setLineStart(point)
          setMessage('Line start selected. Click second point.')
        } else {
          applyTileLine(lineStart, point, selectedTile)
          setLineStart(null)
          setMessage(`Applied line with ${TILE_STYLES[selectedTile].label}`)
        }
        return
      }
      if(mapTool === 'rect'){
        if(!lineStart){
          setLineStart(point)
          setMessage('Rectangle start selected. Click opposite corner.')
        } else {
          applyTileRect(lineStart, point, selectedTile)
          setLineStart(null)
          setMessage(`Applied rectangle with ${TILE_STYLES[selectedTile].label}`)
        }
        return
      }
      if(mapTool === 'segment'){
        if(!segmentStart){
          setSegmentStart(point)
          setMessage(`Segment start selected (${segmentKind}). Click endpoint.`)
        } else {
          addSegment(segmentStart, point)
          setSegmentStart(null)
          setMessage(`Added ${segmentKind} segment`)
        }
        return
      }
    }

    if(mode === 'add'){
      addTokenAt(x, y)
      setMessage('Token added')
      return
    }

    if(mode === 'obstacle'){
      const cell = gridSize
      const gx = Math.max(0, Math.floor(x / cell))
      const gy = Math.max(0, Math.floor(y / cell))
      const key = `${gx},${gy}`
      setObstacles(o => {
        const n = { ...o }
        if(n[key]) delete n[key]
        else n[key] = true
        return n
      })
      setMessage('Toggled obstacle')
      return
    }

    const found = tokens.find(t => Math.hypot(t.x - x, t.y - y) < Math.max(14, gridSize * 0.45))
    if(found){
      setSelectedId(found.id)
      setMessage(`Selected ${found.name}`)
      if(mode === 'move'){
        dragRef.current = { id: found.id, offsetX: x - found.x, offsetY: y - found.y }
        canvas.setPointerCapture(e.pointerId)
      }
      return
    }

    if(mode === 'move' && selectedId){
      pathMove(selectedId, { x, y })
    }
  }

  function onCanvasPointerMove(e: React.PointerEvent){
    const canvas = canvasRef.current
    if(!canvas) return
    const { x, y } = screenToWorld(canvas, e)

    if(editorMode === 'map' && paintActive){
      const point = toGridPoint(x, y)
      if(mapTool === 'paint') applyTileAt(point, selectedTile)
      if(mapTool === 'erase') eraseAt(point)
      return
    }

    if(!dragRef.current) return
    const id = dragRef.current.id
    const offX = dragRef.current.offsetX
    const offY = dragRef.current.offsetY
    setTokens(ts => ts.map(t => t.id === id ? { ...t, x: x - offX, y: y - offY } : t))
  }

  function onCanvasPointerUp(e: React.PointerEvent){
    setPaintActive(false)
    if(dragRef.current){
      dragRef.current = null
      const cv = canvasRef.current
      cv?.releasePointerCapture(e.pointerId)
      setMessage('Drag ended')
    }
  }

  function resetBuilderAnchors(){
    setLineStart(null)
    setSegmentStart(null)
  }

  function resizeGrid(){
    const nextCols = Math.max(8, Math.min(120, Number(gridColsInput) || 40))
    const nextRows = Math.max(8, Math.min(80, Number(gridRowsInput) || 18))
    setTileGrid(prev => {
      const next = createGrid(nextCols, nextRows)
      const h = Math.min(prev.length, nextRows)
      const w = Math.min((prev[0] || []).length, nextCols)
      for(let y = 0; y < h; y++){
        for(let x = 0; x < w; x++) next[y][x] = prev[y][x]
      }
      return next
    })
    setGridCols(nextCols)
    setGridRows(nextRows)
    setMapSegments(prev => prev.filter(seg => seg.a.gx < nextCols && seg.b.gx < nextCols && seg.a.gy < nextRows && seg.b.gy < nextRows))
    setObstacles(prev => {
      const next: Record<string, boolean> = {}
      Object.keys(prev).forEach(k => {
        const [gx, gy] = k.split(',').map(Number)
        if(gx >= 0 && gy >= 0 && gx < nextCols && gy < nextRows) next[k] = true
      })
      return next
    })
    setMessage(`Resized grid to ${nextCols}x${nextRows}`)
  }

  function fillGrid(tile: TileKind){
    setTileGrid(createGrid(gridCols, gridRows, tile))
    setMessage(`Filled map with ${TILE_STYLES[tile].label}`)
  }

  function clearBuilder(){
    setTileGrid(createGrid(gridCols, gridRows, 'void'))
    setMapSegments([])
    setObstacles({})
    resetBuilderAnchors()
    setMessage('Cleared tile map, segments, and obstacles')
  }

  function autoCleanTiles(){
    const dirs = [-1, 0, 1]
    setTileGrid(prev => {
      const next = cloneGrid(prev)
      for(let y = 0; y < gridRows; y++){
        for(let x = 0; x < gridCols; x++){
          const counts: Record<TileKind, number> = {
            void: 0,
            deck: 0,
            bulkhead: 0,
            hazard: 0,
            liquid: 0,
            tech: 0
          }
          for(const dy of dirs){
            for(const dx of dirs){
              const nx = x + dx
              const ny = y + dy
              if(nx < 0 || ny < 0 || nx >= gridCols || ny >= gridRows) continue
              const t = prev[ny][nx] || 'void'
              counts[t] = (counts[t] || 0) + 1
            }
          }
          let dominant: TileKind = prev[y][x] || 'void'
          let dominantCount = -1
          ;(Object.keys(counts) as TileKind[]).forEach((k) => {
            if(k === 'void') return
            if(counts[k] > dominantCount){
              dominant = k
              dominantCount = counts[k]
            }
          })

          const current = prev[y][x] || 'void'
          if(current === 'void' && dominantCount >= 5) next[y][x] = dominant
          else if(current !== 'void' && dominant !== current && dominantCount >= 6) next[y][x] = dominant
        }
      }
      return next
    })
    setMessage('Auto-clean pass complete')
  }

  function draw(){
    const canvas = canvasRef.current
    const img = imgRef.current
    if(!canvas) return
    const ctx = canvas.getContext('2d')
    if(!ctx) return

    canvas.width = Math.max(1, gridCols * gridSize)
    canvas.height = Math.max(1, gridRows * gridSize)
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if(mapUrl && img){
      const iw = img.naturalWidth || img.width
      const ih = img.naturalHeight || img.height
      if(iw && ih){
        const scale = Math.max(canvas.width / iw, canvas.height / ih)
        const w = iw * scale
        const h = ih * scale
        const ox = Math.floor((canvas.width - w) / 2)
        const oy = Math.floor((canvas.height - h) / 2)
        ctx.drawImage(img, 0, 0, iw, ih, ox, oy, w, h)
      }
    }

    for(let gy = 0; gy < gridRows; gy++){
      for(let gx = 0; gx < gridCols; gx++){
        const tile = tileGrid[gy]?.[gx] || 'void'
        const style = TILE_STYLES[tile]
        if(tile !== 'void'){
          const x = gx * gridSize
          const y = gy * gridSize
          ctx.fillStyle = style.fill
          ctx.fillRect(x, y, gridSize, gridSize)
          ctx.strokeStyle = style.stroke
          ctx.strokeRect(x + 0.5, y + 0.5, gridSize - 1, gridSize - 1)
        }
      }
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.lineWidth = 1
    const cell = gridSize
    for(let x = 0; x <= canvas.width; x += cell){ ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke() }
    for(let y = 0; y <= canvas.height; y += cell){ ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke() }

    ctx.fillStyle = 'rgba(0,80,0,0.38)'
    ctx.strokeStyle = 'rgba(0,220,80,0.45)'
    Object.keys(obstacles || {}).forEach(k => {
      const [gx, gy] = k.split(',').map(Number)
      ctx.fillRect(gx * cell, gy * cell, cell, cell)
      ctx.strokeRect(gx * cell, gy * cell, cell, cell)
    })

    mapSegments.forEach((seg) => {
      const x1 = seg.a.gx * gridSize + Math.floor(gridSize / 2)
      const y1 = seg.a.gy * gridSize + Math.floor(gridSize / 2)
      const x2 = seg.b.gx * gridSize + Math.floor(gridSize / 2)
      const y2 = seg.b.gy * gridSize + Math.floor(gridSize / 2)
      if(seg.kind === 'wall') ctx.strokeStyle = 'rgba(255,235,200,0.92)'
      else if(seg.kind === 'door') ctx.strokeStyle = 'rgba(120,220,255,0.92)'
      else ctx.strokeStyle = 'rgba(170,255,120,0.92)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
    })

    // Render corner joins
    const corners = getCornerJoins()
    corners.forEach(corner => {
      const cx = corner.point.gx * gridSize + Math.floor(gridSize / 2)
      const cy = corner.point.gy * gridSize + Math.floor(gridSize / 2)
      
      // Draw corner join circle
      ctx.fillStyle = 'rgba(255,255,200,0.75)'
      ctx.strokeStyle = 'rgba(255,240,100,0.9)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(cx, cy, gridSize * 0.20, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      
      // Draw segment count indicator if multiple connections
      if(corner.segmentCount > 2) {
        ctx.fillStyle = 'rgba(255,100,100,0.85)'
        ctx.font = 'bold 10px monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(corner.segmentCount.toString(), cx, cy)
      }
    })

    if(lineStart){
      ctx.fillStyle = 'rgba(255,255,120,0.85)'
      ctx.fillRect(lineStart.gx * gridSize + 4, lineStart.gy * gridSize + 4, gridSize - 8, gridSize - 8)
    }
    if(segmentStart){
      ctx.fillStyle = 'rgba(120,220,255,0.85)'
      ctx.fillRect(segmentStart.gx * gridSize + 6, segmentStart.gy * gridSize + 6, gridSize - 12, gridSize - 12)
      // Draw snap indicator at segment start
      ctx.strokeStyle = 'rgba(120,220,255,0.6)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(segmentStart.gx * gridSize + Math.floor(gridSize / 2), segmentStart.gy * gridSize + Math.floor(gridSize / 2), gridSize * 0.35, 0, Math.PI * 2)
      ctx.stroke()
    }

    tokens.forEach(t => {
      ctx.beginPath()
      ctx.fillStyle = t.color
      ctx.strokeStyle = (t.id === selectedId) ? '#fff' : '#000'
      ctx.lineWidth = (t.id === selectedId) ? 2 : 1
      ctx.arc(t.x, t.y, Math.max(12, Math.floor(gridSize * 0.35)), 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#071017'
      ctx.font = '12px "Courier New", monospace'
      ctx.textAlign = 'center'
      ctx.fillText(`${t.name} (${t.hp})`, t.x, t.y + Math.max(18, Math.floor(gridSize * 0.75)))
    })
  }

  function pathMove(id: string, dest: { x: number, y: number }){
    const canvas = canvasRef.current
    if(!canvas) return
    const cell = gridSize
    const cols = Math.floor(canvas.width / cell)
    const rows = Math.floor(canvas.height / cell)
    const toGrid = (p: { x: number, y: number }) => ({ gx: Math.max(0, Math.min(cols - 1, Math.floor(p.x / cell))), gy: Math.max(0, Math.min(rows - 1, Math.floor(p.y / cell))) })
    const fromGrid = (g: { gx: number, gy: number }) => ({ x: g.gx * cell + Math.floor(cell / 2), y: g.gy * cell + Math.floor(cell / 2) })
    const startToken = tokens.find(t => t.id === id)
    if(!startToken) return
    const start = toGrid({ x: startToken.x, y: startToken.y })
    const goal = toGrid(dest)
    const key = (g: { gx: number, gy: number }) => `${g.gx},${g.gy}`
    const inBounds = (g: { gx: number, gy: number }) => g.gx >= 0 && g.gy >= 0 && g.gx < cols && g.gy < rows
    const isBlocked = (g: { gx: number, gy: number }) => !!obstacles[key(g)]
    const neighbors = (g: { gx: number, gy: number }) => {
      const dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }, { dx: 1, dy: 1 }, { dx: 1, dy: -1 }, { dx: -1, dy: 1 }, { dx: -1, dy: -1 }]
      return dirs.map(d => ({ gx: g.gx + d.dx, gy: g.gy + d.dy })).filter(inBounds).filter(n => !isBlocked(n))
    }
    const heuristic = (a: { gx: number, gy: number }, b: { gx: number, gy: number }) => Math.hypot(a.gx - b.gx, a.gy - b.gy)
    const startKey = key(start)
    const goalKey = key(goal)
    const openSet = new Set([startKey])
    const came: Record<string, string | null> = {}
    const gScore: Record<string, number> = {}
    const fScore: Record<string, number> = {}
    gScore[startKey] = 0
    fScore[startKey] = heuristic(start, goal)
    came[startKey] = null
    while(openSet.size){
      let currentKey: string | null = null
      let best = Infinity
      for(const k of Array.from(openSet)){
        const v = fScore[k] ?? Infinity
        if(v < best){ best = v; currentKey = k }
      }
      if(!currentKey) break
      if(currentKey === goalKey) break
      openSet.delete(currentKey)
      const [cgx, cgy] = currentKey.split(',').map(Number)
      const current = { gx: cgx, gy: cgy }
      for(const n of neighbors(current)){
        const nk = key(n)
        const tentative = (gScore[currentKey] || Infinity) + heuristic(current, n)
        if(tentative < (gScore[nk] || Infinity)){
          came[nk] = currentKey
          gScore[nk] = tentative
          fScore[nk] = tentative + heuristic(n, goal)
          openSet.add(nk)
        }
      }
    }
    if(!(came[goalKey] || startKey === goalKey)){ setMessage('No path found'); return }
    const pathGrids: { gx: number, gy: number }[] = []
    let cur: string | null = goalKey
    while(cur){
      const [gx, gy] = cur.split(',').map(Number)
      pathGrids.push({ gx, gy })
      cur = came[cur] ?? null
    }
    pathGrids.reverse()
    let i = 0
    const interval = setInterval(()=>{
      if(i >= pathGrids.length){ clearInterval(interval); setMessage('Arrived'); return }
      const p = fromGrid(pathGrids[i])
      setTokens(ts => ts.map(t => t.id === id ? { ...t, x: p.x, y: p.y } : t))
      i++
    }, 100)
  }

  function handleAttack(){
    if(!selectedId){ setMessage('Select a target token first'); return }
    const target = tokens.find(t => t.id === selectedId)
    if(!target){ setMessage('Target not found'); return }
    setMessage('Select attacker and weapon, then press Resolve Combat')
  }

  function resolveCombat(){
    if(!selectedId){ setMessage('Select target token first'); return }
    if(!attackerCharId){ setMessage('Select attacker character'); return }
    const attacker = (charsRef || []).find((c: any) => c.id === attackerCharId)
    if(!attacker){ setMessage('Attacker data missing'); return }
    const w = (attacker.weapons || []).find((x: any) => x.id === selectedWeaponId)
    if(!w){ setMessage('Select a weapon'); return }
    const targetToken = tokens.find(t => t.id === selectedId)
    if(!targetToken) return

    const r = yzeRoll(2, pushAttack ? 1 : 0)
    const successes = [...r.base.rolls, ...r.stress.rolls].filter((d: any) => d >= 5).length
    const baseDmg = w.baseDamage || 1
    let armor = 0
    const defenderChar = (charsRef || []).find((c: any) => c.name === targetToken.name)
    if(defenderChar) armor = defenderChar.armor || 0
    const dmg = Math.max(0, baseDmg + successes - armor)
    setTokens(ts => ts.map(t => t.id === targetToken.id ? { ...t, hp: Math.max(0, t.hp - dmg) } : t))
    try{
      const key = 'alien-tape:rolls'
      const cur = JSON.parse(localStorage.getItem(key) || '[]')
      cur.unshift({ ts: Date.now(), attacker: attacker.id, weapon: w.id, target: targetToken.id, roll: r, successes, dmg })
      localStorage.setItem(key, JSON.stringify(cur.slice(0, 200)))
    }catch(_e){}
    setMessage(`${attacker.name} -> ${targetToken.name}: successes=${successes}, dmg=${dmg}`)
  }

  const mapBuilderTools: Array<{ id: MapTool, label: string }> = [
    { id: 'paint', label: 'Paint Tile' },
    { id: 'erase', label: 'Erase' },
    { id: 'line', label: 'Line' },
    { id: 'rect', label: 'Rectangle' },
    { id: 'segment', label: 'Segment' }
  ]

  return (
    <div id="skirmish" className="panel skirmish-panel">
      <h3>Skirmish Simulator</h3>
      <div style={{ display:'flex', gap:8 }}>
        <div style={{ flex:1 }}>
          <div style={{ marginBottom:8 }}>
            <label>Upload Map: <input type="file" accept="image/*" onChange={(e)=>setMapFromFile(e.target.files && e.target.files[0] || null)} /></label>
          </div>
          <div style={{ display:'flex', gap:8, marginBottom:8, alignItems:'center', flexWrap:'wrap' }}>
            <select value={selectedAssetMap} onChange={e=>setMapFromAsset(e.target.value)} style={{ minWidth:260 }}>
              <option value="">Use image from assets/...</option>
              {STATIC_IMAGE_OPTIONS.map((o) => (
                <option key={o.src} value={o.src}>{o.label}</option>
              ))}
            </select>
            <button className="btn" onClick={clearMapBackground} style={{ marginTop:0 }}>Clear Background</button>
            <div style={{ fontSize:12, color:'#cfefc6' }}>Assets are auto-discovered from project assets directory.</div>
          </div>

          <div style={{ display:'flex', gap:6, marginBottom:8, flexWrap:'wrap' }}>
            <button className="btn" onClick={()=>{ setEditorMode('tokens'); resetBuilderAnchors() }} style={{ opacity: editorMode === 'tokens' ? 1 : 0.7, marginTop:0 }}>Token Mode</button>
            <button className="btn" onClick={()=>{ setEditorMode('map'); resetBuilderAnchors() }} style={{ opacity: editorMode === 'map' ? 1 : 0.7, marginTop:0 }}>Map Builder</button>
            {editorMode === 'tokens' && (
              <>
                <button className="btn" onClick={()=>setMode('select')} style={{ opacity: mode === 'select' ? 1 : 0.7, marginTop:0 }}>Select</button>
                <button className="btn" onClick={()=>setMode('add')} style={{ opacity: mode === 'add' ? 1 : 0.7, marginTop:0 }}>Add Token</button>
                <button className="btn" onClick={()=>setMode('move')} style={{ opacity: mode === 'move' ? 1 : 0.7, marginTop:0 }}>Move Token</button>
                <button className="btn" onClick={()=>setMode('obstacle')} style={{ opacity: mode === 'obstacle' ? 1 : 0.7, marginTop:0 }}>Toggle Obstacles</button>
                <button className="btn" onClick={handleAttack} style={{ marginTop:0 }}>Attack (selected)</button>
              </>
            )}
            {editorMode === 'map' && (
              <>
                {mapBuilderTools.map((t) => (
                  <button key={t.id} className="btn" onClick={()=>{ setMapTool(t.id); resetBuilderAnchors() }} style={{ opacity: mapTool === t.id ? 1 : 0.7, marginTop:0 }}>
                    {t.label}
                  </button>
                ))}
                <select value={segmentKind} onChange={e=>setSegmentKind(e.target.value as SegmentKind)}>
                  <option value="wall">Segment: Wall</option>
                  <option value="door">Segment: Door</option>
                  <option value="cover">Segment: Cover</option>
                </select>
              </>
            )}
          </div>

          {editorMode === 'map' && (
            <div className="panel" style={{ marginBottom:8 }}>
              <h4 style={{ marginTop:0 }}>Tile Builder</h4>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
                <label>Tile Size
                  <input type="number" min={16} max={64} step={4} value={gridSize} onChange={e=>setGridSize(Math.max(16, Math.min(64, Number(e.target.value) || 32)))} style={{ width:72, marginLeft:6 }} />
                </label>
                <label>Cols
                  <input type="number" min={8} max={120} value={gridColsInput} onChange={e=>setGridColsInput(Math.max(8, Number(e.target.value) || 40))} style={{ width:72, marginLeft:6 }} />
                </label>
                <label>Rows
                  <input type="number" min={8} max={80} value={gridRowsInput} onChange={e=>setGridRowsInput(Math.max(8, Number(e.target.value) || 18))} style={{ width:72, marginLeft:6 }} />
                </label>
                <button className="btn" onClick={resizeGrid} style={{ marginTop:0 }}>Apply Grid</button>
                <button className="btn" onClick={autoCleanTiles} style={{ marginTop:0 }}>Auto Clean</button>
                <button className="btn" onClick={()=>fillGrid(selectedTile)} style={{ marginTop:0 }}>Fill With Selected</button>
                <button className="btn" onClick={clearBuilder} style={{ marginTop:0 }}>Clear Builder</button>
              </div>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop:8 }}>
                {(Object.keys(TILE_STYLES) as TileKind[]).map((tile) => {
                  const style = TILE_STYLES[tile]
                  return (
                    <button
                      key={tile}
                      className="btn"
                      onClick={()=>setSelectedTile(tile)}
                      style={{
                        marginTop:0,
                        opacity: selectedTile === tile ? 1 : 0.72,
                        borderColor: style.stroke,
                        background: `linear-gradient(90deg, ${style.fill}, rgba(0,0,0,0.2))`
                      }}
                    >
                      {style.label}
                    </button>
                  )
                })}
              </div>
              <div style={{ marginTop:8, fontSize:12, color:'#cfefc6' }}>
                Paint/Erase drag continuously. Line/Rectangle/Segment use two clicks (start then end). Segments snap to grid corners. Auto Clean smooths tile clusters. Corner joins show topology.
              </div>
            </div>
          )}

          <div style={{ position:'relative', height:420 }}>
            <canvas
              ref={canvasRef}
              role="application"
              aria-label="Skirmish map canvas"
              tabIndex={0}
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onCanvasPointerMove}
              onPointerUp={onCanvasPointerUp}
              style={{ width:'100%', height:420, display:'block', borderRadius:6, touchAction:'none' }}
            />
            <img ref={imgRef} src={mapUrl || undefined} alt="map" style={{ display:'none' }} onLoad={()=>draw()} />
          </div>
        </div>

        <div style={{ width:280 }}>
          <div style={{ marginBottom:8 }} className="panel">
            <h4>Tokens</h4>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {tokens.map(t => (
                <div key={t.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <div style={{ width:14, height:14, background:t.color, borderRadius:3 }} />
                    <div>{t.name} <small>({t.hp})</small></div>
                  </div>
                  <div>
                    <button className="btn" onClick={()=>setSelectedId(t.id)} style={{ marginRight:6 }}>Select</button>
                    <button className="btn" onClick={()=>setTokens(ts=>ts.filter(x=>x.id!==t.id))}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h4>Actions</h4>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              <button className="btn" onClick={()=>{ setTokens([]); setMessage('Cleared tokens') }}>Clear Tokens</button>
              <button className="btn" onClick={()=>{ setTokens(ts=>ts.map((t,i)=>({...t, name:`P${i+1}`}))); setMessage('Renamed tokens') }}>Rename</button>
              <div style={{ display:'flex', flexDirection:'column', gap:6, marginTop:6 }}>
                <label>Attacker Character:
                  <select value={attackerCharId || ''} onChange={e=>{ setAttackerCharId(e.target.value || null); setSelectedWeaponId(null) }} style={{ width:'100%', marginTop:6 }}>
                    <option value="">- none -</option>
                    {(charsRef || []).map((c: any)=>(<option key={c.id} value={c.id}>{c.name}</option>))}
                  </select>
                </label>
                <label>Weapon:
                  <select value={selectedWeaponId || ''} onChange={e=>setSelectedWeaponId(e.target.value || null)} style={{ width:'100%', marginTop:6 }}>
                    <option value="">- none -</option>
                    {(() => {
                      const c = (charsRef || []).find((x: any)=>x.id === attackerCharId)
                      return (c?.weapons || []).map((w: any)=>(<option key={w.id} value={w.id}>{w.name} +{w.baseDamage}</option>))
                    })()}
                  </select>
                </label>
                <label style={{ display:'flex', alignItems:'center', gap:8 }}><input type="checkbox" checked={pushAttack} onChange={e=>setPushAttack(e.target.checked)} /> Push</label>
                <button className="btn" onClick={()=>resolveCombat()}>Resolve Combat</button>
              </div>
            </div>
          </div>

          <div className="panel" style={{ marginTop:8 }}>
            <h4>Status</h4>
            <div>{message}</div>
            <div style={{ marginTop:6 }}>Selected: {selectedId || '-'}</div>
            <div style={{ marginTop:6 }}>Mode: {editorMode === 'map' ? `Map Builder (${mapTool})` : `Tokens (${mode})`}</div>
            <div style={{ marginTop:6 }}>Grid: {gridCols} x {gridRows} @ {gridSize}px</div>
            <div style={{ marginTop:6 }}>Segments: {mapSegments.length}</div>
            {editorMode === 'map' && (
              <div style={{ marginTop:8, fontSize:12, color:'#ffeb99' }}>
                <strong>Topology:</strong>
                <div>Corners: {getCornerJoins().length}</div>
                {getCornerJoins().length > 0 && (
                  <div style={{ marginTop:4, fontSize:11, opacity:0.8 }}>
                    {getCornerJoins().slice(0, 3).map((c, i) => (
                      <div key={i}>({c.point.gx},{c.point.gy}): {c.segmentCount}×</div>
                    ))}
                    {getCornerJoins().length > 3 && <div>... +{getCornerJoins().length - 3} more</div>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
