// Santa's route and where he is at any moment. Shared by the server (which decides when a stop is reached) and the browser (which draws him).
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.SantaRoute = make(); })(this, function () {
  // He leaves his workshop and follows the night westward.
  const HOME = { name: 'North Pole Workshop', lat: 78, lng: 172 };
  const STOPS = [
    { name: 'Auckland', lat: -36.85, lng: 174.76 }, { name: 'Sydney', lat: -33.87, lng: 151.21 }, { name: 'Tokyo', lat: 35.68, lng: 139.69 },
    { name: 'Singapore', lat: 1.35, lng: 103.82 }, { name: 'Dubai', lat: 25.2, lng: 55.27 }, { name: 'Cairo', lat: 30.04, lng: 31.24 },
    { name: 'Paris', lat: 48.86, lng: 2.35 }, { name: 'London', lat: 51.51, lng: -0.13 }, { name: 'Rio de Janeiro', lat: -22.91, lng: -43.17 },
    { name: 'New York', lat: 40.71, lng: -74.0 }, { name: 'Chicago', lat: 41.88, lng: -87.63 }, { name: 'Los Angeles', lat: 34.05, lng: -118.24 }, { name: 'Honolulu', lat: 21.31, lng: -157.86 }
  ];
  // Timeline: fly to stop 0, stay, fly to stop 1, stay, ... then the run is done.
  function arrival(i, legMs, dwellMs) { return i * (legMs + dwellMs) + legMs; }
  function endMs(legMs, dwellMs) { return STOPS.length * (legMs + dwellMs); }
  // elapsed: ms since the run started. Returns where Santa is and what is next.
  function where(elapsed, legMs, dwellMs) {
    if (elapsed < 0) return { state: 'waiting', lat: HOME.lat, lng: HOME.lng, next: 0, etaMs: -elapsed };
    if (elapsed >= endMs(legMs, dwellMs)) { const l = STOPS[STOPS.length - 1]; return { state: 'done', lat: l.lat, lng: l.lng, next: STOPS.length, etaMs: 0 }; }
    const slot = legMs + dwellMs, i = Math.floor(elapsed / slot), into = elapsed - i * slot;
    const from = i === 0 ? HOME : STOPS[i - 1], to = STOPS[i];
    if (into < legMs) { const f = into / legMs; return { state: 'flying', lat: from.lat + (to.lat - from.lat) * f, lng: from.lng + (to.lng - from.lng) * f, next: i, etaMs: legMs - into }; }
    return { state: 'visiting', lat: to.lat, lng: to.lng, next: i, etaMs: slot - into + 0 };
  }
  return { HOME, STOPS, arrival, endMs, where };
});
