// Dates use civil years. Each point is a representative coordinate at atlas scale.
// "attested" bounds the illustrated use of a name, not the life of a settlement.
const met = (title, slug) => ({ title: 'The Met · ' + title, url: 'https://www.metmuseum.org/' + slug })
const whc = (title, id) => ({ title: 'UNESCO · ' + title, url: 'https://whc.unesco.org/en/list/' + id + '/' })
export const sources = {
  roman: met('The Roman Empire', 'essays/the-roman-empire-27-b-c-393-a-d'),
  byzantium: met('Byzantium', 'essays/byzantium-ca-330-1453'),
  london: { title: 'London Museum · A timeline of Roman London', url: 'https://www.londonmuseum.org.uk/collections/london-stories/timeline-roman-london-londinium/' },
  carthage: whc('Archaeological Site of Carthage', 37),
  alexandria: {title: 'UNESCO · Alexandria, ancient remains', url: 'https://whc.unesco.org/en/tentativelists/1822/'},
  istanbul: whc('Historic Areas of Istanbul', 356),
  ctesiphon: met('Ctesiphon', 'essays/ctesiphon'),
  parthia: met('The Parthian Empire', 'essays/the-parthian-empire-247-b-c-224-a-d'),
  sasanian: met('The Sasanian Empire', 'essays/the-sasanian-empire-224-651-a-d'),
  han: met('Han Dynasty', 'essays/han-dynasty-206-b-c-220-a-d'),
  kushan: met('Kushan Empire', 'essays/kushan-empire-ca-second-century-b-c-third-century-a-d'),
  persia: met('The Achaemenid Persian Empire', 'essays/the-achaemenid-persian-empire-550-330-b-c'),
  pasargadae: whc('Pasargadae', 1106),
  persepolis: whc('Persepolis', 114),
  susa: whc('Susa', 1455),
  persepolisRelief: met('Figure in a procession', 'art/collection/search/323723'),
  abbasid: met('The Art of the Abbasid Period', 'essays/the-art-of-the-abbasid-period-750-1258'),
  iraq: met('Iraq (Mesopotamia), 500–1000 CE', 'toah/ht/06/wam.html'),
  samarra: whc('Samarra Archaeological City', 276),
  fatimid: met('The Art of the Fatimid Period', 'essays/the-art-of-the-fatimid-period-909-1171'),
  cairo: whc('Historic Cairo', 89),
  golestan: whc('Golestan Palace', 1422),
  palace: whc('Imperial Palaces in Beijing and Shenyang', 439),
  axis: whc('Beijing Central Axis', 1714),
  andes: met('Central and Southern Andes, 1400–1600 CE', 'toah/ht/08/sanc.html'),
  cusco: whc('City of Cuzco', 273),
  ghana: {title:'Ghana · Judicial Service, After Independence', url:'https://www.judicial.gov.gh/index.php/after-independence'},
  republic: {title:'Ghana · National Development Planning Commission, p. 44', url:'https://ndpc.gov.gh/media/Long-term_National_Development_Plan_2018-2057.pdf#page=44'},
  togoland: {title:'United Nations · Trust and Non-Self-Governing Territories', url:'https://www.un.org/dppa/decolonization/en/history/former-trust-and-nsgts'},
  unGhana: {title:'United Nations · Admission of Ghana, 8 March 1957', url:'https://digitallibrary.un.org/record/208000'},
  accra: {title:'United Nations · Ghana profile', url:'https://data.un.org/legacy/en/iso/gh.html'},
}

function place(id, name, qid, coordinates, summary, references, extra = {}) {
  const key = 'wd' + qid
  sources[key] = { title: 'Wikidata · ' + name + ' coordinates', url: 'https://www.wikidata.org/wiki/' + qid }
  return { id, name, coordinates, summary, sourceIds: [...references, key], ...extra }
}

export const places = [
  place('rome','Rome','Q220',[12.48278,41.89306],'The Senate named Octavian Augustus here in 27 BCE. The city gave its name to an empire whose court later moved east.',['roman','byzantium'],{historicName:'Roma',aliases:['Roma'],attested:[-27,476]}),
  place('london','London','Q84',[-0.12750,51.50722],'Roman Londinium grew around a crossing of the Thames. Its ancient footprint lies east of the modern city reference point.',['london'],{historicName:'Londinium',aliases:['Londinium'],attested:[50,400]}),
  place('istanbul','Istanbul','Q406',[28.96028,41.01000],'Constantine dedicated his capital here in 330 CE. Its harbours connect the Sea of Marmara to the Bosporus.',['byzantium','istanbul'],{historicName:'Constantinople',aliases:['Byzantion','Constantinople','Byzantium'],attested:[330,1453]}),
  place('carthage','Carthage','Q6343',[10.32346,36.85256],'The Romans rebuilt Carthage on the site of the earlier Punic city. The surviving ruins record both phases.',['carthage'],{historicName:'Carthage',attested:[-1,400],kind:'archaeological site'}),
  place('alexandria','Alexandria','Q87',[29.89250,31.19750],'The port on the Nile Delta belonged to Roman Egypt after 30 BCE. Its ancient city spread along a coastline that has since changed.',['alexandria'],{historicName:'Alexandria',attested:[-30,400]}),
  place('ctesiphon','Ctesiphon','Q192541',[44.58083,33.09361],'On the Tigris, the Parthian kings kept a winter residence. The Sasanians later crowned kings here.',['ctesiphon'],{historicName:'Ctesiphon',attested:[-1,600],kind:'archaeological site'}),
  place('tehran','Tehran','Q3616',[51.38972,35.68889],'Golestan Palace in the old city housed the Qajar court. This modern city point offers a reference for exploring earlier regional maps.',['golestan'],{aliases:['Teheran']}),
  place('pasargadae','Pasargadae','Q230025',[53.17944,30.20000],'Cyrus established his dynastic centre in the plain of Pasargadae. Its gardens, palaces and stone tomb survive as archaeological sites.',['pasargadae'],{historicName:'Pasargadae',attested:[-500,-330],kind:'archaeological site'}),
  place('persepolis','Persepolis','Q129072',[52.89000,29.93500],'Darius began the royal terrace around 518 BCE. Stairway reliefs depict delegations and members of the court.',['persepolis','persepolisRelief'],{historicName:'Persepolis',aliases:['Parsa'],attested:[-500,-330],kind:'archaeological site'}),
  place('susa','Susa','Q180773',[48.25611,32.18944],'Excavated palaces and quarters preserve evidence of Elamite, Achaemenid and later occupation.',['susa'],{historicName:'Susa',attested:[-500,-400],kind:'archaeological site'}),
  place('baghdad','Baghdad','Q1530',[44.36611,33.31528],'The Abbasids founded their round capital on the Tigris in 762 CE. The point marks the modern city.',['abbasid'],{historicName:'Baghdad',aliases:['Madinat al-Salam'],attested:[762,1258]}),
  place('samarra','Samarra','Q170047',[43.88568,34.19590],'The ninth-century Abbasid capital extended along the Tigris for many kilometres. This coordinate identifies the modern city beside its ruins.',['samarra'],{historicName:'Samarra',attested:[836,892]}),
  place('cairo','Cairo','Q85',[31.23583,30.04444],'Fatimid al-Qahira grew beside earlier settlements, including Fustat. Each had its own centre.',['cairo','fatimid'],{historicName:'Cairo',aliases:['Al-Qahira'],attested:[969,1517]}),
  place('beijing','Beijing','Q956',[116.40753,39.90403],'The northern part of the central axis dates to Yuan Dadu. Ming and Qing builders extended the palace and ceremonial landscape.',['axis','palace'],{aliases:['Dadu','Peking']}),
  place('shenyang','Shenyang','Q11720',[123.42806,41.80250],'The palace of the early Qing rulers remained a royal residence after their court moved to Beijing.',['palace'],{aliases:['Mukden']}),
  place('cusco','Cusco','Q5582862',[-71.97861,-13.51694],'Inca rulers reorganized this highland city as an imperial centre. Colonial builders incorporated its stone walls into the later city.',['cusco','andes'],{historicName:'Cuzco',aliases:['Cuzco','Qosqo'],attested:[1450,1532]}),
  place('cajamarca','Cajamarca','Q205119',[-78.51750,-7.15750],'The encounter between Atawallpa and the Spanish expedition in 1532 took place here in the northern Andes.',['andes']),
  place('lima','Lima','Q2868',[-77.03750,-12.06000],'The viceroyalty created in 1542 placed its capital near the Pacific coast at Lima.',['andes'],{aliases:['Ciudad de los Reyes']}),
  place('accra','Accra','Q3761',[-0.19690,5.55602],'Ghana’s capital lies on the Gulf of Guinea. Use its modern coordinate to follow the country’s political status through independence.',['ghana','accra']),
]

function event(id, name, year, placeId, summary, sourceIds, extra = {}) {
  return {id, name, year, placeId, summary, sourceIds, ...extra}
}
export const events = [
  event('persepolis-terrace','Work begins at Persepolis',-518,'persepolis','Darius commissioned the royal terrace around this year. Archaeological dating is approximate.',['persepolis'],{approximate:true}),
  event('augustus','Octavian receives the title Augustus',-27,'rome','The Senate granted Octavian the name Augustus, the conventional beginning of the Principate.',['roman']),
  event('ctesiphon-116','Trajan takes Ctesiphon',116,'ctesiphon','Roman troops briefly occupied the Parthian capital.',['ctesiphon']),
  event('ctesiphon-226','Ardashir is crowned at Ctesiphon',226,'ctesiphon','The Sasanian king held his coronation here two years after the defeat of the Parthians.',['ctesiphon']),
  event('constantinople','Constantinople becomes an imperial capital',330,'istanbul','Constantine inaugurated an imperial capital at the Greek city of Byzantion.',['byzantium']),
  event('sophia','Hagia Sophia is completed',537,'istanbul','The present monumental building was completed under Justinian.',['istanbul']),
  event('baghdad-762','The Abbasids found Baghdad',762,'baghdad','The new circular city became the centre of the Abbasid court.',['abbasid']),
  event('samarra-836','The court moves to Samarra',836,'samarra','Al-Mu‘tasim established a new Abbasid capital upriver from Baghdad.',['samarra','iraq']),
  event('baghdad-892','The court returns to Baghdad',892,'baghdad','The caliphal residence moved from Samarra back to Baghdad.',['abbasid','samarra']),
  event('cairo-969','Foundation of al-Qahira',969,'cairo','The Fatimids founded their new city following the conquest of Egypt.',['fatimid']),
  event('cairo-973','The Fatimid capital moves',973,'cairo','Cairo became the seat of the Fatimid court.',['fatimid']),
  event('cairo-1125','Al-Aqmar Mosque',1125,'cairo','The surviving mosque belongs to the later Fatimid period.',['fatimid']),
  event('palace-1420','The Forbidden City is completed',1420,'beijing','A building campaign begun in 1406 under the Yongle emperor produced the new palace.',['palace']),
  event('constantinople-1453','Ottoman capture of Constantinople',1453,'istanbul','Ottoman forces captured the city, ending Byzantine rule there.',['byzantium']),
  event('inca-1532','Atawallpa is captured',1532,'cajamarca','A Spanish expedition seized the Inca ruler at Cajamarca.',['andes']),
  event('peru-1542','Viceroyalty of Peru is established',1542,'lima','Lima became the administrative capital of the new Spanish viceroyalty.',['andes']),
  event('qing-beijing','The Qing court takes Beijing',1644,'beijing','The Qing established their court in Beijing while their palace at Shenyang remained in use.',['palace']),
  event('ghana-independence','Ghana becomes independent',1957,'accra','On 6 March the Gold Coast and British-administered Togoland formed independent Ghana. The city marker locates the national capital.',['ghana','togoland'],{date:'1957-03-06'}),
  event('ghana-republic','Ghana becomes a republic',1960,'accra','Ghana adopted a republican constitution on 1 July.',['republic'],{date:'1960-07-01'}),
]

function step(year, title, placeId, text, sourceIds, zoom = 4) {
  return {year,title,placeId,text,sourceIds,zoom}
}
export const journeys = [
  {id:'roman-world',title:'The Roman world',subtitle:'From a Thames crossing to the eastern court',image:'images/rome.jpg',steps:[
    step(100,'A port at the edge of the empire','london','By 100 CE, roads, wharves and a bridge had made Londinium a provincial capital. Find the Thames, then follow the map back across the Channel toward Rome.',['london','roman'],3),
    step(116,'A short-lived occupation','ctesiphon','Trajan occupied Ctesiphon on the Tigris in 116. The city usually housed the Parthian court in winter. The neighboring century maps cannot resolve this campaign.',['ctesiphon']),
    step(200,'Rome under the Severans','rome','Septimius Severus had taken power in 193. His reign links the Mediterranean at this benchmark to the Tigris, where his army had sacked Ctesiphon in 198.',['roman','ctesiphon'],3),
    step(330,'A second imperial centre','istanbul','Constantine dedicated his new capital at Byzantion. Later inhabitants of Constantinople continued to call themselves Romans. Move to the 400 CE benchmark to examine the eastern and western divisions.',['byzantium','roman']),
  ]},
  {id:'persian-courts',title:'The courts of ancient Persia',subtitle:'Three courts of the Achaemenids',image:'images/persia.jpg',steps:[
    step(-518,'A terrace at the foot of the mountain','persepolis','Around 518 BCE, Darius began a royal complex on a raised terrace. The placement of audience halls and stairways guided delegations toward the king.',['persepolis']),
    step(-500,'More than one capital','susa','At the 500 BCE benchmark, Darius ruled an empire with several centres. Susa housed a royal palace. Older Elamite layers beneath it make the long occupation especially clear.',['persia','susa']),
    step(-400,'Court life in stone','persepolis','A surviving procession relief dates to approximately 405–359 BCE. The 400 BCE map places the palace within its political setting. The relief provides evidence about how the court presented itself.',['persepolisRelief','persepolis']),
    step(-330,'The earlier dynastic seat','pasargadae','Pasargadae had been Cyrus’s capital. The Achaemenid dynasty fell to Alexander around 330 BCE, but the tomb and palaces remain evidence of that earlier court.',['pasargadae','persia']),
  ]},
  {id:'abbasid-capitals',title:'Two capitals on the Tigris',subtitle:'Baghdad, Samarra and the movement of a court',image:'images/abbasid.jpg',steps:[
    step(762,'A round city for a new court','baghdad','The Abbasids founded Baghdad as a new capital on the Tigris. The city’s original circular plan is much smaller than the present city represented by the pin.',['abbasid']),
    step(800,'Baghdad during Harun al-Rashid’s reign','baghdad','The 800 CE benchmark falls within the reign of Harun al-Rashid. Resources flowed into the capital from across the caliphate, sustaining merchants and the court.',['iraq']),
    step(836,'The court travels upriver','samarra','The caliph moved his residence to Samarra in 836. Along the Tigris, excavations preserve palaces, roads and the remains of a purpose-built capital.',['samarra','iraq'],6),
    step(892,'The return to Baghdad','baghdad','Samarra’s time as capital ended in 892. Moving the court back changed the geography of government without requiring a new exterior border.',['samarra','abbasid'],6),
  ]},
  {id:'fatimid-cairo',title:'Reading medieval Cairo',subtitle:'A new city beside older settlements',image:'images/cairo.jpg',steps:[
    step(969,'A foundation beside Fustat','cairo','After taking Egypt, the Fatimids founded al-Qahira beside earlier towns. Layers of these separate settlements survive inside present-day Cairo.',['fatimid','cairo']),
    step(973,'A court arrives','cairo','The transfer of the caliphal court made Cairo the Fatimid capital. The foundation of the city and the transfer of government have separate dates.',['fatimid']),
    step(1000,'Egypt between two seas','cairo','Cairo’s court benefited from trade linking the Mediterranean and Indian Ocean. Examine the Fatimid footprint in the 1000 CE map. The trade connections extended beyond it.',['fatimid']),
    step(1125,'A mosque survives the dynasty','cairo','The al-Aqmar Mosque dates to 1125, near the end of Fatimid rule. Its surviving fabric locates one part of a city that continued to grow under later dynasties.',['fatimid','cairo']),
  ]},
  {id:'beijing-palaces',title:'Beijing along a single axis',subtitle:'A capital rebuilt by successive dynasties',image:'images/beijing.jpg',steps:[
    step(1300,'Dadu and its urban axis','beijing','At this Yuan-era benchmark, Dadu stood in the northern part of present-day Beijing. Its north–south axis provided a framework for later builders.',['axis']),
    step(1420,'The Forbidden City','beijing','A fourteen-year Ming building campaign produced the Forbidden City. It placed halls for public ceremony and private residences along the same axis.',['palace','axis']),
    step(1644,'Across two palace cities','shenyang','The Qing established their court in Beijing. Their palace in Shenyang, built before the transfer, remained a secondary residence. Use the two cities to trace the move.',['palace'],4),
    step(1700,'A court inside an inherited city','beijing','At this benchmark, the Qing court occupied a palace built for the Ming. The inherited layout makes the dynasty change difficult to read from buildings alone.',['palace','axis']),
  ]},
  {id:'andean-centres',title:'From Cusco to the coast',subtitle:'The shifting centres of power in the Andes',image:'images/andes.jpg',steps:[
    step(1500,'The four parts meet at Cusco','cusco','At this benchmark Cusco was the centre of Tawantinsuyu. Roads, alliances and obligations linked communities across the Andes to the capital, often through local rulers.',['andes','cusco']),
    step(1532,'The encounter at Cajamarca','cajamarca','The seizure of Atawallpa disrupted imperial government. It marks an event within a prolonged conquest whose timing differed across the Andes.',['andes']),
    step(1542,'A coastal administrative centre','lima','The Spanish Crown created the Viceroyalty of Peru with Lima as its capital. Compare the coastal location with Cusco’s position high in the Andes.',['andes'],4),
  ]},
  {id:'ghana-independence',title:'Ghana at independence',subtitle:'Reading a political change between January maps',steps:[
    step(1956,'Two territories approach independence','accra','The Gold Coast and the British-administered trust territory of Togoland had different international statuses. A 1956 plebiscite addressed their future union.',['togoland','republic'],5),
    step(1957,'A change in March','accra','On 6 March, the territories became independent Ghana. The UN admitted Ghana two days later. The map for this year records 1 January, before both events.',['ghana','togoland','unGhana'],5),
    step(1958,'The first January after independence','accra','This is the first January sample after independence. Compare it with January 1957. The source keeps the same name and outline, but its status changes from British colony to independent state.',['ghana','togoland'],5),
    step(1960,'A republic in July','accra','On 1 July Ghana became a republic. A constitutional change may leave the external footprint exactly as it was.',['republic'],5),
  ]},
]

function dossier(id, name, matchNames, aliases, start, end, capitals, summary, predecessors, successors, sourceIds, uncertainty, extra = {}) {
  return { id,name,matchNames,aliases,period:{start,end},capitals,summary,predecessors,successors,sourceIds,uncertainty,...extra }
}
export const dossiers = [
  dossier('roman-empire','Roman Empire',['Roman Empire'],['Imperial Rome'],-27,395,['Rome','Constantinople (from 330 CE)'],
    'From the Thames to the Nile, Roman provinces shared a government centred on the Mediterranean. Emperors drew taxes and soldiers from the provinces, and provincial cities supplied many of the empire’s rulers.',
    ['Roman Republic'],['Western Roman Empire','Eastern Roman Empire'],['roman','byzantium'],
    'This period ends with the division of government in 395 CE. Western imperial rule continued to 476 and the eastern empire endured at Constantinople until 1453.',
    {image:'images/rome.jpg',eventIds:['augustus','ctesiphon-116','constantinople']}),
  dossier('eastern-roman-empire','Byzantine Empire',['Byzantine Empire','Eastern Roman Empire'],['Eastern Roman Empire'],330,1453,['Constantinople (interrupted 1204–1261)'],
    'Constantinople became the seat of an eastern Roman court. Its inhabitants called themselves Romans. Historians use Byzantine for the medieval polity ruled here.',
    ['Roman Empire'],['Ottoman rule in Constantinople'],['byzantium','istanbul'],'The year 330 marks the dedication of the capital. The division in 395 is another widely used starting point.',{eventIds:['constantinople','sophia','constantinople-1453']}),
  dossier('parthian-empire','Parthian Empire',['Parthian Empire','Parthia'],['Arsacid Empire'],-247,224,['Ctesiphon (winter residence)'],
    'Arsacid kings expanded from northeastern Iran into Mesopotamia. The court at Ctesiphon lay close to a frontier where Roman and Parthian campaigns repeatedly changed local control.',
    ['Seleucid rule in Parthia'],['Sasanian Empire'],['parthia','ctesiphon'],'The first date marks the Arsacid dynastic era. Roman occupations of the capital were brief.',{eventIds:['ctesiphon-116']}),
  dossier('sasanian-empire','Sasanian Empire',['Sasanian Empire','Sassanid Empire','Sassanian Empire','Sassanids'],['Sassanid Empire'],224,651,['Ctesiphon (winter capital)'],
    'The Sasanian dynasty replaced the Arsacids. Its court governed from several royal centres, including the Tigris city of Ctesiphon.',
    ['Parthian Empire'],[],['sasanian','ctesiphon'],'Different regions came under Arab rule at different dates during the seventh century.',{eventIds:['ctesiphon-226']}),
  dossier('achaemenid-empire','Achaemenid Empire',['Achaemenid Empire'],['Achaemenid Persian Empire'],-550,-330,['Pasargadae','Susa','Persepolis'],
    'Cyrus’s conquests brought formerly independent kingdoms under Persian kings. Provincial governors and roads linked the imperial court to lands from the eastern Mediterranean to Central and South Asia.',
    ['Median kingdom (regional predecessor)'],['Macedonian rule under Alexander'],['persia','pasargadae','susa','persepolis'],'Regional takeovers followed different chronologies. Several royal residences served distinct functions.',{image:'images/persia.jpg',eventIds:['persepolis-terrace']}),
  dossier('han','Han dynasty',['Han','Han dynasty'],['Western Han','Eastern Han'],-206,220,['Chang’an (Western Han)','Luoyang (Eastern Han)'],
    'The Han court governed first from Chang’an and later from Luoyang. Military expeditions and diplomatic missions extended its connections west into Central Asia.',
    ['Qin dynasty'],[],['han'],'The summary period includes an interruption. Western Han ended in 9 CE and Eastern Han began in 25 CE.',
    {periods:[{start:-206,end:9},{start:25,end:220}]}),
  dossier('abbasid-caliphate','Abbasid Caliphate',['Abbasid Caliphate'],['Abbasids'],750,1258,['Baghdad (from 762)','Samarra (836–892)','Baghdad (after 892)'],
    'The Abbasids shifted the centre of caliphal government from Syria into Iraq. Baghdad and Samarra housed successive courts along the Tigris.',
    ['Umayyad Caliphate'],['Ilkhanid rule in Baghdad'],['abbasid','samarra'],'The endpoint refers to the Baghdad caliphate. Later Abbasid caliphs resided in Cairo. Local dynasties exercised power within the earlier caliphate.',{image:'images/abbasid.jpg',eventIds:['baghdad-762','samarra-836','baghdad-892']}),
  dossier('fatimid-caliphate','Fatimid Caliphate',['Fatimid Caliphate'],['Fatimids'],909,1171,['Al-Mansuriya (one early capital)','Cairo (from 973)'],
    'The Fatimids established a caliphate in North Africa and conquered Egypt in 969. Cairo became a centre of court ceremony, craft and exchange.',
    [],['Ayyubid rule in Egypt'],['fatimid','cairo'],'Fatimid rule in Egypt began decades after the dynasty emerged in North Africa.',{image:'images/cairo.jpg',eventIds:['cairo-969','cairo-973','cairo-1125']}),
  dossier('ming','Ming dynasty',['Ming Empire','Ming Chinese Empire','Ming dynasty'],['Great Ming'],1368,1644,['Beijing (later imperial capital)'],
    'The Ming court built the Forbidden City in Beijing. Ceremonial halls, private quarters and urban approaches followed an axis inherited from Yuan Dadu.',
    ['Yuan dynasty'],['Qing rule in Beijing'],['axis','palace'],'The fall of Beijing in 1644 does not date the end of Ming loyalist resistance everywhere.',{image:'images/beijing.jpg',eventIds:['palace-1420','qing-beijing']}),
  dossier('inca-empire','Inca Empire',['Inca Empire','Inka Empire'],['Tawantinsuyu','Tahuantinsuyo'],1438,1532,['Cusco'],
    'The rulers of Cusco expanded a network of roads, storehouses and regional alliances through the Andes. Many communities kept their own languages and leadership under imperial supervision.',
    [],['Spanish colonial rule (regional and gradual)'],['andes','cusco'],'The dates follow the Met’s periodization of the expanding state. Inca resistance and royal lineages continued after the capture of Atawallpa.',{image:'images/andes.jpg',eventIds:['inca-1532']}),
  dossier('gw-452','Ghana',['Ghana'],['Republic of Ghana'],1957,null,['Accra'],
    'The independent state joined the former Gold Coast and British-administered Togoland in 1957. Ghana joined the United Nations on 8 March and became a republic in 1960.',
    ['Gold Coast','British-administered Togoland'],[],['ghana','republic','togoland','unGhana','accra'],'Independence falls on 6 March 1957. CShapes also uses this identifier and the name Ghana for earlier colonial observations.',{eventIds:['ghana-independence','ghana-republic']}),
]

export const conflicts = [
  {year:300,name:'Parthian Empire',text:'The source labels a Parthian empire 76 years after the end of the Arsacid dynasty.',sourceIds:['parthia','ctesiphon']},
  {year:1200,name:'Fatimid Caliphate',text:'This label extends Fatimid rule beyond the end of the dynasty in 1171.',sourceIds:['fatimid']},
  {year:1600,name:'Inca Empire',text:'The upstream index lists an Inca Empire in 1600. Its GeoJSON has no corresponding polygon, and the label conflicts with the Andean chronology.',sourceIds:['andes']},
]
