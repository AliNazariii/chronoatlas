const numerals='۰۱۲۳۴۵۶۷۸۹'
export const digits=value=>String(value).replace(/[0-9]/g,n=>numerals[Number(n)]).replace(/(\d|[۰-۹])\.(?=[۰-۹])/g,'$1٫')
export const latinDigits=value=>String(value??'').replace(/[۰-۹]/g,c=>String(numerals.indexOf(c))).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/−/g,'-')
let names={}
export function setMapNames(entries){names=entries}
export const mapName=name=>name==null?'':names[name] || name
const categories={
  'hunter-gatherers':'شکارگران و خوراک‌جویان','pastoral nomads':'کوچ‌نشینان دامدار',pastoralists:'دامداران',
  'complex farming society / chiefdom':'جامعهٔ کشاورزی پیچیده یا رئیس‌سالاری','taiga hunter-gatherers':'شکارگران و خوراک‌جویان تایگا',
  'simple farming society':'جامعهٔ کشاورزی ساده',farmers:'کشاورزان','rice farmers':'برنج‌کاران',
  'transhumant pastoralists':'دامداران کوچ‌رو',cultures:'فرهنگ‌ها',kingdoms:'پادشاهی‌ها',farming:'کشاورزی',
  'hunter-gatherers and maïze farmers':'شکارگران، خوراک‌جویان و ذرت‌کاران',independent:'مستقل',colony:'مستعمره',dependency:'وابسته',protectorate:'تحت‌الحمایه',mandate:'سرزمین تحت قیمومت',occupied:'اشغال‌شده','N/A':'نامشخص','state society':'جامعهٔ دارای ساختار دولت',kingdom:'پادشاهی','chiefdom':'رئیس‌سالاری',empire:'امپراتوری',culture:'فرهنگ',civilization:'تمدن',nomadic:'کوچ‌نشین',tributary:'خراج‌گزار',vassal:'دست‌نشانده'}
export const category=name=>name==null?'':categories[name] || mapName(name)
export const publishers={'historical-basemaps':'نقشه‌های پایهٔ تاریخی',cshapes:'سی‌شیپس', 'natural-earth':'نچرال ارث'}
const datingNotes1492 = {
  Hopewell: {
    review: 'این محدوده با نام «هوپ‌ول» در نقشهٔ ۱۴۹۲ ثبت شده است. آثار آیینی هوپ‌ول در اوهایو به حدود سدهٔ یکم تا چهارم میلادی تعلق دارند.',
    reviewUrl: 'https://www.nps.gov/places/hocu.htm',
  },
  Hohokam: {
    review: 'نقشهٔ ۱۴۹۲ این محدوده را «هوهوکام» می‌نامد. باستان‌شناسان پایان دورهٔ کلاسیک هوهوکام در آریزونا را حدود ۱۴۵۰ میلادی می‌دانند.',
    reviewUrl: 'https://www.nps.gov/cagr/learn/historyculture/the-ancestral-sonoran-desert-people.htm',
  },
}

export function displayFeature(f) {
  const p = f.properties
  const datingNote = p.year === 1492 && p.sourceId === 'historical-basemaps'
    ? datingNotes1492[p.name] : undefined
  return {...f, properties: {
    ...p, sourceName: p.name, name: mapName(p.name), capital: mapName(p.capital),
    subject: mapName(p.subject), partOf: mapName(p.partOf),
    review: p.review && p.name === 'Wari'
      ? 'انتساب این محدوده به «واری» در کوسکوی سال ۱۴۹۲ با زمان شناخته‌شدهٔ امپراتوری واری سازگار نیست. اینجا با محدودهٔ کچوا هم‌پوشانی دارد.'
      : p.review,
    ...datingNote,
  }}
}
