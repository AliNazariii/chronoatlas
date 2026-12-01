# Historical QA

Historical QA compares a published coordinate observation with an independently documented place, political status, or event. It also checks what the interface can legitimately infer. A name match alone cannot establish continuity of sovereignty.

## Reference cases

The table gives direct results from the local **detail** geometries using the application’s spatial index and point-in-polygon predicate. It uses the curated coordinates from the gazetteer. The compact geometries may differ near coasts and frontiers.

| Query | Observed geometry label | Historical check |
| --- | --- | --- |
| Rome and London, 100 CE | Roman Empire at both points | Londinium already functioned as a provincial centre. The modern London pin lies west of the Roman settlement, so the result only supports the broad regional association. [London Museum](https://www.londonmuseum.org.uk/collections/london-stories/timeline-roman-london-londinium/) |
| Ctesiphon, 100 CE | Parthian Empire | The Arsacid winter residence is documented. Rome's temporary occupation in 116 belongs to an event at a separate date. [The Met](https://www.metmuseum.org/essays/ctesiphon) |
| Susa and modern Tehran, 500 BCE | Achaemenid Empire at both points | Susa has palace evidence. The Tehran query only places a modern coordinate inside a reconstruction. The documented Qajar court at Tehran is much later. [UNESCO on Susa](https://whc.unesco.org/en/list/1455/) · [Golestan Palace](https://whc.unesco.org/en/list/1422/) |
| Baghdad, 800 CE | Abbasid Caliphate | Baghdad was an Abbasid capital by this date. Check that the event for its foundation uses 762, and the change to Samarra uses 836. [The Met](https://www.metmuseum.org/essays/the-art-of-the-abbasid-period-750-1258) · [UNESCO](https://whc.unesco.org/en/list/276/) |
| Cairo, 1000 CE | Fatimid Caliphate | The city’s foundation in 969 and transfer of the caliphal seat in 973 belong to different years. [The Met](https://www.metmuseum.org/essays/the-art-of-the-fatimid-period-909-1171) |
| Beijing, 1300 CE | Great Khanate | The polygon uses the source’s broad label. Dadu, the Yuan capital, occupied part of present Beijing. The Forbidden City must not appear as a completed building in 1300. [UNESCO on the axis](https://whc.unesco.org/en/list/1714/) · [Imperial Palaces](https://whc.unesco.org/en/list/439/) |
| Cusco, 1500 CE | Inca Empire | Archaeological and historical evidence identifies Cusco as the capital. The result cannot establish an exact administrative frontier in mountain valleys. [UNESCO](https://whc.unesco.org/en/list/273/) |
| Accra, January 1957 and January 1958 | Ghana, GW 452, in both. The earlier record gives colony under the United Kingdom and the later record gives independent. | Independence came on 6 March 1957. The underlying records change that day even though the label and outline persist. Compare the legal status and the dates rather than reading a new state from changed area. [Ghana Judicial Service](https://www.judicial.gov.gh/index.php/after-independence) · [UN resolution](https://digitallibrary.un.org/record/208000) |

## Conflicts and gaps to check on every refresh

- The raw 1492 benchmark at Cusco includes both *Quechua* and *Wari*. Wari florescence predates that year by centuries. Neither label establishes Wari political rule in fifteenth-century Cusco. Preserve the source in the raw archive and consult the importer's quarantine ledger for release treatment. [Met on Wari chronology](https://www.metmuseum.org/exhibitions/listings/2013/feathered-walls) · [UNESCO on Cusco](https://whc.unesco.org/en/list/273/)
- Inspect the source's *Parthian Empire* at 300 and *Fatimid Caliphate* at 1200 against independent chronologies. For 1600, its metadata index also lists an *Inca Empire*, although the corresponding GeoJSON contains no Inca feature. The Andean chronology independently contradicts that index entry. Check the pipeline ledger and ensure an unqualified political assertion never reaches a dossier or location history. [Parthia](https://www.metmuseum.org/essays/the-parthian-empire-247-b-c-224-a-d) · [Fatimids](https://www.metmuseum.org/essays/the-art-of-the-fatimid-period-909-1171) · [Andes](https://www.metmuseum.org/toah/ht/08/sanc.html)
- Visit Samarra in 836 and Ctesiphon in 116. The point event has independent evidence even when a benchmark-year polygon is unavailable. The map should surface the gap and offer neighboring observations. [Samarra](https://whc.unesco.org/en/list/276/) · [Ctesiphon](https://www.metmuseum.org/essays/ctesiphon)
- Use the year control to cross 1 BCE into 1 CE. Check that neither data exports nor date labels introduce a civil year zero. Select the Roman dossier and distinguish its pre-division endpoint of 395 from 476 in the West and 1453 in the East. [The Met](https://www.metmuseum.org/essays/the-roman-empire-27-b-c-393-a-d)
- A medieval label “Ghana” and the current state of Ghana require separate identities. The modern independent state's period begins in 1957 and its GW source key also appears on colonial observations. Test a colonial and a medieval observation separately.
