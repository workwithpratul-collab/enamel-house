// There is one canvas, and several places on a page where it can appear.
// Whichever place fills most of the screen gets it.
export function createPlaces() {
  const places = new Map(); // element -> { enter, seen }
  let current = null;
  let forced = null; // the booking takes the canvas while it is open

  function settle({ again = false } = {}) {
    let best = forced;
    if (!best) {
      let most = 0;
      for (const [el, place] of places) if (place.seen > most) [best, most] = [el, place.seen];
    }
    if (!best || (best === current && !again)) return;
    current = best;
    places.get(best).enter(best);
  }

  const sight = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        places.get(e.target).seen = e.intersectionRect.width * e.intersectionRect.height;
      }
      settle();
    },
    { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] },
  );

  return {
    add(el, enter) {
      places.set(el, { enter, seen: 0 });
      sight.observe(el);
    },
    force(el) {
      forced = el;
      settle();
    },
    // Enter the current place again, after the 3D has loaded or been given up.
    refresh: () => settle({ again: true }),
    isCurrent: (el) => el === current,
  };
}
