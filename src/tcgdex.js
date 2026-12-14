const TCGDEX_ROOT = 'https://api.tcgdex.net/v2/en';
const POKEAPI_ROOT = 'https://pokeapi.co/api/v2';
const PAGE_SIZE = 100;
const generationCache = new Map();
const pokemonCardsCache = new Map();
const cardDetailsCache = new Map();
const speciesDetailsCache = new Map();

async function request(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Catalog request failed (${response.status}).`);
  return response.json();
}

export function getGenerationPokemon(generation, signal) {
  if (generationCache.has(generation)) return Promise.resolve(generationCache.get(generation));
  return request(`${POKEAPI_ROOT}/generation/${generation}/`, signal).then((data) => {
    const species = data.pokemon_species || [];
    generationCache.set(generation, species);
    return species;
  });
}

export async function getPokemonCards(pokemonName, signal) {
  const cacheKey = pokemonName.toLowerCase();
  if (pokemonCardsCache.has(cacheKey)) return pokemonCardsCache.get(cacheKey);
  const cards = [];
  let page = 1;

  while (page <= 50) {
    const params = new URLSearchParams({
      name: pokemonName,
      'pagination:page': String(page),
      'pagination:itemsPerPage': String(PAGE_SIZE),
    });
    const result = await request(`${TCGDEX_ROOT}/cards?${params}`, signal);
    cards.push(...result);
    if (result.length < PAGE_SIZE) break;
    page += 1;
  }

  pokemonCardsCache.set(cacheKey, cards);
  return cards;
}

export function getCard(cardId, signal) {
  if (cardDetailsCache.has(cardId)) return Promise.resolve(cardDetailsCache.get(cardId));
  return request(`${TCGDEX_ROOT}/cards/${encodeURIComponent(cardId)}`, signal).then((card) => {
    cardDetailsCache.set(cardId, card);
    return card;
  });
}

export function getPokemonSpeciesDetails(speciesId, signal) {
  if (speciesDetailsCache.has(speciesId)) return Promise.resolve(speciesDetailsCache.get(speciesId));
  return request(`${POKEAPI_ROOT}/pokemon-species/${speciesId}/`, signal).then((species) => {
    speciesDetailsCache.set(speciesId, species);
    return species;
  });
}

export function cardImageCandidates(image, preferredSize = 'low') {
  if (!image) return [];
  const base = image.replace(/\/(low|high)\.(webp|png|jpg)$/i, '');
  const sizes = preferredSize === 'high'
    ? ['high.webp', 'high.png', 'low.webp', 'low.png']
    : ['low.webp', 'low.png', 'high.webp', 'high.png'];
  return sizes.map((size) => `${base}/${size}`);
}

export function getPokemonNumber(speciesUrl) {
  const match = speciesUrl.match(/\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
}

export function getPokemonCardSearchName(speciesName) {
  const aliases = {
    'nidoran-f': 'nidoran',
    'nidoran-m': 'nidoran',
    'mr-mime': 'mr mime',
    'mime-jr': 'mime jr',
    'type-null': 'type null',
    'farfetchd': "farfetch'd",
    'flabebe': 'flabebe',
  };
  return aliases[speciesName] || speciesName.replace(/-/g, ' ');
}

export function matchesPokemonName(cardName, pokemonName) {
  const normalize = (value) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const card = normalize(cardName);
  const pokemon = normalize(pokemonName);
  return card === pokemon || card.startsWith(`${pokemon} `) || card.includes(` ${pokemon} `) || card.endsWith(` ${pokemon}`);
}
