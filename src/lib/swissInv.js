// Export a scan as a Swiss-Inv inventory (Cirkla's national data structure for reusable building parts,
// version 1.0-2024). Swiss-Inv fixes the field names, which are "muss" (required) or "kann" (optional), and the
// values of the choice lists, so field names and list values below are copied from the official template and
// must stay in German, exactly as written there (including its spelling).
//
// The workbook has a "Gebäude" sheet (one value per field), a "Bauteile" sheet (one row per part, Stufe 1 then
// Stufe 2 fields), a "Fotos" sheet with the part photos, and an "Info" sheet on how the values were made.
// Required cells we could not fill are yellow, and every choice-list cell offers its list as a dropdown.

import { itemImpact } from './impact'
import { catalogFor } from './materials'

export const SWISS_INV_VERSION = '1.0-2024'

// ---- eBKP-H element groups (2 digits) --------------------------------------------------------------------------

export const EBKP = {
  A01: 'Grundstück, Baurecht', B04: 'Erschliessung durch Werkleitungen',
  C01: 'Fundament, Bodenplatte', C02: 'Wandkonstruktion', C03: 'Stützenkonstruktion',
  C04: 'Deckenkonstruktion, Dachkonstruktion', C05: 'Ergänzende Leistung zu Konstruktion',
  D01: 'Elektroanlagen', D02: 'Gebäudeautomation', D03: 'Sicherheitsanlage', D04: 'Technische Brandschutzanlage',
  D05: 'Wärmetechnische Anlage', D06: 'Kältetechnische Anlage', D07: 'Lufttechnische Anlage',
  D08: 'Wassertechnische Anlage', D09: 'Abwassertechnische Anlage', D10: 'Gastechnische Anlage',
  D11: 'Anlage für Spezialmedien', D12: 'Beförderungsanlage',
  E01: 'Äussere Wandbekleidung unter Terrain', E02: 'Äussere Wandbekleidung über Terrain', E03: 'Elemente in Aussenwand',
  F01: 'Dachhaut', F02: 'Element zu Dach',
  G01: 'Trennwand, Innentür, Innentor', G02: 'Bodenbelag', G03: 'Wandbekleidung', G04: 'Deckenbekleidung',
  G05: 'Einbauten, Schutzeinrichtung zu Ausbau', G06: 'Ergänzende Leistung zu Ausbau',
  H01: 'Produktionsanlage', H02: 'Laboranlage', H04: 'Wäscherei- Reinigungsanlage', H05: 'Anlage für Gesundheit',
  H06: 'Anlage für Bildung, Kultur', H07: 'Sportanlage, Freizeitanlage', H08: 'Anlage für Erholung',
  H09: 'Weitere Nutzungsspezifische Anlage',
  I01: 'Umgebungsgestaltung', I02: 'Bauwerk in der Umgebung', I03: 'Grünfläche', I04: 'Hartfläche',
  I05: 'Technik Umgebung', I06: 'Austattung Umgebung',
  J01: 'Mobiliar', J02: 'Kleininventar', J03: 'Textilien', J04: 'Kunst am Bau',
}

// What each label the app knows becomes: German name, eBKP group and IFC entity. A door could also be an exterior
// door (E03); the scan cannot tell, so interior is assumed and the dropdown lets the person change it. `material` is
// set only where the label itself says it: a door of unknown material stays empty rather than guessed.
export const PARTS = {
  doors: { name: 'Tür', ebkp: 'G01', ifc: 'IfcDoor' },
  window_frames: { name: 'Fenster', ebkp: 'E03', ifc: 'IfcWindow' },
  bricks: { name: 'Backstein', ebkp: 'C02', ifc: 'IfcWall', material: 'clay' },
  concrete_beams: { name: 'Betonträger', ebkp: 'C04', ifc: 'IfcBeam', material: 'concrete' },
  wooden_beams: { name: 'Holzbalken', ebkp: 'C04', ifc: 'IfcBeam', material: 'wood' },
  floor_tiles: { name: 'Bodenplatten', ebkp: 'G02', ifc: 'IfcCovering', material: 'ceramic' },
  stone_slabs: { name: 'Natursteinplatten', ebkp: 'G02', ifc: 'IfcCovering', material: 'stone' },
  cabinet: { name: 'Schrank', ebkp: 'J01', ifc: 'IfcFurniture' },
  wardrobe: { name: 'Kleiderschrank', ebkp: 'J01', ifc: 'IfcFurniture' },
  shelf: { name: 'Regal', ebkp: 'J01', ifc: 'IfcFurniture' },
  table: { name: 'Tisch', ebkp: 'J01', ifc: 'IfcFurniture' },
  chair: { name: 'Stuhl', ebkp: 'J01', ifc: 'IfcFurniture' },
  armchair: { name: 'Sessel', ebkp: 'J01', ifc: 'IfcFurniture' },
  sofa: { name: 'Sofa', ebkp: 'J01', ifc: 'IfcFurniture' },
  bed: { name: 'Bett', ebkp: 'J01', ifc: 'IfcFurniture' },
  radiator: { name: 'Heizkörper', ebkp: 'D05', ifc: 'IfcSpaceHeater' },
  sink: { name: 'Lavabo', ebkp: 'D08', ifc: 'IfcSanitaryTerminal' },
  toilet: { name: 'WC', ebkp: 'D08', ifc: 'IfcSanitaryTerminal' },
  bathtub: { name: 'Badewanne', ebkp: 'D08', ifc: 'IfcSanitaryTerminal' },
  lamp: { name: 'Leuchte', ebkp: 'D01', ifc: 'IfcLightFixture' },
  mirror: { name: 'Spiegel', ebkp: 'J02', ifc: 'IfcFurnishingElement' },
}

export function partInfo(label) {
  return PARTS[label] ?? { name: catalogFor(label).name, ebkp: '', ifc: '' }
}

const MATERIAL_DE = {
  wood: 'Holz', metal: 'Metall', aluminium: 'Aluminium', glass: 'Glas', pvc: 'Kunststoff (PVC)',
  plastic: 'Kunststoff', composite: 'Holzwerkstoff', clay: 'Backstein (Ton)', concrete: 'Beton',
  ceramic: 'Keramik', stone: 'Naturstein', fabric: 'Textil',
}

// Our three conditions onto the Swiss-Inv list (it also has "neuwertig", which a scan cannot judge).
const CONDITION_DE = { good: 'leichte Gebrauchsspuren', fair: 'starke Gebrauchsspuren', poor: 'beschädigt' }

const UNIT_DE = { pc: 'Stk.', m: 'm1', m1: 'm1', m2: 'm2', m3: 'm3', kg: 'kg', t: 'To' }

// ---- choice lists (copied from the template) -------------------------------------------------------------------

const LISTS = {
  ebkp: Object.keys(EBKP),
  ebkpName: Object.values(EBKP), // same order as ebkp
  bauwerksart: ['I Wohnen MFH', 'II Wohnen EFH', 'III Verwaltung', 'IV Schule', 'V Verkauf', 'VI Restaurant',
    'VII Versammlungslokal', 'VIII Spital', 'IX Industrie', 'X Lager', 'XI Sportbaute', 'XII Hallenbad'],
  bauweise: ['schwer', 'mittel', 'leicht', 'sehr leicht'],
  umbau: ['Modernisierung', 'Dachsanierung', 'Fensteraustausch', 'Fassadensanierung',
    'Erneuerung der technischen Installationen', 'Innenraumsanierung', 'Austausch der Beleuchtung', 'Andere'],
  erschliessung: [
    'Gut zugänglich (Zugang für Lieferwagen / Personen- o/u Warenlift vorhanden)',
    'Schlecht zugänglich (Kein Zugang für Lieferwagen / Personen- o/u Warenlift nicht vorhanden)',
  ],
  ereignisse: ['Keine aussergewöhnliche Einzelereignisse in der Bauwerksgeschichte', 'Erdbeben',
    'Überschwemmungen/Wasserschäden', 'Brandschäden', 'Schneelastschäden (Einsturz durch schwere Schneelast)',
    'Sturmschäden (z.B. durch Orkane oder Tornados)', 'Blitzschlag (z.B. Brandschaden oder strukturelle Beeinträchtigung)',
    'Bodenabsenkungen (z.B. durch Erdrutsche oder Setzungen)', 'Vandalismus oder Sabotage', 'Schäden durch Baumfall',
    'Ungewöhnliche Materialfehler (z.B. Betonrisse oder Stahlermüdung)', 'Schädlingsbefall (z.B. Termiten oder Pilzbefall)',
    'Vibrationsschäden (z.B. durch nahegelegene Bauprojekte oder Verkehr)', 'Andere'],
  einheit: ['Stk.', 'm1', 'm2', 'm3', 'kg', 'To'],
  schadstoff: ['ja', 'nein', 'Verdacht', 'nicht getestet'],
  zustand: ['neuwertig', 'leichte Gebrauchsspuren', 'starke Gebrauchsspuren', 'beschädigt'],
  verbindung: ['Verbindung unbekannt', 'Geschraubt', 'Genagelt', 'Geklebt', 'Geschweisst', 'Genietet',
    'Verzahnt (z.B. bei Holzverbindungen)', 'Gefalzt (z.B. bei Blechverbindungen)', 'Gesteckt (Stecksysteme)',
    'Gepresst (z.B. Pressverbindungen bei Metall)', 'Geklemmt', 'Geclipst (z.B. bei Kunststoffelementen)',
    'Gebördelt (z.B. an Rohrverbindungen)', 'Verzapft (z.B. traditionelle Holzverbindungen)',
    'Gesteckt und geklemmt (Kombinationstechniken)', 'Verlötet (z.B. bei Metallrohren)',
    'Verschweisst und verschraubt (Kombinationsverbindung)', 'Andere'],
  potential: ['gut', 'mittel', 'schlecht', 'unbekannt'],
  dokumente: ['Gebäudebeschreibung', 'Skizzen', 'Pläne', 'technischen Datenblätter', 'Punktwolke', '3D Modell', 'Andere'],
  schadstoffart: ['Asbest', 'CO2 (Kohlendioxid)', 'CP', 'FCKW / HFCKW / FKW', 'Feinstaub', 'Formaldehyd', 'HBCD',
    'Holzschutzmittel', 'Invasive Neophyten', 'Ionisierende Strahlung', 'Kohlenwasserstoffe',
    'Künstliche Mineralfasern', 'Legionellen', 'Nikotin', 'Nutzungsbedingte Belatungen', 'PAK', 'PFOS', 'PCB',
    'Radon', 'Schimmel', 'Schlacke', 'Schwermetalle', 'VOC', 'Andere'],
  exposition: ['Überdacht (geschützt, aber nicht vollständig innen)',
    'Innenraum (komplett vor Witterungseinflüssen geschützt)',
    'Bewittert (direkt der Witterung ausgesetzt, z.B. Regen, Schnee, Wind)',
    'Erdberührt (Material in direktem Kontakt mit dem Erdreich)',
    'Teilweise überdacht (teilweise Schutz, jedoch begrenzt der Witterung ausgesetzt)',
    'Unterwasser (dauerhaft oder zeitweise im Wasser)',
    'Spritzwasserbereich (gelegentlich Spritzwasser ausgesetzt, z.B. bei Fassaden in Bodennähe)',
    'Frost-/Tauwetterbereich (Material dem Wechsel von Frost und Tauwetter ausgesetzt)',
    'UV-Belastung (starkem Sonnenlicht und UV-Strahlung ausgesetzt)',
    'Chemikalieneinfluss (Exposition gegenüber aggressiven Chemikalien oder Umgebungen, z.B. Industriegebiete)',
    'Kondensationsbelastung (Material regelmässig Kondensation ausgesetzt, z.B. in Feuchträumen)',
    'Windbelastung (besonders starken Winden ausgesetzt, z.B. bei hohen Gebäuden oder exponierten Lagen)', 'Andere'],
  demontierbarkeit: ['gering', 'mittel', 'hoch', 'unbekannt'],
  status: ['eingebaut', 'zwischengelagert', 'wiedereingebaut'],
  lagerung: ['Zerbrechlich (vorsichtiger Umgang erforderlich)', 'Zu verpacken (Schutz durch Verpackung notwendig)',
    'Trockenlagerung (Lagerung in trockenen, feuchtigkeitsgeschützten Räumen)',
    'Vertikallagerung (Bauteil muss aufrecht gelagert werden)',
    'Auf Paletten zu lagern (Lagerung auf Paletten für stabilen Transport und Lagerung)',
    'Stapelfähig (Bauteil kann gestapelt werden)', 'Nicht stapelfähig (kein Stapeln zulässig)',
    'Klimatisierte Lagerung (Lagerung bei kontrollierter Temperatur und Feuchtigkeit)',
    'Lagerung im Innenbereich (muss vor Witterung geschützt im Innenbereich gelagert werden)',
    'Verschlossen zu lagern (Lagerung in gesicherten oder verschlossenen Räumen)',
    'Lagerung mit Polsterung (zusätzlicher Schutz durch Polstermaterial erforderlich)',
    'Waagerechte Lagerung (Bauteil muss liegend gelagert werden)',
    'Feuchtigkeitsgeschützt verpacken (Schutzverpackung gegen Feuchtigkeit notwendig)',
    'Frostfreie Lagerung (Lagerung muss in frostfreien Bereichen erfolgen)',
    'Korrosionsgeschützt lagern (besondere Massnahmen zum Schutz vor Korrosion erforderlich)',
    'Schwerlasttransport erforderlich (spezialisierter Transport für schwere Bauteile)'],
}

export const ACCESS_OPTIONS = [
  ['good', LISTS.erschliessung[0]],
  ['poor', LISTS.erschliessung[1]],
]

// ---- the building (Gebäude sheet) ------------------------------------------------------------------------------

// [key in the details, Swiss-Inv field, must, list]. Keys without a value in the details stay empty in the file.
const BUILDING_FIELDS = [
  ['VERORTUNG'],
  ['egrid', 'Katasternummer Grundstück', true],
  ['egid', 'Gebäudenummer', true],
  ['street', 'Adresse', true],
  ['houseNumber', 'Hausnummer', true],
  ['zip', 'PLZ', true],
  ['city', 'Ort', true],
  ['country', 'Land', false],
  ['ALLGEMEINE GEBÄUDEDATEN'],
  ['buildingType', 'Bauwerksart', false, 'bauwerksart'],
  ['construction', 'Bauweise', false, 'bauweise'],
  ['yearBuilt', 'Baujahr', false],
  ['volume', 'Gebäudevolumen', false],
  ['floorArea', 'Geschossfläche', false],
  ['fullFloors', 'Anzahl Vollgeschosse', false],
  ['WEITERE INFORMATIONEN'],
  ['lastRenovation', 'Jahr der letzten Umbaumassnahmen', false],
  ['renovation', 'Informationen über vergangene Umbaumassnahmen', false, 'umbau'],
  ['access', 'Grobe Erschliessung', true, 'erschliessung'],
  ['events', 'Informationen über aussergewöhnliche Einzelereignisse in der Bauwerksgeschichte', false, 'ereignisse'],
  ['buildingNotes', 'Weitere Informationen', false],
  ['KONTAKTE'],
  ['clientName', 'Name Auftraggerberin', true],
  ['clientEmail', 'Email Auftraggerberin', true],
  ['clientPhone', 'Telefon Auftraggerberin', true],
  ['auditorName', 'Name der Expertin, die das Audit durchgeführt hat', true],
  ['auditorEmail', 'Email der Expertin, die das Audit durchgeführt hat', true],
  ['auditorPhone', 'Telefon der Person, die die Bestandsaufnahme durchgeführt hat', true],
  ['architect', 'Architektin Quellobjekt', false],
  ['engineer', 'Ingenieurin Quellobjekt', false],
]

// ---- the parts (Bauteile sheet) --------------------------------------------------------------------------------

// [key in a part row, Swiss-Inv field, must, list, width]. The template names two fields twice (a choice and a
// free text for condition, and for documents); both are kept as they are.
const PART_FIELDS = [
  // Stufe 1
  ['name', 'Bezeichnung', true, null, 18],
  ['id', 'Bauteil ID', true, null, 14],
  ['partOf', 'Bestandteil von', false],
  ['ebkp', 'eBKP-H/T Nummer', true, 'ebkp', 10],
  ['ebkpName', 'eBKP-H/T Bezeichnung', true, null, 28],
  ['ifc', 'IFC Entität', false, null, 18],
  ['location', 'Verortung im Gebäude', true, null, 20],
  ['coordinates', 'Koordinaten', false],
  ['quantity', 'Menge', true, null, 9],
  ['unit', 'Einheit', true, 'einheit', 9],
  ['heightCm', 'Höhe (in cm)', true, null, 10],
  ['widthCm', 'Breite (in cm)', true, null, 10],
  ['depthCm', 'Tiefe (in cm)', true, null, 10],
  ['lengthCm', 'Länge (in cm)', true, null, 10],
  ['diameterCm', 'Durchmesser (in cm)', true, null, 12],
  ['otherDimension', 'weitere Dimension', false, null, 30],
  ['maker', 'Herstellerin', false],
  ['material', 'Materialien', false, null, 16],
  ['hazardous', 'Schadstoffbelastet', true, 'schadstoff', 14],
  ['hazardNote', 'Offenkundiger Schadstoffverdacht', false],
  ['condition', 'Gebrauchszustand und Funktionstüchtigkeit', false, 'zustand', 24],
  ['conditionNote', 'Gebrauchszustand und Funktionstüchtigkeit', false, null, 24],
  ['connection', 'Verbindungsarten (grobe Einschätzung)', true, 'verbindung', 22],
  ['potential', 'Potential für hochwertige Anschlussnutzung', false, 'potential'],
  ['potentialNote', 'Begründung der Einschätzung zum Potential für hochwertige Anschlussnutzung', false],
  ['documents', 'Liste der vorhandenen Dokumente', true, null, 24],
  ['documentNames', 'Liste der vorhandenen Dokumente', true, null, 30],
  ['photos', 'Liste der vorhandenen Fotos', true, null, 18],
  // Stufe 2
  ['installYear', 'Einbaujahr', false],
  ['productionYear', 'Produktionsjahr', false],
  ['colour', 'Farbe', false],
  ['weightKg', 'Gewicht', false],
  ['notes', 'Weitere Informationen', false],
  ['hazardType', 'Art von Schadstoff', false, 'schadstoffart'],
  ['exposure', 'Exposition/Bewitterung', false, 'exposition', 24],
  ['dismantlability', 'Demontierbarkeit', false, 'demontierbarkeit'],
  ['dismantleNeeds', 'Voraussetzungen für die Demontage', false],
  ['dismantlePhase', 'Phase der Demontage', false],
  ['availableFrom', 'Start Verfügbarkeit', true, null, 14],
  ['availableUntil', 'Ende Verfügbarkeit', true, null, 14],
  ['status', 'Status', false, 'status', 12],
  ['storageLocation', 'Lagerort', false],
  ['storedIn', 'Datum Einlagerung', false],
  ['storedOut', 'Datum Auslagerung', false],
  ['storageNeeds', 'Voraussetzungen für die Lagerung (Aufbereitung)', false, 'lagerung'],
  ['ghgKg', 'THG Einsparungen', false, null, 12],
  ['savedMaterial', 'Eingesparte Material- / Rohstoffmenge', false],
  ['otherMeasure', 'weiteren Messgrösse', false],
]

// A part's length and diameter are required only where they apply (beams, pipes); an empty one is not flagged.
const ONLY_WHERE_IT_APPLIES = new Set(['lengthCm', 'diameterCm'])

// ---- what the seller types in ----------------------------------------------------------------------------------

const STORE_KEY = 's4r.swissInv'

export const EMPTY_DETAILS = {
  egrid: '', egid: '', street: '', houseNumber: '', zip: '', city: '', country: 'Schweiz', access: '',
  clientName: '', clientEmail: '', clientPhone: '', auditorName: '', auditorEmail: '', auditorPhone: '',
  room: '', floor: '', availableFrom: '', availableUntil: '',
}

// Kept per person, so someone else signing in on this browser does not see the contacts.
const storeKey = (user) => `${STORE_KEY}.${user?.id ?? 'guest'}`

/**
 * The details last typed in, with the signed-in person as client and auditor until something else is typed. The
 * building and contacts carry over to the next scan; the room does not, since each scan is another room.
 */
export function loadDetails(user, scanId) {
  let saved = {}
  try {
    saved = JSON.parse(localStorage.getItem(storeKey(user)) || '{}') ?? {}
  } catch {
    saved = {}
  }
  const me = {
    clientName: user?.name ?? '', clientEmail: user?.email ?? '', clientPhone: user?.phone ?? '',
    auditorName: user?.name ?? '', auditorEmail: user?.email ?? '', auditorPhone: user?.phone ?? '',
  }
  const details = { ...EMPTY_DETAILS }
  for (const key of Object.keys(details)) {
    details[key] = saved[key] || me[key] || details[key]
  }
  if (saved.scanId !== scanId) details.room = ''
  return details
}

export function storeDetails(details, user, scanId) {
  try {
    localStorage.setItem(storeKey(user), JSON.stringify({ ...details, scanId }))
  } catch {
    // private mode: the details last until the page is closed
  }
}

// Swiss-Inv formats, checked so a typo is caught before the file goes out. Empty is allowed: it is flagged instead.
const CHECKS = {
  egrid: [/^CH\d{12}$/, 'CH and 12 digits, e.g. CH579178879912'],
  egid: [/^\d{1,9}$/, 'Up to 9 digits, e.g. 302061460'],
  zip: [/^\d{4}$/, '4 digits'],
  houseNumber: [/^\d+\s*[a-zA-Z]?$/, 'A number, e.g. 12 or 12a'],
  clientEmail: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'An email address'],
  auditorEmail: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'An email address'],
}

/** Field key -> what is wrong with it, for values typed in the wrong format. */
export function detailErrors(details) {
  const errors = {}
  for (const [key, [pattern, hint]] of Object.entries(CHECKS)) {
    const value = String(details[key] ?? '').trim()
    if (value && !pattern.test(key === 'egrid' ? value.toUpperCase().replace(/\s/g, '') : value)) errors[key] = hint
  }
  const from = details.availableFrom
  const until = details.availableUntil
  if (from && until && until < from) errors.availableUntil = 'Must be after the start'
  return errors
}

const REQUIRED_DETAILS = [
  'egrid', 'egid', 'street', 'houseNumber', 'zip', 'city', 'access',
  'clientName', 'clientEmail', 'clientPhone', 'auditorName', 'auditorEmail', 'auditorPhone',
  'room', 'floor', 'availableFrom', 'availableUntil',
]

/** The required details still empty. The file can be made without them; their cells are marked. */
export const missingDetails = (details) => REQUIRED_DETAILS.filter((key) => !String(details[key] ?? '').trim())

// ---- building the rows -----------------------------------------------------------------------------------------

const round = (value, digits = 0) => {
  if (!Number.isFinite(value)) return null
  const f = 10 ** digits
  return Math.round(value * f) / f
}

// "2026-03-01" -> "01.03.2026", the date format Swiss-Inv asks for.
export const swissDate = (iso) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
  return match ? `${match[3]}.${match[2]}.${match[1]}` : ''
}

// "Raum 114_2.OG", the location format of the template.
export function locationText(details) {
  const room = String(details.room ?? '').trim()
  const floor = String(details.floor ?? '').trim()
  if (!room && !floor) return ''
  const roomPart = room && !/^raum\b/i.test(room) ? `Raum ${room}` : room
  return [roomPart, floor].filter(Boolean).join('_')
}

const slug = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// The id the server gave the object ("door-2"), which the mask images and the PDF show too; else one made here.
function partId(item, info, counters) {
  if (/^[a-z][a-z _]*-\d+$/i.test(item.id ?? '')) return slug(item.id)
  const base = slug(info.name) || 'bauteil'
  counters[base] = (counters[base] ?? 0) + 1
  return `${base}-${counters[base]}`
}

const photoOf = (item) => {
  const match = /^data:image\/(jpe?g|png);base64,/.exec(item.image ?? '')
  return match ? { extension: match[1] === 'png' ? 'png' : 'jpeg', base64: item.image } : null
}

/** One Swiss-Inv part row per scanned item. */
export function partRows(items, details, { job } = {}) {
  const counters = {}
  const documents = job?.model ? ['Punktwolke', '3D Modell', 'Andere'] : ['Andere'] // "Andere" is the PDF report
  const documentNames = ['Scan4Reuse Bericht (PDF)', ...(job?.masks ? ['Maskenbilder (ZIP)'] : [])]
  const location = locationText(details)
  return items.map((item) => {
    const info = partInfo(item.label)
    const id = partId(item, info, counters)
    const quantity = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 1
    const unit = item.unit || catalogFor(item.label).unit
    const material = MATERIAL_DE[item.material] ?? MATERIAL_DE[info.material] ?? ''
    const photo = photoOf(item)
    const co2 = itemImpact(item).co2Kg
    return {
      name: info.name,
      id,
      ebkp: info.ebkp,
      ebkpName: EBKP[info.ebkp] ?? '',
      ifc: info.ifc,
      location,
      quantity: round(quantity, 2),
      unit: UNIT_DE[unit] ?? unit,
      heightCm: round(item.heightCm),
      widthCm: round(item.widthCm),
      depthCm: round(item.depthCm),
      otherDimension: item.partial
        ? 'Mindestmass: das Bauteil war im Scan nur teilweise sichtbar, bitte nachmessen'
        : '',
      material,
      hazardous: 'nicht getestet',
      condition: CONDITION_DE[item.condition] ?? '',
      connection: 'Verbindung unbekannt',
      documents: documents.join(', '),
      documentNames: documentNames.join(', '),
      photos: photo ? `${id}.${photo.extension === 'png' ? 'png' : 'jpg'}` : '',
      photo,
      availableFrom: swissDate(details.availableFrom),
      availableUntil: swissDate(details.availableUntil),
      status: 'eingebaut',
      ghgKg: round(co2 / quantity, 1),
    }
  })
}

// ---- the workbook ----------------------------------------------------------------------------------------------

const MISSING_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2A8' } }
const HEAD_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF018058' } }
const SECTION_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4F3EC' } }
const WHITE_BOLD = { bold: true, color: { argb: 'FFFFFFFF' } }

const colName = (n) => {
  let s = ''
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s
  return s
}

/** The size of a photo made to fit a box, keeping its shape. */
async function fitPhoto(src, maxWidth, maxHeight) {
  const image = new Image()
  image.src = src
  await image.decode()
  const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight)
  return { width: Math.round(image.naturalWidth * scale), height: Math.round(image.naturalHeight * scale) }
}

const isEmpty = (value) => value === null || value === undefined || value === ''

/** Lay the inventory out as an .xlsx file. Returns the file as a blob with the name to save it under. */
export async function buildSwissInv(items, details, { title = '', job = null } = {}) {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Scan4Reuse'
  wb.created = new Date()

  // The choice lists live on a hidden last sheet, so a dropdown can be longer than Excel's 255 characters.
  const listRange = Object.fromEntries(
    Object.entries(LISTS).map(([key, values], i) => [key, `Listen!$${colName(i + 1)}$2:$${colName(i + 1)}$${values.length + 1}`]),
  )
  const dropdown = (cell, key) => {
    cell.dataValidation = {
      type: 'list', allowBlank: true, formulae: [listRange[key]],
      showErrorMessage: true, errorStyle: 'warning', error: 'Wert gemäss Swiss-Inv-Auswahlliste wählen.',
    }
  }

  // Gebäude
  const building = wb.addWorksheet('Gebäude', { views: [{ state: 'frozen', ySplit: 1 }] })
  building.columns = [{ width: 46 }, { width: 60 }, { width: 12 }]
  const head = building.addRow(['Datenfeld', 'Wert', 'Muss / Kann'])
  head.eachCell((cell) => Object.assign(cell, { fill: HEAD_FILL, font: WHITE_BOLD }))
  const values = {
    ...details,
    egrid: String(details.egrid ?? '').toUpperCase().replace(/\s/g, ''),
    access: ACCESS_OPTIONS.find(([key]) => key === details.access)?.[1] ?? '',
  }
  for (const [key, label, must, list] of BUILDING_FIELDS) {
    if (!label) {
      const row = building.addRow([key])
      row.getCell(1).font = { bold: true }
      row.eachCell({ includeEmpty: true }, (cell) => (cell.fill = SECTION_FILL))
      building.mergeCells(`A${row.number}:C${row.number}`)
      continue
    }
    const value = String(values[key] ?? '').trim()
    const row = building.addRow([label, value, must ? 'Muss' : 'Kann'])
    row.getCell(2).alignment = { wrapText: true }
    if (list) dropdown(row.getCell(2), list)
    if (must && !value) row.getCell(2).fill = MISSING_FILL
  }

  // Bauteile: a section row, then the field names, then muss/kann, then one row per part.
  const parts = wb.addWorksheet('Bauteile', { views: [{ state: 'frozen', xSplit: 2, ySplit: 3 }] })
  const fields = PART_FIELDS
  parts.columns = fields.map(([key, , , , width]) => ({ key, width: width ?? 16 }))
  const stage2 = fields.findIndex(([key]) => key === 'installYear') + 1
  for (const [text, from, to] of [['BAUTEIL STUFE 1', 1, stage2 - 1], ['BAUTEIL STUFE 2', stage2, fields.length]]) {
    const cell = parts.getCell(1, from)
    cell.value = text
    cell.fill = SECTION_FILL
    cell.font = { bold: true }
    parts.mergeCells(1, from, 1, to)
  }
  const names = parts.getRow(2)
  const musts = parts.getRow(3)
  fields.forEach(([, label, must], i) => {
    const name = names.getCell(i + 1)
    name.value = label
    name.fill = HEAD_FILL
    name.font = WHITE_BOLD
    name.alignment = { wrapText: true, vertical: 'top' }
    musts.getCell(i + 1).value = must ? 'Muss' : 'Kann'
    musts.getCell(i + 1).font = { italic: true, color: { argb: 'FF60706C' } }
  })
  names.height = 48

  // A formula, so the name follows when someone picks another eBKP number.
  const numberCol = colName(fields.findIndex(([key]) => key === 'ebkp') + 1)
  const nameRange = listRange.ebkpName
  const ebkpNameOf = (r, result) => ({
    formula: `IFERROR(INDEX(${nameRange},MATCH(${numberCol}${r},${listRange.ebkp},0)),"")`,
    result,
  })

  const rows = partRows(items, details, { job })
  rows.forEach((part) => {
    const row = parts.addRow(Object.fromEntries(fields.map(([key]) => [key, isEmpty(part[key]) ? null : part[key]])))
    row.getCell('ebkpName').value = ebkpNameOf(row.number, part.ebkpName)
    fields.forEach(([key, , must, list], i) => {
      const cell = row.getCell(i + 1)
      if (list) dropdown(cell, list)
      if (must && isEmpty(part[key]) && !ONLY_WHERE_IT_APPLIES.has(key)) cell.fill = MISSING_FILL
    })
  })
  // Rows to add parts by hand keep the dropdowns too.
  for (let r = rows.length + 4; r < rows.length + 54; r += 1) {
    parts.getCell(r, fields.findIndex(([key]) => key === 'ebkpName') + 1).value = ebkpNameOf(r, '')
    fields.forEach(([, , , list], i) => list && dropdown(parts.getCell(r, i + 1), list))
  }

  // Fotos: the photo of each part under the file name the Bauteile sheet gives it.
  const photos = wb.addWorksheet('Fotos')
  photos.columns = [{ header: 'Bauteil ID', width: 16 }, { header: 'Dateiname', width: 22 }, { header: 'Foto', width: 30 }]
  photos.getRow(1).eachCell((cell) => Object.assign(cell, { fill: HEAD_FILL, font: WHITE_BOLD }))
  for (const part of rows.filter((row) => row.photo)) {
    const row = photos.addRow([part.id, part.photos])
    row.height = 120
    try {
      const size = await fitPhoto(part.photo.base64, 200, 150)
      const imageId = wb.addImage(part.photo)
      photos.addImage(imageId, { tl: { col: 2, row: row.number - 1 }, ext: size })
    } catch {
      row.getCell(3).value = 'Foto konnte nicht gelesen werden'
    }
  }

  // Info: where the values come from, in German like the rest of the file.
  const info = wb.addWorksheet('Info')
  info.columns = [{ width: 34 }, { width: 100 }]
  const notes = [
    ['Datenstruktur', `Swiss-Inv ${SWISS_INV_VERSION} (Cirkla), Stufe 1 und Stufe 2`],
    ['Erstellt mit', 'Scan4Reuse'],
    ['Scan', title],
    ['Erstellt am', swissDate(new Date().toISOString())],
    ['Gelbe Felder', 'Muss-Felder ohne Wert. Bitte vor der Weitergabe ergänzen.'],
    ['Abmessungen', 'Aus dem 3D-Scan gemessen (Schätzung). Bauteile mit "Mindestmass" waren nur teilweise sichtbar und sind nachzumessen. Länge und Durchmesser nur, wo zutreffend.'],
    ['eBKP und IFC', 'Aus der erkannten Objektart abgeleitet. Türen sind als Innentür (G01) erfasst; Aussentüren bitte auf E03 ändern.'],
    ['Schadstoffe', '"nicht getestet": ohne Schadstoffanalyse einer zertifizierten Fachperson wird kein anderer Wert eingetragen.'],
    ['Verbindungsarten', '"Verbindung unbekannt", bis die Verbindung vor Ort geprüft ist.'],
    ['Materialien', 'Aus dem Scan erkannt (Bildanalyse), noch nicht auf die SIG-éco21-Liste abgeglichen.'],
    ['THG Einsparungen', 'kg CO2-eq pro Einheit, berechnet mit den Werten der KBOB-Liste.'],
    ['Fotos', 'Ein Foto pro Bauteil aus dem Scan (Blatt "Fotos"). Swiss-Inv verlangt mindestens 3 Fotos (frontal, seitlich, Detail).'],
  ]
  notes.forEach(([key, value]) => {
    const row = info.addRow([key, value])
    row.getCell(1).font = { bold: true }
    row.getCell(2).alignment = { wrapText: true }
  })

  const lists = wb.addWorksheet('Listen', { state: 'hidden' })
  Object.entries(LISTS).forEach(([key, values], i) => {
    lists.getColumn(i + 1).values = [key, ...values]
  })

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const name = `Swiss-Inv_${slug(title) || 'scan'}.xlsx`
  return { blob, name, rows }
}
