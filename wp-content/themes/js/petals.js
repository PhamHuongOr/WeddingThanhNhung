(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const smallScreen = window.matchMedia('(max-width: 767px)');
    const colors = ['#efadc0', '#f4c5ce', '#eaa0b5', '#f8d5dc'];
    let layer;

    function updatePetals() {
        if (reducedMotion.matches) {
            layer?.remove();
            layer = undefined;
            return;
        }

        if (!layer) {
            layer = document.createElement('div');
            layer.className = 'petals-layer';
            layer.setAttribute('aria-hidden', 'true');
            layer.inert = true;
            document.body.append(layer);
        }

        const count = smallScreen.matches ? 12 : 20;
        const petals = document.createDocumentFragment();
        for (let index = 0; index < count; index++) {
            const petal = document.createElement('span');
            petal.className = 'falling-petal';
            const duration = 14 + Math.random() * 10;
            const size = 10 + Math.random() * 10;
            petal.style.left = `${(index + Math.random()) / count * 100}%`;
            petal.style.setProperty('--petal-size', `${size}px`);
            petal.style.setProperty('--petal-color', colors[index % colors.length]);
            petal.style.setProperty('--petal-opacity', (0.5 + Math.random() * 0.3).toFixed(2));
            petal.style.setProperty('--fall-duration', `${duration}s`);
            petal.style.setProperty('--fall-delay', `${-index / count * duration}s`);
            petal.style.setProperty('--petal-drift', `${Math.random() * 160 - 80}px`);
            petal.style.setProperty('--sway-duration', `${3 + Math.random() * 3}s`);
            petal.style.setProperty('--turn-duration', `${5 + Math.random() * 5}s`);
            petal.style.setProperty('--petal-rotation', `${Math.random() * 360}deg`);

            const sway = document.createElement('span');
            sway.className = 'petal-sway';
            petal.append(sway);
            petals.append(petal);
        }
        layer.replaceChildren(petals);
        layer.classList.toggle('is-paused', document.hidden);
    }

    document.addEventListener('visibilitychange', () => {
        layer?.classList.toggle('is-paused', document.hidden);
    });
    reducedMotion.addEventListener('change', updatePetals);
    smallScreen.addEventListener('change', updatePetals);
    updatePetals();
})();
