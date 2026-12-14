import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ProductImg from './ProductImg';
import { getCard, getPokemonSpeciesDetails } from './tcgdex';

const TYPE_COLORS = {
  grass: '#6a9b42', fire: '#e56d3d', water: '#4d8ccc', lightning: '#d3a322', electric: '#d3a322',
  psychic: '#a15b9a', fighting: '#a94e42', darkness: '#55516a', dark: '#55516a', metal: '#8295a1',
  steel: '#8295a1', fairy: '#ce78a4', dragon: '#8c68b5', colorless: '#8a8a7e', normal: '#8a8a7e',
};
const titleCase = (value = '') => value.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

function getEnglishFlavorText(species) {
  return species?.flavor_text_entries?.find((entry) => entry.language?.name === 'en')?.flavor_text?.replace(/[\f\n]/g, ' ') || '';
}

function getTypeColor(card) {
  const key = (card?.types?.[0] || card?.type || 'colorless').toLowerCase();
  return TYPE_COLORS[key] || TYPE_COLORS.colorless;
}

function CardViewer({ pokemon, card, cardIndex, totalCards, onNavigate, onClose, allCards, onSelectCard, cardStatus, errorMessage }) {
  const [details, setDetails] = useState(null);
  const [speciesDetails, setSpeciesDetails] = useState(null);
  const [detailsStatus, setDetailsStatus] = useState('loading');
  const [closing, setClosing] = useState(false);
  const viewerRef = useRef(null);
  const closeTimer = useRef(null);
  const closeRef = useRef(null);
  const navigateRef = useRef(null);

  const closeViewer = useCallback(() => {
    if (closing) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(onClose, 230);
  }, [closing, onClose]);

  closeRef.current = closeViewer;
  navigateRef.current = onNavigate;

  useEffect(() => {
    if (!card?.id) {
      setDetails(null);
      setDetailsStatus('idle');
      return undefined;
    }
    const controller = new AbortController();
    setDetails(null);
    setSpeciesDetails(null);
    setDetailsStatus('loading');
    getCard(card.id, controller.signal)
      .then((data) => { setDetails(data); setDetailsStatus('ready'); })
      .catch((error) => { if (error.name !== 'AbortError') setDetailsStatus('unavailable'); });
    getPokemonSpeciesDetails(pokemon.number, controller.signal)
      .then(setSpeciesDetails)
      .catch((error) => { if (error.name !== 'AbortError') setSpeciesDetails(null); });
    return () => controller.abort();
  }, [card?.id, pokemon.number]);

  useEffect(() => {
    viewerRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current?.();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigateRef.current?.(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigateRef.current?.(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const attacks = details?.attacks || [];
  const abilities = details?.abilities || [];
  const weaknesses = details?.weaknesses || [];
  const resistances = details?.resistances || [];
  const flavorText = useMemo(() => getEnglishFlavorText(speciesDetails), [speciesDetails]);
  const cardImage = details?.image || card?.image;
  const visibleCards = useMemo(() => {
    const first = Math.max(0, Math.min(cardIndex - 3, allCards.length - 7));
    return allCards.slice(first, first + 7).map((print, offset) => ({ print, index: first + offset }));
  }, [allCards, cardIndex]);

  const handlePointerMove = (event) => {
    const cardElement = event.currentTarget.querySelector('.tcg-card');
    if (!cardElement) return;
    const bounds = cardElement.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    cardElement.style.setProperty('--tilt-x', `${(0.5 - y) * 12}deg`);
    cardElement.style.setProperty('--tilt-y', `${(x - 0.5) * 14}deg`);
    cardElement.style.setProperty('--shine-x', `${x * 100}%`);
    cardElement.style.setProperty('--shine-y', `${y * 100}%`);
  };

  const resetTilt = (event) => {
    const cardElement = event.currentTarget.querySelector('.tcg-card');
    if (!cardElement) return;
    cardElement.style.setProperty('--tilt-x', '0deg');
    cardElement.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <div className={`card-viewer-backdrop ${closing ? 'closing' : ''}`} onClick={closeViewer}>
      <section className={`card-viewer ${closing ? 'closing' : ''}`} role="dialog" aria-modal="true" aria-label={`${pokemon.name} Pokemon trading card`} tabIndex="-1" ref={viewerRef} onClick={(event) => event.stopPropagation()}>
        <header className="card-viewer-header"><div className="viewer-brand"><span className="viewer-brand-mark">P</span><div><strong>POKEMON TCG</strong><small>{pokemon.name} - {String(cardIndex + 1).padStart(2, '0')} / {String(totalCards).padStart(2, '0')}</small></div></div><p>Use left and right arrow keys to browse cards</p><button className="viewer-close" onClick={closeViewer} aria-label="Close card viewer">x</button></header>

        <div className="card-viewer-content">
          {!card && cardStatus === 'loading' && <div className="viewer-message" role="status">Loading {pokemon.name} card art...</div>}
          {!card && cardStatus === 'error' && <div className="viewer-message" role="alert">{errorMessage}</div>}
          {!card && cardStatus === 'ready' && <div className="viewer-message">No card art is available for {pokemon.name}.</div>}
          {card && <>
            <div className="tcg-card-stage" onPointerMove={handlePointerMove} onPointerLeave={resetTilt} onPointerUp={resetTilt}>
              <div className="tcg-card" style={{ '--type-color': getTypeColor(details) }}>
                <ProductImg image={cardImage} title={`${card.name} ${card.localId}`} quality="high" loading="eager" />
                <span className="tcg-card-shine" aria-hidden="true" />
              </div>
            </div>

            <aside className="card-facts" style={{ '--type-color': getTypeColor(details) }}>
              <div className="card-facts-top"><span className="card-type-label">{details?.types?.join(' / ') || 'Pokemon'}</span><span className="card-number">{details?.set?.name || card.id}</span></div>
              <h1>{details?.name || card.name}</h1>
              <div className="card-subtitle-row"><span className="stage-badge">{details?.stage || details?.category || 'Pokemon'}</span><strong>{details?.hp ? `${details.hp} HP` : ''}</strong></div>
              {details?.evolveFrom && <p className="evolves-from">Evolves from {details.evolveFrom}</p>}
              {detailsStatus === 'loading' && <p className="detail-loading">Loading card details...</p>}
              {detailsStatus === 'unavailable' && <p className="detail-loading">Some card details are unavailable.</p>}
              {abilities.map((ability) => <section className="card-ability" key={ability.name}><span>ABILITY</span><strong>{ability.name}</strong><p>{ability.effect}</p></section>)}
              {attacks.map((attack, index) => <section className="card-attack" key={`${attack.name}-${index}`}><div><span className="attack-cost">{(attack.cost || []).map((type) => type.slice(0, 1)).join(' ')}</span><strong>{attack.name}</strong><b>{attack.damage}</b></div>{attack.effect && <p>{attack.effect}</p>}</section>)}
              {!!(weaknesses.length || resistances.length || details?.retreat !== undefined) && <div className="card-combat-stats"><div><small>WEAKNESS</small><strong>{weaknesses.map((item) => `${item.type} ${item.value || ''}`).join(', ') || '-'}</strong></div><div><small>RESISTANCE</small><strong>{resistances.map((item) => `${item.type} ${item.value || ''}`).join(', ') || '-'}</strong></div><div><small>RETREAT</small><strong>{details?.retreat ?? '-'}</strong></div></div>}
              <div className="card-flavor"><span>POKEDEX ENTRY</span><p>{flavorText || `${pokemon.name}, Pokedex #${String(pokemon.number).padStart(3, '0')}.`}</p></div>
              <footer className="card-legal"><span>{card.id}</span><span className="rarity-display"><b>{details?.rarity?.toLowerCase().includes('rare') ? '*' : 'o'}</b> {details?.rarity || 'Pokemon TCG'}</span><span>{details?.illustrator ? `Illus. ${details.illustrator}` : ''}</span></footer>
              <nav className="viewer-navigation" aria-label="Navigate cards"><button onClick={() => onNavigate(-1)} disabled={cardIndex === 0}>Previous</button><span>{cardIndex + 1} of {totalCards}</span><button onClick={() => onNavigate(1)} disabled={cardIndex >= totalCards - 1}>Next</button></nav>
            </aside>
          </>}
        </div>

        {visibleCards.length > 1 && <div className="viewer-card-strip" aria-label="Choose nearby card prints">{visibleCards.map(({ print, index }) => <button key={print.id} className={`viewer-card-thumb ${index === cardIndex ? 'active' : ''}`} onClick={() => onSelectCard(index)} aria-label={`View card ${index + 1}: ${print.name}`}><ProductImg image={print.image} title={print.name} /><span>{print.id}</span></button>)}</div>}
      </section>
    </div>
  );
}

export default CardViewer;
