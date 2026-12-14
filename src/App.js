import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';
import CardViewer from './CardViewer';
import { regions } from './regions';
import { getGenerationPokemon, getPokemonCards, getPokemonCardSearchName, getPokemonNumber, matchesPokemonName } from './tcgdex';

const PAGE_SIZE = 36;
const GENERATION_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const titleCase = (value) => value.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

function PokemonArtwork({ pokemonId, name }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const paddedId = String(pokemonId).padStart(3, '0');
  const sources = [
    `https://assets.pokemon.com/assets/cms2/img/pokedex/full/${paddedId}.png`,
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonId}.png`,
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemonId}.png`,
  ];

  useEffect(() => setSourceIndex(0), [pokemonId]);

  if (sourceIndex >= sources.length) {
    return <div className="pokemon-art-missing" role="img" aria-label={`${name} image unavailable`}><span>{name.slice(0, 1)}</span></div>;
  }

  return <img src={sources[sourceIndex]} alt={`${name} Pokemon`} loading="lazy" decoding="async" onError={() => setSourceIndex((index) => index + 1)} />;
}

function App() {
  const [activeRegion, setActiveRegion] = useState(regions[0]);
  const [pokemon, setPokemon] = useState([]);
  const [regionStatus, setRegionStatus] = useState('loading');
  const [regionError, setRegionError] = useState('');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedPokemon, setSelectedPokemon] = useState(null);
  const [pokemonCards, setPokemonCards] = useState([]);
  const [cardsStatus, setCardsStatus] = useState('idle');
  const [cardsError, setCardsError] = useState('');
  const [focusedPrintIndex, setFocusedPrintIndex] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 140);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const activeBackground = new window.Image();
    activeBackground.src = activeRegion.backdrop;
  }, [activeRegion]);

  useEffect(() => {
    const controller = new AbortController();
    setRegionStatus('loading');
    setRegionError('');
    setPokemon([]);
    setQuery('');
    setPage(1);
    getGenerationPokemon(activeRegion.generation, controller.signal)
      .then((species) => {
        const entries = species
          .map((item) => ({ ...item, number: getPokemonNumber(item.url) }))
          .filter((item) => item.number)
          .sort((a, b) => a.number - b.number);
        setPokemon(entries);
        setRegionStatus('ready');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setRegionError('Could not load this region. Check your connection and try again.');
          setRegionStatus('error');
        }
      });
    return () => controller.abort();
  }, [activeRegion]);

  useEffect(() => {
    if (!selectedPokemon) return undefined;
    const controller = new AbortController();
    setPokemonCards([]);
    setCardsStatus('loading');
    setCardsError('');
    setFocusedPrintIndex(0);
    const searchName = getPokemonCardSearchName(selectedPokemon.name);
    getPokemonCards(searchName, controller.signal)
      .then((cards) => {
        setPokemonCards(cards.filter((card) => card.image && matchesPokemonName(card.name, searchName)));
        setCardsStatus('ready');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setCardsError('Could not load card images for this Pokemon. Please try again.');
          setCardsStatus('error');
        }
      });
    return () => controller.abort();
  }, [selectedPokemon]);

  const filteredPokemon = useMemo(() => {
    const search = debouncedQuery.trim().toLowerCase();
    return search ? pokemon.filter((item) => titleCase(item.name).toLowerCase().includes(search)) : pokemon;
  }, [pokemon, debouncedQuery]);
  const totalPages = Math.max(1, Math.ceil(filteredPokemon.length / PAGE_SIZE));
  const visiblePokemon = filteredPokemon.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const focusedPrint = pokemonCards[focusedPrintIndex];

  const navigatePrint = useCallback((direction) => {
    setFocusedPrintIndex((index) => Math.max(0, Math.min(pokemonCards.length - 1, index + direction)));
  }, [pokemonCards.length]);

  const selectPrint = useCallback((index) => setFocusedPrintIndex(index), []);
  const closeViewer = useCallback(() => setSelectedPokemon(null), []);

  const openPokemon = (item) => {
    setPokemonCards([]);
    setCardsStatus('loading');
    setCardsError('');
    setFocusedPrintIndex(0);
    setSelectedPokemon(item);
  };

  const chooseRegion = (region) => {
    setActiveRegion(region);
    setSelectedPokemon(null);
  };

  return (
    <main className="app-shell pokemon-site" style={{ '--region-color': activeRegion.color, '--region-backdrop': `url("${activeRegion.backdrop}")` }}>
      <div key={activeRegion.id} className="region-background" style={{ backgroundImage: `linear-gradient(rgba(246,248,251,.34), rgba(246,248,251,.48)), url("${activeRegion.backdrop}")` }} aria-hidden="true" />
      <header className="hero pokemon-hero" id="top">
        <nav className="topbar"><a className="brand" href="#top"><span className="brand-mark">P</span> POKEMON WORLD</a><span className="nav-note">YOUR REGIONAL POKEDEX</span></nav>
        <div className="hero-copy"><p className="eyebrow">CHOOSE YOUR ADVENTURE</p><h1>Meet the Pokemon<br /><em>of {activeRegion.name}.</em></h1><p className="hero-description">Explore the Pokemon first discovered in each region, then browse their real trading card prints.</p><a className="explore-link" href="#regions">Choose a region <span>v</span></a></div>
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-pokeball" aria-hidden="true"><span /></div>
      </header>

      <section className="region-section" id="regions">
        <div className="region-heading"><div><p className="eyebrow">NINE REGIONS, ONE BIG ADVENTURE</p><h2>Where will you go<span>.</span></h2></div><span className="region-count">Select a region to open its Pokedex</span></div>
        <div className="region-list" role="tablist" aria-label="Pokemon regions">{regions.map((region) => <button key={region.id} role="tab" aria-selected={activeRegion.id === region.id} className={`region-tab ${activeRegion.id === region.id ? 'active' : ''}`} onClick={() => chooseRegion(region)} style={{ '--tab-color': region.color }}><span className="region-generation">GEN {GENERATION_ROMAN[region.generation - 1]}</span><strong>{region.name}</strong><small>{region.games}</small></button>)}</div>
      </section>

      <section className="collection region-pokedex" id="pokedex">
        <div className="section-heading"><div><p className="eyebrow">GENERATION {GENERATION_ROMAN[activeRegion.generation - 1]} POKEDEX - NATIONAL NUMBERS {activeRegion.dex}</p><h2>{activeRegion.name} Pokemon<span className="heading-dot">.</span></h2></div><span className="result-count">{pokemon.length ? `${pokemon.length} Pokemon` : 'Loading Pokedex...'}</span></div>
        <div className="pokedex-toolbar"><label className="catalog-search"><span>Find a Pokemon</span><input aria-label="Search this Pokedex" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search by Pokemon name..." disabled={!pokemon.length} /></label><span className="game-label">{activeRegion.games}</span></div>

        {regionStatus === 'loading' && <div className="catalog-message" role="status">Loading the {activeRegion.name} Pokedex...</div>}
        {regionStatus === 'error' && <div className="catalog-message error-message" role="alert">{regionError}<button onClick={() => chooseRegion(activeRegion)}>Retry</button></div>}
        {regionStatus === 'ready' && !filteredPokemon.length && <div className="catalog-message">No Pokemon match that search.</div>}

        {!!visiblePokemon.length && <><div className="scenery-caption"><span>REGION SCENE</span><a href={activeRegion.backdrop} target="_blank" rel="noreferrer">{activeRegion.landmark} &gt;</a></div><div className="pokemon-grid">{visiblePokemon.map((item) => <button className="pokemon-tile" key={`${activeRegion.id}-${item.name}`} onClick={() => openPokemon(item)} aria-label={`View ${titleCase(item.name)} trading cards`}><span className="pokemon-tile-number">#{String(item.number).padStart(3, '0')}</span><span className="pokemon-art"><PokemonArtwork pokemonId={item.number} name={titleCase(item.name)} /></span><strong>{titleCase(item.name)}</strong><span className="pokemon-tile-action">VIEW CARD ART <b>&gt;</b></span></button>)}</div></>}

        {totalPages > 1 && <nav className="pagination" aria-label="Pokedex pages"><button onClick={() => { setPage((current) => current - 1); document.getElementById('pokedex').scrollIntoView({ behavior: 'smooth' }); }} disabled={page === 1}>&lt; Previous</button><span>PAGE <b>{String(page).padStart(2, '0')}</b> / {String(totalPages).padStart(2, '0')}</span><button onClick={() => { setPage((current) => current + 1); document.getElementById('pokedex').scrollIntoView({ behavior: 'smooth' }); }} disabled={page === totalPages}>Next &gt;</button></nav>}
      </section>

      <footer className="site-footer"><span>POKEMON WORLD</span><span>Regional Pokedex by generation. Card images from TCGdex.</span><a href="#top">Back to top ^</a></footer>

      {selectedPokemon && <CardViewer pokemon={selectedPokemon} card={focusedPrint} cardIndex={focusedPrintIndex} totalCards={pokemonCards.length} allCards={pokemonCards} onNavigate={navigatePrint} onSelectCard={selectPrint} onClose={closeViewer} cardStatus={cardsStatus} errorMessage={cardsError} />}
    </main>
  );
}

export default App;
