import { icon, button } from './ui.js'

export const shell = () => `
<header class="masthead">
  <a class="brand" href="./" aria-label="خانهٔ کرونواطلس"><img src="./compass.svg" alt=""><span>کرونو<span class="brand-light">اطلس</span></span></a>
  <nav aria-label="بخش‌های اطلس">
    <button class="nav-link active" data-action="atlas">${icon('Map')}<span>اطلس</span></button>
    <button class="nav-link" data-action="compare">${icon('Columns2')}<span>مقایسه</span></button>
    <button class="nav-link" data-action="journeys">${icon('Route')}<span>سفرها</span></button>
    <button class="nav-link" data-action="sources">${icon('LibraryBig')}<span>منابع</span></button>
  </nav>
  <button class="search-launch" data-action="search" aria-label="جست‌وجو در اطلس">${icon('Search', 16)}<span>جست‌وجو در اطلس</span><kbd>/</kbd></button>
</header>
<main id="workspace">
  <section class="canvas" aria-label="نقشهٔ تاریخی جهان">
    <div id="map" aria-label="نقشهٔ تعاملی؛ با جست‌وجو مکان یا قلمرویی را انتخاب کنید" tabindex="0"></div>
    <div class="map-top"><div class="snapshot-tag"><i></i><span id="map-status">در حال بارگذاری…</span></div>
      <button class="map-btn" data-action="layers" aria-expanded="false">${icon('Layers', 16)} لایه‌ها ${icon('ChevronDown', 13)}</button></div>
    <div id="map-pop" class="map-pop" hidden></div>
    <div class="compass-rose" aria-label="شمال"><b>ش</b><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" stroke-width=".8"/><path d="M32 2l5 25 25 5-25 5-5 25-5-25-25-5 25-5z" fill="#ece7cf" stroke="currentColor" stroke-width=".8"/><path d="M32 2v30l5-5zM62 32H32l5 5zM32 62V32l-5 5zM2 32h30l-5-5z" fill="currentColor"/><circle cx="32" cy="32" r="2" fill="currentColor"/></svg></div>
    <div class="zoom-box">${button('zoom-in', 'Plus', 'بزرگ‌نمایی')}${button('zoom-out', 'Minus', 'کوچک‌نمایی')}${button('home', 'LocateFixed', 'بازگشت به نمای مدیترانه')}</div>
    <button class="inspect-open" data-action="panel">${icon('BookOpen', 16)} <span>راهنمای نقشه</span></button>
    <div id="map-notice" hidden></div>
    <div id="swipe" hidden><div class="swipe-line"><button aria-label="جداکنندهٔ نقشه‌ها؛ با کلیدهای چپ و راست جابه‌جا کنید" id="swipe-grip" role="slider" aria-valuemin="5" aria-valuemax="95" aria-valuenow="50">${icon('ArrowLeftRight', 18)}</button></div></div>
    <div id="compare-tags" hidden></div>
    <button id="legend" data-action="legend">${icon('List', 15)} راهنمای علائم</button>
    <button id="map-credit" data-action="sources" title="منابع نقشه و مجوزها"></button><div class="map-position" id="map-position"></div>
  </section>
  <aside id="inspector" aria-label="راهنمای نقشه"><div class="field-heading"><span>${icon('BookOpen', 17)} راهنمای نقشه</span>${button('panel', 'PanelRightClose', 'بستن راهنمای نقشه')}</div><div id="panel" tabindex="-1"></div></aside>
</main>
<footer id="timeline" tabindex="-1">
  <div class="time-summary"><div class="eyebrow"><span class="time-dot"></span> خط زمان</div><button id="year-title" data-action="dates" title="ورود سال دلخواه"></button><span id="era"></span></div>
  <div class="time-main"><div class="time-head"><div class="playback">${button('prev', 'ChevronLeft', 'نقشهٔ پیشین')}${button('play', 'Play', 'پخش نقشه‌ها', 'play')}${button('next', 'ChevronRight', 'نقشهٔ بعدی')}<button id="speed" data-action="speed" title="تغییر سرعت پخش">۱×</button></div>
    <button class="browse" data-action="dates">${icon('CalendarDays', 16)} انتخاب تاریخ ${icon('ChevronDown', 13)}</button></div>
    <div class="rail" id="rail"><div class="rail-line"></div><div id="marks"></div><input id="year-range" type="range" aria-label="سال نقشه"><div id="ticks"></div></div>
  </div>
</footer>`
