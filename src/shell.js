import {icon, button} from './ui.js'

export const shell = () => `
<header class="masthead">
  <a class="brand" href="./" aria-label="ChronoAtlas home"><img src="./compass.svg" alt=""><span>Chrono<span class="brand-light">Atlas</span></span></a>
  <nav aria-label="Atlas navigation">
    <button class="nav-link active" data-action="atlas">${icon('Map')}<span>Atlas</span></button>
    <button class="nav-link" data-action="compare">${icon('Columns2')}<span>Compare</span></button>
    <button class="nav-link" data-action="journeys">${icon('Route')}<span>Journeys</span></button>
    <button class="nav-link" data-action="sources">${icon('LibraryBig')}<span>Sources</span></button>
  </nav>
  <button class="search-launch" data-action="search">${icon('Search',16)}<span>Search the atlas</span><kbd>/</kbd></button>
</header>
<main id="workspace">
  <section class="canvas" aria-label="Historical world map">
    <div id="map" aria-label="Interactive map; use search to select a place or territory" tabindex="0"></div>
    <div class="map-top"><div class="snapshot-tag"><i></i><span id="map-status">Loading</span></div>
      <button class="map-btn" data-action="layers" aria-expanded="false">${icon('Layers',16)} Layers ${icon('ChevronDown',13)}</button></div>
    <div id="map-pop" class="map-pop" hidden></div>
    <div class="compass-rose" aria-label="North"><b>N</b><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" stroke-width=".8"/><path d="M32 2l5 25 25 5-25 5-5 25-5-25-25-5 25-5z" fill="#ece7cf" stroke="currentColor" stroke-width=".8"/><path d="M32 2v30l5-5zM62 32H32l5 5zM32 62V32l-5 5zM2 32h30l-5-5z" fill="currentColor"/><circle cx="32" cy="32" r="2" fill="currentColor"/></svg></div>
    <div class="zoom-box">${button('zoom-in','Plus','Zoom in')}${button('zoom-out','Minus','Zoom out')}${button('home','LocateFixed','Return to Mediterranean view')}</div>
    <button class="inspect-open" data-action="panel">${icon('BookOpen',16)} <span>Field guide</span></button>
    <div id="map-notice" hidden></div>
    <div id="swipe" hidden><div class="swipe-line"><button aria-label="Comparison divider. Use left and right arrow keys" id="swipe-grip" role="slider" aria-valuemin="5" aria-valuemax="95" aria-valuenow="50">${icon('ArrowLeftRight',18)}</button></div></div>
    <div id="compare-tags" hidden></div>
    <button id="legend" data-action="legend">${icon('List',15)} Legend</button>
    <button id="map-credit" data-action="sources" title="Map attribution and licenses"></button><div class="map-position" id="map-position"></div>
  </section>
  <aside id="inspector" aria-label="Field guide"><div class="field-heading"><span>${icon('BookOpen',17)} Field guide</span>${button('panel','PanelRightClose','Collapse field guide')}</div><div id="panel" tabindex="-1"></div></aside>
</main>
<footer id="timeline" tabindex="-1">
  <div class="time-summary"><div class="eyebrow"><span class="time-dot"></span> Atlas timeline</div><button id="year-title" data-action="dates" title="Enter a year"></button><span id="era"></span></div>
  <div class="time-main"><div class="time-head"><div class="playback">${button('prev','ChevronLeft','Previous snapshot')}${button('play','Play','Play snapshots','play')}${button('next','ChevronRight','Next snapshot')}<button id="speed" data-action="speed" title="Change playback speed">1×</button></div>
    <button class="browse" data-action="dates">${icon('CalendarDays',16)} Browse dates ${icon('ChevronDown',13)}</button></div>
    <div class="rail" id="rail"><div class="rail-line"></div><div id="marks"></div><input id="year-range" type="range" aria-label="Atlas year"><div id="ticks"></div></div>
  </div>
</footer>`
