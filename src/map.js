import {digits} from './persian.js'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getFile } from './store.js'
import { atPoint, spatialIndex } from './model.js'
import { esc } from './ui.js'

const paint = [
  '#d3ad79',
  '#c5ad84',
  '#9fa880',
  '#c6a691',
  '#bdaebb',
  '#cbb87d',
  '#97ac9e',
  '#b3ac81',
  '#b79278',
  '#b4af99',
]
const distinctive = {
  'roman empire': '#c8876e',
  'parthian empire': '#d6b780',
  dacia: '#b0a377',
  'germanic tribes': '#adba98',
  sarmatians: '#c9b9a2',
  'han dynasty': '#a7b593',
}
export function colorFor(name) {
  let hash = 0
  for (const ch of name.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  return distinctive[name.toLowerCase()] || paint[Math.abs(hash) % paint.length]
}
const waters = [
  [-24, 36, 'اقیانوس اطلس'],
  [17, 34.6, 'دریای مدیترانه'],
  [34, 43.1, 'دریای سیاه'],
  [51, 41.5, 'دریای خزر'],
  [64, 12, 'دریای عرب'],
  [77, -20, 'اقیانوس هند'],
  [-147, -10, 'اقیانوس آرام'],
  [-30, -33, 'اقیانوس اطلس جنوبی'],
  [150, 23, 'اقیانوس آرام'],
]
export class AtlasMap {
  constructor(node, actions) {
    this.actions = actions
    this.node = node
    this.map = L.map(node, {
      zoomControl: false,
      attributionControl: false,
      zoomSnap: 0.25,
      zoomDelta: 0.75,
      minZoom: 0,
      maxZoom: 8,
      maxBounds: [
        [-84, -187],
        [84, 187],
      ],
      maxBoundsViscosity: 1,
      preferCanvas: true,
      worldCopyJump: false,
      keyboard: false,
    })
    this.home()
    this.layers = {
      territories: true,
      labels: true,
      places: true,
      events: true,
      relief: true,
      grid: true,
      confidence: false,
      cultural: true,
      capitals: false,
    }
    this.all = { a: [], b: [] }
    this.groups = {}
    for (const [name, z] of [
      ['sea', 210],
      ['a', 330],
      ['b', 332],
      ['terrain', 350],
      ['waterlines', 355],
      ['graticule', 365],
      ['diff', 370],
      ['namesA', 390],
      ['namesB', 391],
      ['pointsA', 430],
      ['pointsB', 431],
    ]) {
      const pane = this.map.createPane(name)
      pane.style.zIndex = z
      if (!name.startsWith('points')) pane.style.pointerEvents = 'none'
      this.groups[name] = L.layerGroup().addTo(this.map)
    }
    this.map.on('click', (e) => {
      const side =
        this.compare && e.containerPoint.x > this.map.getSize().x * this.split
          ? 'b'
          : 'a'
      const xy = [e.latlng.lng, e.latlng.lat]
      const hits = this.indices?.[side]
        ? atPoint(this.indices[side], xy).filter(
            (f) => this.layers.cultural || f.properties.kind !== 'cultural',
          )
        : []
      actions.pick(xy, this.layers.territories ? hits : [], side)
    })
    this.map.on('move zoom resize', () => this.clip())
    this.map.on('moveend zoomend resize', () => {
      this.labels()
      this.clip()
      actions.moved?.(this.map.getCenter(), this.map.getZoom())
    })
    this.observer = new ResizeObserver(() => this.map.invalidateSize())
    this.observer.observe(node)
    const PersianScale=L.Control.Scale.extend({
      _updateScale(scale,label,ratio) {
        const translated=digits(label).replace('km','کیلومتر').replace(/ m$/,' متر')
        L.Control.Scale.prototype._updateScale.call(this,scale,translated,ratio)
      }
    })
    new PersianScale({position:'bottomleft',imperial:false,maxWidth:85}).addTo(this.map)
    L.imageOverlay(
      new URL('./images/terrain.webp', document.baseURI),
      [
        [-80, -180],
        [80, 180],
      ],
      {
        pane: 'terrain',
        className: 'terrain-image',
        interactive: false,
        alt: '',
      },
    ).addTo(this.groups.terrain)
    this.makeGrid()
  }
  home() {
    this.map.setView(
      [39, 18],
      this.node.clientWidth < 620
        ? 3.25
        : this.node.clientWidth > 1180
          ? 4.25
          : 4,
      { animate: false },
    )
  }
  focus(xy, zoom) {
    this.map.setView([xy[1], xy[0]], zoom || this.map.getZoom(), {
      animate: false,
    })
  }
  makeGrid() {
    const line = {
      pane: 'graticule',
      color: '#626e68',
      weight: 0.65,
      opacity: 0.27,
      interactive: false,
    }
    for (let lon = -180; lon <= 180; lon += 10)
      L.polyline(
        [
          [-80, lon],
          [80, lon],
        ],
        line,
      ).addTo(this.groups.graticule)
    for (let lat = -80; lat <= 80; lat += 10)
      L.polyline(
        [
          [lat, -180],
          [lat, 180],
        ],
        line,
      ).addTo(this.groups.graticule)
  }
  async base(index) {
    const draw = async (file, pane, style) => {
      if (file)
        L.geoJSON(await getFile(file), {
          pane,
          style,
          interactive: false,
        }).addTo(this.groups[pane])
    }
    await Promise.all([
      draw(index.land, 'sea', {
        color: '#86998a',
        weight: 0.8,
        fillColor: '#d9d4b8',
        fillOpacity: 1,
      }),
      draw(index.lakes, 'waterlines', {
        color: '#93b5b1',
        fillColor: '#adccca',
        fillOpacity: 0.9,
        weight: 0.5,
      }),
      draw(index.rivers, 'waterlines', {
        color: '#85a5a2',
        opacity: 0.68,
        weight: 0.65,
      }),
    ])
  }
  set(features, other, selection, points, otherPoints = []) {
    this.all = { a: features, b: other || [] }
    this.indices = { a: spatialIndex(features), b: spatialIndex(other || []) }
    this.selected = selection
    this.points = { a: points, b: otherPoints }
    this.compare = Array.isArray(other)
    this.repaint()
  }
  repaint() {
    for (const side of ['a', 'b']) {
      const group = this.groups[side]
      group.clearLayers()
      if (!this.layers.territories) continue
      L.geoJSON(this.all[side], {
        pane: side,
        smoothFactor: 0.25,
        interactive: false,
        filter: (f) => this.layers.cultural || f.properties.kind !== 'cultural',
        style: (f) => {
          const p = f.properties,
            selected = p.id === this.selected
          return {
            color: selected ? '#874930' : '#77755a',
            weight: selected ? 1.8 : 0.85,
            opacity: selected ? 0.98 : 0.78,
            fillColor: colorFor(p.sourceName || p.name),
            fillOpacity: selected ? 0.93 : 0.83,
            dashArray:
              p.kind === 'cultural'
                ? '1 3'
                : this.layers.confidence && p.confidence === 'approximate'
                  ? '4 3'
                  : undefined,
          }
        },
      }).addTo(group)
    }
    for (const side of ['a', 'b']) {
      const pane = side === 'a' ? 'pointsA' : 'pointsB'
      this.groups[pane].clearLayers()
      const points = [...(this.points?.[side] || [])]
      if (this.layers.capitals) {
        for (const f of this.all[side]) {
          const p = f.properties
          if (p.capitalLocation && p.capital)
            points.push({
              id: p.id + '-capital',
              name: p.capital,
              coordinates: p.capitalLocation,
              type: 'capital',
            })
        }
      }
      for (const p of points) {
        if (
          (p.type === 'event' && !this.layers.events) ||
          (p.type === 'place' && !this.layers.places)
        )
          continue
        const mark = L.marker([p.coordinates[1], p.coordinates[0]], {
          pane,
          title: p.name,
          alt: p.name,
          keyboard: true,
          icon: L.divIcon({
            className: 'point ' + p.type,
            html: `<i></i><span>${esc(p.mapName || p.name)}</span>`,
            iconSize: [12, 12],
            iconAnchor: [6, 6],
          }),
        })
        mark.on('click', () => this.actions.point(p, side))
        mark.addTo(this.groups[pane])
      }
    }
    for (const [pane, key] of [
      ['terrain', 'relief'],
      ['graticule', 'grid'],
    ])
      this.map.getPane(pane).style.display = this.layers[key] ? '' : 'none'
    this.labels()
    this.clip()
  }
  labels() {
    if (!this.groups) return
    for (const side of ['a', 'b']) {
      const pane = side === 'a' ? 'namesA' : 'namesB',
        group = this.groups[pane]
      group.clearLayers()
      if (!this.layers.labels) continue
      const used = []
      for (const p of this.points?.[side] || []) {
        const pt = this.map.latLngToContainerPoint([
          p.coordinates[1],
          p.coordinates[0],
        ])
        const w = (p.mapName || p.name).length * 6 + 18
        used.push({ x: pt.x + w / 2, y: pt.y, w })
      }
      const visible = this.map.getBounds().pad(0.1)
      const add = (coord, name, cls, optional = false) => {
        if (!Array.isArray(coord)) return
        const ll = L.latLng(coord[1], coord[0])
        if (!visible.contains(ll)) return
        const pt = this.map.latLngToContainerPoint(ll)
        const w = name.length * (cls === 'water-name' ? 7 : 9.6) + 14
        if (
          optional &&
          used.some(
            (b) =>
              Math.abs(b.x - pt.x) < (w + b.w) / 2 && Math.abs(b.y - pt.y) < 26,
          )
        )
          return
        used.push({ x: pt.x, y: pt.y, w })
        L.marker(ll, {
          pane,
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: 'atlas-label ' + cls,
            html: `<span>${esc(name)}</span>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
        }).addTo(group)
      }
      if (side === 'a' || this.compare)
        for (const [x, y, t] of waters) add([x, y], t, 'water-name')
      if (!this.layers.territories) continue
      const sorted = this.all[side].toSorted(
        (a, b) =>
          (b.properties.id === this.selected) -
            (a.properties.id === this.selected) ||
          (b.properties.areaKm2 || 0) - (a.properties.areaKm2 || 0),
      )
      for (const f of sorted) {
        const p = f.properties
        if (
          (!this.layers.cultural && p.kind === 'cultural') ||
          !p.name ||
          p.name.length > 42 ||
          (this.map.getZoom() < 3 && p.areaKm2 < 300000)
        )
          continue
        add(
          p.label,
          p.name,
          p.id === this.selected ? 'selected-name' : 'territory-name',
          true,
        )
      }
    }
  }
  showDiff(change) {
    this.groups.diff.clearLayers()
    if (!change) return
    for (const [key, color, pattern] of [
      ['gained', '#247558', undefined],
      ['lost', '#a94336', '3 3'],
    ]) {
      if (change[key].length)
        L.geoJSON(
          { type: 'MultiPolygon', coordinates: change[key] },
          {
            pane: 'diff',
            interactive: false,
            style: {
              color,
              weight: 2,
              fillColor: color,
              fillOpacity: 0.52,
              dashArray: pattern,
            },
          },
        ).addTo(this.groups.diff)
    }
  }
  clip(ratio = this.split ?? 0.5) {
    this.split = ratio
    if (!this.groups) return
    const origin = this.map.containerPointToLayerPoint([0, 0]),
      size = this.map.getSize(),
      x = origin.x + size.x * ratio
    const rect = (a, b) =>
      `rect(${origin.y - 2}px, ${b}px, ${origin.y + size.y + 2}px, ${a}px)`
    for (const name of ['a', 'namesA', 'pointsA'])
      this.map.getPane(name).style.clip = this.compare
        ? rect(origin.x - 2, x)
        : 'auto'
    for (const name of ['b', 'namesB', 'pointsB'])
      this.map.getPane(name).style.clip = this.compare
        ? rect(x, origin.x + size.x + 2)
        : 'rect(0px,0px,0px,0px)'
  }
}
