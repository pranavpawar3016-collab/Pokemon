# Pokemon World Pokedex

A regional Pokemon Pokédex with all nine generations, scenic location backgrounds, and a full-screen trading card browser.

## Features

- Browse the Kanto through Paldea Pokédexes by generation.
- Search and paginate each region's catalog.
- View available Pokémon TCG prints with card details, keyboard navigation, and interactive tilt effects.
- Load Pokémon species from PokeAPI and trading card data and artwork from TCGdex.
- Use lazy-loaded artwork and in-memory request caches.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm start
```

The app opens at [http://localhost:3000](http://localhost:3000).

## Data and images

Pokédex data comes from [PokeAPI](https://pokeapi.co/), card data and scans come from [TCGdex](https://www.tcgdex.net/), and scenic region backgrounds are hosted by [Bulbagarden Archives](https://archives.bulbagarden.net/). The app needs an internet connection to retrieve these resources.
