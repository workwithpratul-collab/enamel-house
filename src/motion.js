// Scroll-driven movement, for laptops with a mouse and no wish for reduced motion.
// It does two things: holds the treatment stage still while scrolling moves the
// treatment, and brings the mouth into the closing section.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const HOLD = 0.04; // a short rest at each end of the stage before it starts or lets go

export function startMotion({ stageSection, treatment, closingPlace, onArrive }) {
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({ lerp: 0.16, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  addEventListener('page-locked', () => lenis.stop());
  addEventListener('page-unlocked', () => lenis.start());

  // Created from the top of the page down, so each measures the one before it.
  const media = gsap.matchMedia();
  media.add('(min-width: 900px) and (min-height: 600px)', () => {
    const pin = ScrollTrigger.create({
      trigger: stageSection,
      start: 'top top',
      end: '+=170%',
      pin: true,
      onUpdate: ({ progress }) =>
        treatment.set(gsap.utils.clamp(0, 1, (progress - HOLD) / (1 - 2 * HOLD))),
    });
    treatment.setDrive((p) => {
      const y = pin.start + (HOLD + p * (1 - 2 * HOLD)) * (pin.end - pin.start);
      lenis.scrollTo(y, { immediate: true, force: true });
      treatment.set(p);
    });

    gsap.fromTo(
      closingPlace,
      { scale: 0.7, yPercent: -22 },
      {
        scale: 1,
        yPercent: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: closingPlace,
          start: 'top bottom',
          end: 'center 55%',
          scrub: true,
          onUpdate: ({ progress }) => onArrive(progress),
        },
      },
    );
    return () => {
      treatment.setDrive(null);
      onArrive(1);
    };
  });

  // Opening a price row or a late font changes the page's height.
  let waiting = 0;
  new ResizeObserver(() => {
    clearTimeout(waiting);
    waiting = setTimeout(() => ScrollTrigger.refresh(), 200);
  }).observe(document.querySelector('main'));
}
