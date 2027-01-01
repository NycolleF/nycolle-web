/* COMO FUNCIONA: a vagoneta anda até o farol, uma etapa por vez, enquanto amanhece */
(() => {
  const cena = document.querySelector('.viagem'), passos = gsap.utils.toArray('.v-passos li');
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    cena.classList.replace('parada', 'anda');
    const ceus = gsap.utils.toArray('.v-ceu');
    gsap.set(passos.slice(1), { autoAlpha: 0 }); gsap.set(ceus.slice(1), { opacity: 0 });
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: cena, start: 'top top', end: () => '+=' + innerHeight * 3.4, pin: true, scrub: 0.5, invalidateOnRefresh: true } });
    tl.to('.v-vela', { x: () => cena.offsetWidth * (innerWidth > 860 ? 0.74 : 0.6), duration: 4 }, 0)
      .fromTo('.v-sol', { y: () => innerHeight * 0.9 }, { y: 0, duration: 3.2 }, 0.6);
    passos.forEach((p, i) => {
      if (!i) return;
      const t = i - 0.15;
      tl.to(passos[i - 1], { autoAlpha: 0, y: -50, duration: 0.18 }, t)
        .to(ceus[i], { opacity: 1, duration: 0.5 }, t - 0.2)
        .fromTo(p, { y: 60 }, { y: 0, autoAlpha: 1, duration: 0.25 }, t + 0.18);
    });
    return () => { cena.classList.replace('anda', 'parada'); gsap.set(passos, { clearProps: 'all' }); };
  });
})();
