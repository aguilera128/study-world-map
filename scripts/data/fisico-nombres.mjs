// Las otras formas de escribir el nombre de un accidente geográfico, para el reto «Nombrar» escribiendo.
//
// Los datos rotulan cada uno de una manera («Tíber», «Mar Mediterráneo», «Everest», «Montes Urales») y
// quien juega escribe la suya: «Río Tíber», «Mediterráneo», «Monte Everest», «los Urales». De la forma
// rotulada se saca el nombre propio, sin la palabra que dice qué es, y se le ponen las que admite su
// clase. Son listas de palabras por idioma, no traducciones de los nombres. Lo que quede ambiguo
// («Alaska» es golfo, cordillera y península) lo descarta scripts/build-fisico.mjs.

/** Preposiciones que unen la palabra genérica con el nombre propio. */
const DE = {
  es: ['de los ', 'de la ', 'del ', 'de '],
  fr: ['de la ', "de l'", 'des ', 'du ', 'de ', "d'", "l'"],
  it: ['dello ', 'della ', "dell'", 'delle ', 'degli ', 'dei ', 'del ', 'di ', "d'"],
  pt: ['dos ', 'das ', 'do ', 'da ', 'de '],
  ca: ['de les ', 'de la ', "de l'", 'dels ', 'del ', 'de ', "d'"],
  gl: ['dos ', 'das ', 'do ', 'da ', 'de '],
  en: ['of the ', 'of '],
  de: ['von '],
  eu: [],
  zh: [],
};

/** Palabras que dicen qué es, delante del nombre: se quitan para sacar el nombre propio. */
const DELANTE = {
  es: { rio: ['Río'], lago: ['Lago'], oceano: ['Océano'], mar: ['Mar'], golfo: ['Golfo', 'Bahía'], estrecho: ['Estrecho', 'Canal', 'Paso', 'Pasaje'], cordillera: ['Cordillera', 'Montes', 'Montañas', 'Macizo'], pico: ['Monte', 'Pico', 'Volcán', 'Macizo'], desierto: ['Desierto'], meseta: ['Meseta'], llanura: ['Llanura', 'Cuenca', 'Región'], peninsula: ['Península', 'Cabo'], isla: ['Islas', 'Isla', 'Archipiélago'] },
  fr: { rio: ['Fleuve', 'Rivière'], lago: ['Lac'], oceano: ['Océan'], mar: ['Mer'], golfo: ['Golfe', 'Baie', 'Mer'], estrecho: ['Détroit', 'Canal', 'Passage', 'Pas'], cordillera: ['Cordillère', 'Chaîne', 'Montagnes', 'Monts', 'Massif', 'Plateaux'], pico: ['Mont', 'Pic', 'Volcan', 'Massif', 'Jbel'], desierto: ['Désert'], meseta: ['Plateau'], llanura: ['Plaine', 'Bassin'], peninsula: ['Péninsule', 'Cap'], isla: ['Îles', 'Île', 'Archipel'] },
  it: { rio: ['Fiume'], lago: ['Lago'], oceano: ['Oceano'], mar: ['Mare', 'Mar'], golfo: ['Golfo', 'Baia'], estrecho: ['Stretto', 'Stretti', 'Canale'], cordillera: ['Catena', 'Monti', 'Montagne', 'Cordigliera', 'Acrocoro'], pico: ['Monte', 'Picco', 'Pico', 'Vulcano', 'Massiccio', 'Jbel'], desierto: ['Deserto'], meseta: ['Altopiano', 'Planalto'], llanura: ['Pianura', 'Bacino', 'Bassopiano'], peninsula: ['Penisola', 'Capo'], isla: ['Isole', 'Isola'] },
  pt: { rio: ['Rio'], lago: ['Lago'], oceano: ['Oceano'], mar: ['Mar'], golfo: ['Golfo', 'Baía'], estrecho: ['Estreito', 'Canal', 'Passagem'], cordillera: ['Cordilheira', 'Montanhas', 'Montes', 'Planalto'], pico: ['Monte', 'Pico', 'Vulcão', 'Maciço', 'Pirâmide', 'Jbel'], desierto: ['Deserto'], meseta: ['Planalto'], llanura: ['Planície', 'Bacia'], peninsula: ['Península', 'Cabo'], isla: ['Ilhas', 'Ilha', 'Arquipélago'] },
  ca: { rio: ['Riu', 'Río'], lago: ['Llac'], oceano: ['Oceà'], mar: ['Mar'], golfo: ['Golf', 'Badia'], estrecho: ['Estret', 'Canal', 'Pas'], cordillera: ['Serralada', 'Muntanyes', 'Massís', 'Altiplà'], pico: ['Mont', 'Pic', 'Volcà', 'Massís'], desierto: ['Desert'], meseta: ['Altiplà'], llanura: ['Plana', 'Conca'], peninsula: ['Península', 'Cap'], isla: ['Illes', 'Illa'] },
  gl: { rio: ['Río'], lago: ['Lago'], oceano: ['Océano'], mar: ['Mar'], golfo: ['Golfo', 'Baía'], estrecho: ['Estreito', 'Canle', 'Canal', 'Paso'], cordillera: ['Cordilleira', 'Cordal', 'Montañas', 'Montes', 'Macizo'], pico: ['Monte', 'Pico', 'Volcán', 'Macizo', 'Jebel'], desierto: ['Deserto'], meseta: ['Altiplano'], llanura: ['Chaira', 'Bacía', 'Conca fluvial'], peninsula: ['Península', 'Cabo'], isla: ['Illas', 'Illa', 'Arquipélago'] },
  en: { rio: ['River'], lago: ['Lake'], mar: ['Sea'], golfo: ['Gulf', 'Bay'], estrecho: ['Strait'], pico: ['Mount', 'Mont', 'Jbel', 'Pico'], peninsula: ['Cape'], isla: ['Mainland'] },
  de: { rio: ['Rio', 'Río'], golfo: ['Golf'], estrecho: ['Straße'], pico: ['Mount', 'Mont', 'Jbel'], meseta: ['Hochland'], cordillera: ['Hochland'], peninsula: ['Kap'] },
  eu: { oceano: ['Ozeano'], peninsula: ['Penintsula'], rio: ['Río'] },
  zh: {},
};

/** Lo mismo, detrás del nombre. En alemán pueden ir pegadas («Baikalsee»); en chino, siempre. */
const DETRAS = {
  en: { rio: ['River'], lago: ['Lake'], oceano: ['Ocean'], mar: ['Sea'], golfo: ['Bay', 'Gulf'], estrecho: ['Strait', 'Channel', 'Canal', 'Passage'], cordillera: ['Mountains', 'Range', 'Highlands'], pico: ['Massif', 'volcano'], desierto: ['Desert'], meseta: ['Plateau'], llanura: ['Plain', 'basin'], peninsula: ['Peninsula'], isla: ['Islands', 'Island', 'Isles'] },
  de: { rio: ['Strom'], lago: ['See'], golfo: ['Bay', 'Golf'], estrecho: ['Straße', 'Kanal'], cordillera: ['Gebirge', 'Kette'], pico: ['Massiv'], desierto: ['Wüste'], meseta: ['Plateau', 'Hochland'], llanura: ['Becken'], peninsula: ['Halbinsel'], isla: ['Inseln', 'Insel'] },
  eu: { rio: ['ibaia'], lago: ['aintzira'], oceano: ['ozeanoa'], mar: ['itsasoa'], golfo: ['golkoa', 'badia'], estrecho: ['itsasartea', 'pasaia', 'kanala'], cordillera: ['mendiak', 'mendikatea', 'mendigunea'], pico: ['mendia'], desierto: ['basamortua'], meseta: ['goi-ordokia'], peninsula: ['penintsula'], isla: ['uharteak', 'uhartea'] },
  zh: { rio: ['河', '江'], lago: ['湖'], estrecho: ['海峡', '运河'], cordillera: ['山脉', '山'], pico: ['火山', '峰', '山'], desierto: ['沙漠'], meseta: ['高原'], llanura: ['平原', '盆地'], peninsula: ['半岛'], isla: ['群岛', '岛'] },
};

/**
 * Las que se le pueden poner al nombre propio («X»), como se dice en cada idioma. Con «*», unido por
 * cualquiera de sus preposiciones o por ninguna («Desierto *X»: Desierto del Sahara).
 */
const FORMAS = {
  es: { rio: ['Río X'], lago: ['Lago X', 'Lago de X'], estrecho: ['Estrecho *X'], cordillera: ['Cordillera *X', 'Montes X', 'Montañas X'], pico: ['Monte X', 'Pico X', 'Pico de X', 'Pico del X'], desierto: ['Desierto *X'], meseta: ['Meseta *X'], peninsula: ['Península *X'], isla: ['Isla X', 'Isla de X', 'Islas X'] },
  fr: { rio: ['Fleuve X', 'Rivière X'], lago: ['Lac X', 'Lac de X', "Lac d'X"], estrecho: ['Détroit *X'], cordillera: ['Cordillère *X', 'Chaîne *X', 'Massif *X', 'Monts X', 'Montagnes X'], pico: ['Mont X', 'Pic X', 'Pic du X'], desierto: ['Désert *X'], meseta: ['Plateau *X'], peninsula: ['Péninsule *X'], isla: ['Île X', 'Île de X', "Île d'X", 'Île de la X', 'Îles X'] },
  it: { rio: ['Fiume X'], lago: ['Lago X', 'Lago di X', "Lago d'X"], estrecho: ['Stretto *X'], cordillera: ['Catena *X', 'Cordigliera *X', 'Monti X'], pico: ['Monte X', 'Picco X'], desierto: ['Deserto *X'], meseta: ['Altopiano *X'], peninsula: ['Penisola *X'], isla: ['Isola X', 'Isola di X', "Isola d'X", 'Isole X'] },
  pt: { rio: ['Rio X'], lago: ['Lago X', 'Lago de X', 'Lago do X'], estrecho: ['Estreito *X'], cordillera: ['Cordilheira *X', 'Montes X', 'Montanhas X'], pico: ['Monte X', 'Pico X', 'Pico do X'], desierto: ['Deserto *X'], meseta: ['Planalto *X'], peninsula: ['Península *X'], isla: ['Ilha X', 'Ilha de X', 'Ilha da X', 'Ilhas X'] },
  ca: { rio: ['Riu X'], lago: ['Llac X', 'Llac de X', "Llac d'X"], estrecho: ['Estret *X'], cordillera: ['Serralada *X', 'Muntanyes X', 'Monts X'], pico: ['Mont X', 'Pic X', 'Pic de X', "Pic d'X", 'Pic del X'], desierto: ['Desert *X'], meseta: ['Altiplà *X'], peninsula: ['Península *X'], isla: ['Illa X', 'Illa de X', "Illa d'X", 'Illes X'] },
  gl: { rio: ['Río X'], lago: ['Lago X', 'Lago de X'], estrecho: ['Estreito *X'], cordillera: ['Cordilleira *X', 'Montes X', 'Montañas X'], pico: ['Monte X', 'Pico X', 'Pico do X'], desierto: ['Deserto *X'], meseta: ['Altiplano *X'], peninsula: ['Península *X'], isla: ['Illa X', 'Illa de X', 'Illas X'] },
  en: { rio: ['River X', 'X River'], lago: ['Lake X', 'X Lake'], estrecho: ['X Strait', 'Strait of X', 'Straits of X'], cordillera: ['X Mountains', 'X Range'], pico: ['Mount X', 'Mt X', 'X Mountain'], desierto: ['X Desert'], meseta: ['X Plateau'], peninsula: ['X Peninsula'], isla: ['X Island', 'X Islands', 'Island of X'] },
  de: { rio: ['Fluss X', 'X Fluss'], lago: ['X See', 'Xsee', 'Lake X'], golfo: ['Golf von X'], estrecho: ['X Straße', 'Straße von X'], cordillera: ['X Gebirge', 'Xgebirge'], pico: ['Berg X', 'Mount X'], desierto: ['Wüste X', 'X Wüste', 'Xwüste'], meseta: ['X Hochland', 'Hochland von X'], peninsula: ['Halbinsel X', 'X Halbinsel'], isla: ['Insel X', 'X Inseln'] },
  eu: { rio: ['X ibaia'], lago: ['X aintzira'], mar: ['X itsasoa'], estrecho: ['X itsasartea'], cordillera: ['X mendiak', 'X mendilerroa', 'X mendikatea'], pico: ['X mendia'], desierto: ['X basamortua'], meseta: ['X goi-ordokia'], peninsula: ['X penintsula'], isla: ['X uhartea', 'X uharteak'] },
  zh: { rio: ['X河'], lago: ['X湖'], cordillera: ['X山脉', 'X山'], pico: ['X山', 'X峰'], desierto: ['X沙漠'], meseta: ['X高原'], peninsula: ['X半岛'], isla: ['X岛'] },
};

/** Clases en las que se usa una palabra u otra: a «Montes Urales» también se le dice «Cordillera de los Urales». */
const INTERCAMBIABLES = new Set(['cordillera', 'pico', 'isla']);

/** Los picos que son volcanes: solo a ellos se les puede llamar así. */
const VOLCANES = new Set(['cotopaxi', 'mount-elbrus', 'mount-kilimanjaro', 'chimborazo-volcano', 'mount-kenya', 'mount-etna', 'mount-fuji', 'mount-vesuvius', 'pico-de-orizaba', 'popocatepetl', 'teide', 'mount-ararat'].map((id) => `pico-${id}`));
const VOLCAN = { es: ['Volcán X', 'Volcán de X', 'Volcán del X'], en: ['X volcano', 'Volcano X'], fr: ['Volcan X', 'Volcan du X'], de: ['Vulkan X'], it: ['Vulcano X'], pt: ['Vulcão X', 'Vulcão do X'], ca: ['Volcà X', 'Volcà del X'], gl: ['Volcán X', 'Volcán do X'], eu: ['X sumendia'], zh: ['X火山'] };

/**
 * A los que no se les puede quitar la palabra: lo que queda es otro sitio, más conocido («California» es
 * el estado, «Antártica» el continente, «Arabia» la península), en alguno de los idiomas.
 */
const SIN_SOLTAR = new Set([
  'golfo-gulf-of-california', 'peninsula-baja-california-peninsula', 'peninsula-antarctic-peninsula', 'cordillera-alaska-range', 'desierto-arabian-desert', 'mar-labrador-sea',
  'estrecho-florida-strait', 'estrecho-bosporus', 'estrecho-english-channel', 'cordillera-sierra-nevada', 'llanura-north-european-plain',
]);

/** Nombres corrientes que no salen de los datos quitando o poniendo una palabra. */
const APARTE = {
  // Océanos, mares, golfos y estrechos
  'oceano-atlantic-ocean': { de: ['Atlantik'] },
  'oceano-pacific-ocean': { de: ['Pazifik'], eu: ['Ozeano Pazifikoa', 'Pazifikoa'] },
  'oceano-indian-ocean': { de: ['Indik'] },
  'oceano-arctic-ocean': { es: ['Océano Glacial Ártico'], pt: ['Oceano Glacial Ártico'], it: ['Oceano Artico', 'Artico'], de: ['Nordpolarmeer'] },
  'oceano-southern-ocean': { es: ['Océano Austral', 'Océano Glacial Antártico'], en: ['Antarctic Ocean'], fr: ['Océan Antarctique'], de: ['Südpolarmeer', 'Antarktischer Ozean'], eu: ['Ozeano Antartikoa'] },
  'mar-caribbean-sea': { es: ['Mar del Caribe'], de: ['Karibik'], it: ['Mar dei Caraibi'], pt: ['Mar do Caribe', 'Caribe'], ca: ['Mar del Carib'] },
  'mar-south-china-sea': { es: ['Mar de la China Meridional'] },
  'mar-east-china-sea': { es: ['Mar de la China Oriental'] },
  'mar-arabian-sea': { es: ['Mar de Arabia'] },
  'mar-adriatic-sea': { de: ['Adria'] },
  'mar-aegean-sea': { de: ['Ägäis'] },
  'mar-red-sea': { ca: ['Mar Roig'] },
  'mar-baltic-sea': { eu: ['Baltikoa', 'Baltiko itsasoa'] },
  'golfo-bay-of-bengal': { es: ['Golfo de Bengala'] },
  'estrecho-drake-passage': { es: ['Paso de Drake'], ca: ['Passatge de Drake'] },
  'estrecho-english-channel': { fr: ['Canal de la Manche'], it: ['Canale della Manica'] },
  'estrecho-bosporus': { zh: ['博斯普鲁斯海峡'] },
  // Montañas y picos
  'cordillera-rocky-mountains': { en: ['Rockies'] },
  'cordillera-ural-mountains': { en: ['Urals'] },
  'pico-jbel-toubkal': { es: ['Toubkal', 'Monte Toubkal'] },
  'pico-denali': { es: ['McKinley', 'Monte McKinley'], en: ['McKinley', 'Mount McKinley'] },
  'pico-mount-vesuvius': { ca: ['Vesuvi', 'Mont Vesuvi'], gl: ['Vesuvio', 'Monte Vesuvio'] },
  // Ríos y lagos
  'rio-amazon': { it: ['Rio delle Amazzoni', 'Amazzoni'], zh: ['亚马孙河'] },
  'rio-mississippi': { es: ['Mississippi', 'Río Mississippi'] },
  'rio-missouri': { es: ['Missouri', 'Río Missouri'] },
  'rio-yellow': { es: ['Huang He'], en: ['Huang He'], fr: ['Huang He'], de: ['Huang He'], it: ['Huang He'], pt: ['Huang He'], ca: ['Huang He'], gl: ['Huang He'], eu: ['Huang He'] },
  'rio-grande': { gl: ['Río Grande', 'Río Bravo'], en: ['Rio Grande', 'Rio Bravo'], es: ['Río Grande'], fr: ['Rio Grande'], de: ['Rio Grande'], it: ['Rio Grande'] },
  'lago-great-bear': { es: ['Gran Lago del Oso'], fr: ["Grand lac de l'Ours"] },
  'lago-great-slave': { es: ['Gran Lago del Esclavo'], fr: ['Grand lac des Esclaves'] },
  'lago-great-salt': { es: ['Gran Lago Salado'], fr: ['Grand Lac Salé'], it: ['Gran Lago Salato'], pt: ['Grande Lago Salgado'] },
  'lago-geneva': { zh: ['日内瓦湖'] },
  // Los datos lo llaman por su otro nombre inglés, «Nyanza».
  'lago-nyanza': { en: ['Lake Victoria', 'Victoria'] },
  // Lo que queda del mar de Aral por el sur: quien escribe «Mar de Aral» lo ha reconocido.
  'lago-south-aral-sea': { es: ['Mar de Aral', 'Aral'], en: ['Aral Sea', 'Aral'], fr: ["Mer d'Aral", 'Aral'], de: ['Aralsee', 'Aral'], it: ["Lago d'Aral", "Mare d'Aral", 'Aral'], pt: ['Mar de Aral', 'Aral'], ca: ["Mar d'Aral", 'Aral'], gl: ['Mar de Aral', 'Aral'], eu: ['Aral itsasoa', 'Aral'], zh: ['咸海'] },
  // Tierras
  'llanura-pampas': { es: ['Pampa', 'La Pampa', 'Llanura pampeana'] },
  'meseta-tibetan-plateau': { es: ['Meseta del Tíbet', 'Tíbet'], en: ['Tibet'], fr: ['Plateau du Tibet', 'Tibet'] },
  'peninsula-arabian-peninsula': { es: ['Península de Arabia'] },
  'peninsula-balkans': { es: ['Península de los Balcanes'], fr: ['Péninsule balkanique'] },
  'peninsula-labrador-peninsula': { fr: ['Péninsule du Labrador'] },
  'peninsula-baja-california-peninsula': { es: ['Baja California', 'Península de Baja California'], en: ['Baja California'], it: ['Bassa California'], pt: ['Baixa Califórnia'], ca: ['Baixa Califòrnia'] },
  'peninsula-mainland-southeast-asia': { zh: ['中南半岛'] },
  'desierto-libyan-desert': { es: ['Desierto de Libia'] },
  'desierto-syrian-desert': { es: ['Desierto de Siria'] },
  'isla-great-britain': { es: ['Isla de Gran Bretaña'] },
  'isla-hawaiian-islands': { en: ['Hawaii'] },
  'isla-balearic-islands': { en: ['Balearics'] },
  'isla-falkland-islands': { it: ['Isole Falkland', 'Falkland', 'Malvine', 'Isole Malvine'], pt: ['Malvinas', 'Ilhas Malvinas'], ca: ['Malvines', 'Illes Malvines'], eu: ['Malvinak', 'Malvina uharteak'] },
};

/** Con una de estas palabras dentro, el nombre ya dice qué es: «Sierra Morena» no pide «Montes» delante. */
const YA_DICEN = {
  es: ['Sierra', 'Sistema', 'Gran', 'Grandes', 'Cuerno', 'Subcontinente'],
  fr: ['Sierra', 'Système', 'Grand', 'Grande', 'Terre', 'Corne', 'Sous-continent', 'Cordillère', 'Plateau'],
  it: ['Sierra', 'Sistema', 'Gran', 'Grande', 'Terra', 'Corno', 'Subcontinente'],
  pt: ['Sierra', 'Serra', 'Sistema', 'Gran', 'Grande', 'Terra', 'Corno', 'Subcontinente'],
  ca: ['Sierra', 'Serralades', 'Sistema', 'Gran', 'Terra', 'Banya', 'Subcontinent'],
  gl: ['Sierra', 'Serra', 'Sistema', 'Gran', 'Terra', 'Corno', 'Subcontinente'],
  en: ['Sierra', 'System', 'Sistema', 'Great', 'Horn', 'subcontinent'],
  de: ['Sierra', 'Great', 'Große', 'Großer', 'Westlicher', 'Horn', 'Subkontinent', 'Meer', 'Meerbusen', 'Golfe', 'Gelber', 'Range', 'Mountains', 'Scheidegebirge'],
  eu: ['Sierra', 'sistema', 'Handia', 'Adarra', 'azpikontinentea', 'lurmuturra', 'Itsaso', 'Mendi', 'Mount', 'Island', 'Islands'],
  zh: [],
};
const VOCAL = /^[aeiouhyàáâäèéêëìíîïòóôöùúûü]/i;

const escapa = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Quita del nombre la palabra que dice qué es. Devuelve lo que queda, o null si no la llevaba. */
function sinGenerica(texto, clase, idioma) {
  const delante = DELANTE[idioma]?.[clase];
  if (delante) {
    const m = texto.match(new RegExp(`^(?:${delante.map(escapa).join('|')})[\\s-]+(?:${DE[idioma].map(escapa).join('|') || '(?!)'})?(.+)$`, 'i'));
    if (m) return m[1];
  }
  const detras = DETRAS[idioma]?.[clase];
  if (detras) {
    const m = texto.match(new RegExp(`^(.+?)${idioma === 'de' || idioma === 'zh' ? '[\\s-]*' : '\\s+'}(?:${detras.map(escapa).join('|')})$`, 'i'));
    if (m) {
      const resto = m[1].trim();
      // En chino, un solo carácter ya no es un nombre (红海 → 红); y en euskera, lo que queda con la marca
      // de «de» (Bengalako golkoa) tampoco se dice suelto.
      if (idioma === 'zh' ? [...resto].length < 2 : idioma === 'eu' && /(ko|go|ar)$/.test(resto)) return null;
      return resto;
    }
  }
  return null;
}

/** El nombre propio, sin las palabras que dicen qué es. */
export function nombrePropio(texto, clase, idioma) {
  // Dos vueltas: «Mount-Kenya-Massiv» lleva una delante y otra detrás.
  for (let i = 0; i < 2; i++) texto = sinGenerica(texto, clase, idioma) ?? texto;
  return texto;
}

/**
 * Otras formas de escribir `texto`, el nombre de un accidente de una clase en un idioma: el nombre
 * propio a solas y con las palabras genéricas que admite.
 */
export function otrasFormas(texto, { id, kind }, idioma) {
  const formas = new Set(APARTE[id]?.[idioma] ?? []);
  for (const parte of texto.includes('/') ? texto.split('/').map((p) => p.trim()) : [texto]) {
    if (parte !== texto) formas.add(parte);
    const propio = nombrePropio(parte, kind, idioma);
    const llevaba = propio !== parte;
    if (llevaba && !SIN_SOLTAR.has(id)) formas.add(propio);
    // Ni la preposición apostrofada delante de consonante, ni nada delante de un adjetivo («etíope»).
    const suelto = !/^\p{Ll}/u.test(propio);
    const palabras = new Set(parte.toLowerCase().split(/[\s-]+/));
    const dice = [...YA_DICEN[idioma], ...Object.values(DELANTE[idioma]).flat(), ...Object.values(DETRAS[idioma] ?? {}).flat()].some((p) => palabras.has(p.toLowerCase()));
    if (!suelto || (!llevaba && dice)) continue;
    const plantillas = [...(!llevaba || INTERCAMBIABLES.has(kind) ? (FORMAS[idioma]?.[kind] ?? []) : []), ...(VOLCANES.has(id) ? VOLCAN[idioma] : [])];
    // La misma palabra que llevaba, sin preposición: «Mar Barents», «Golfo Vizcaya».
    if (llevaba) for (const p of DELANTE[idioma]?.[kind] ?? []) if (parte.toLowerCase().startsWith(`${p.toLowerCase()} `)) formas.add(`${p} ${propio}`);
    for (const p of plantillas) {
      if (p.includes("'X") && !VOCAL.test(propio)) continue;
      for (const de of p.includes('*') ? ['', ...DE[idioma].filter((d) => !d.endsWith("'") || VOCAL.test(propio))] : ['']) formas.add(p.replace('*', de).replace('X', propio));
    }
  }
  return [...formas];
}
