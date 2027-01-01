/* FINAL: o preço nasce atrás da duna e a notificação chega */
(() => {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.final .preco, .final .chamada', {
      yPercent: 75, ease: 'none',
      scrollTrigger: { trigger: '.final', start: 'top 75%', end: 'top 12%', scrub: 0.5 }
    });
    // desce como notificação e dá uma tremidinha, uma vez só
    gsap.timeline({ scrollTrigger: { trigger: '.chao', start: 'top 78%', once: true } })
      .from('.chao .aviso', { y: -130, scale: 0.8, autoAlpha: 0, duration: 0.7, ease: 'back.out(1.5)' }, 0.25)
      .to('.chao .aviso', { keyframes: { rotation: [0, -1.6, 1.6, -1.2, 1.2, 0] }, duration: 0.45, ease: 'none' }, '+=0.1');
  });
})();
