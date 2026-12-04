// NOVA Coffee | Canvas motion and interactive storefront
// All animations run locally. Product photographs use external URLs.
'use strict';

// ==========================================================================
// 01. Shared utilities
// ==========================================================================
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const interpolate = (a, b, t) => a + (b - a) * t;
const smoothStep = t => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
};
const formatPrice = cents => `$${(cents / 100).toFixed(2)}`;
const coffeePhotoUrl = (id, width = 800) =>
    `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=82`;

// Request an appropriately sized variant instead of the full photo on every screen.
const photoAtWidth = (url, width) => {
    const photo = new URL(url);
    photo.searchParams.set('w', String(width));
    return photo.href;
};

const productPhotoSrcset = url => [320, 480, 800, 1200]
    .map(width => `${photoAtWidth(url, width)} ${width}w`)
    .join(', ');

// ==========================================================================
// 02. Product catalog and prices (integer cents)
// ==========================================================================
const products = [
    {
        id: 'espresso',
        name: 'Espresso',
        price: 300,
        type: 'hot',
        tag: 'THE ORIGINAL',
        desc: 'Bold, intense, unapologetically simple.',
        image: coffeePhotoUrl('photo-1510707577719-ae7c14805e3a'),
        color: '#eae0c8',
        liquid: '#442416'
    },
    {
        id: 'cappuccino',
        name: 'Cappuccino',
        price: 450,
        type: 'hot',
        tag: 'THE SOFT ONE',
        desc: 'Rich espresso, velvety milk, cloud-like foam.',
        image: coffeePhotoUrl('photo-1572442388796-11668a67e53d'),
        color: '#c58d58',
        liquid: '#b47c4e'
    },
    {
        id: 'latte',
        name: 'Cafe Latte',
        price: 400,
        type: 'hot',
        tag: 'THE SMOOTH ONE',
        desc: 'A mellow blend of espresso and steamed milk.',
        image: coffeePhotoUrl('photo-1561047029-3000c68339ca'),
        color: '#d7a16b',
        liquid: '#c69c71'
    },
    {
        id: 'iced',
        name: 'Iced Coffee',
        price: 500,
        type: 'cold',
        tag: 'THE COOL ONE',
        desc: 'A crisp, refreshing kick over ice.',
        image: coffeePhotoUrl('photo-1461023058943-07fcbe16d735'),
        color: '#b9a28c',
        liquid: '#65432a'
    }
];
const sizes = {
    regular: {
        name: 'Regular',
        price: 0,
        scale: 1
    },
    large: {
        name: 'Large',
        price: 100,
        scale: 1.11
    },
    extra: {
        name: 'Extra Large',
        price: 175,
        scale: 1.23
    }
};
const extraPrices = {
    Vanilla: 50,
    Caramel: 75,
    'Extra shot': 100
};

// ==========================================================================
// 03. Animation state and film chapters
// ==========================================================================
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let motionOn = !motionPreference.matches;
let animationFrameId = 0;
let filmProgress = 0;
let activeChapter = -1;
let animationTime = 0;
let lastFrameTime = 0;
let pointer = {
    x: 0, y: 0
}, targetPointer = {
    x: 0, y: 0
};
let labState = {
    color: products[0].color,
    liquid: products[0].liquid,
    scale: 1,
    cold: false
}, labScale = 1;
const chapters = [
    {
        word: 'ORIGIN.',
        label: '01 / THE ORIGIN',
        title: 'It starts<br>with a seed.',
        text: 'A world of flavor, hidden in one extraordinary little bean.'
    },
    {
        word: 'HEAT.',
        label: '02 / THE ROAST',
        title: 'Fire changes<br>everything.',
        text: 'Heat unlocks aroma, depth and the beautiful complexity of coffee.'
    },
    {
        word: 'RITUAL.',
        label: '03 / THE RITUAL',
        title: 'Make the<br>moment yours.',
        text: 'From the first aroma to the final sip. A small ritual worth slowing down for.'
    }
];
// Canvas scenes: high-DPI drawing, viewport-aware rendering and 3D projection.

// ==========================================================================
// 04. Canvas setup and high-DPI rendering
// ==========================================================================

function createCanvasSurface(id) {
    const canvas = $(id), ctx = canvas.getContext('2d');
    const s = {
        canvas,
        ctx,
        w: 1,
        h: 1,
        visible: true
    };
    function resize() {
        const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
        const width = Math.max(1, r.width);
        const height = Math.max(1, r.height);
        // Avoid clearing and reallocating the Canvas if its size did not change.
        if (s.w === width && s.h === height && s.dpr === dpr) return;
        s.w = width;
        s.h = height;
        s.dpr = dpr;
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderVisibleScenes();
    }
    s.resize = resize;
    return s;
}
const hero = createCanvasSurface('#heroCanvas'), film = createCanvasSurface('#filmCanvas'), lab = createCanvasSurface('#labCanvas');
const surfaces = [hero, film, lab];

// ==========================================================================
// 05. Drawing utilities and perspective projection
// ==========================================================================

function hexToRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function shadeColor(hex, f) {
    return `rgb(${hexToRgb(hex).map(v => Math.round(clamp(v * f, 0, 255))).join(',')})`;
}

function drawEllipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
}

function drawShadow(ctx, x, y, r, opacity = .24) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, .24);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(25,15,10,${opacity})`);
    g.addColorStop(1, 'transparent');
    drawEllipse(ctx, 0, 0, r, r, g);
    ctx.restore();
}
// A true perspective projection for the orbiting beans, and projected circular cup rims.

function projectPoint(x, y, z, scale = 1) {
    const k = 500 / (500 - z);
    return {
        x: x * k * scale,
        y: y * k * scale,
        k
    };
}

// ==========================================================================
// 06. Coffee bean illustration and orbit animation
// ==========================================================================

function drawCoffeeBean(ctx, x, y, r, angle = 0, light = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, shadeColor('#ac7043', light));
    g.addColorStop(.45, shadeColor('#744226', light));
    g.addColorStop(1, shadeColor('#341b12', light));
    ctx.beginPath();
    ctx.moveTo(-r * .73, -r * .66);
    ctx.bezierCurveTo(-r * 1.2, -r * .15, -r * .85, r * .76, -r * .05, r * .93);
    ctx.bezierCurveTo(r * .81, r * 1.03, r * 1.06, r * .06, r * .69, -r * .67);
    ctx.bezierCurveTo(r * .33, -r * 1.15, -r * .38, -r * 1.06, -r * .73, -r * .66);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = shadeColor('#2c160e', light);
    ctx.lineWidth = r * .115;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * .12, -r * .83);
    ctx.bezierCurveTo(r * .47, -r * .32, -r * .40, r * .23, r * .10, r * .85);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,205,155,${.23 * light})`;
    ctx.lineWidth = r * .045;
    ctx.beginPath();
    ctx.moveTo(-r * .20, -r * .79);
    ctx.bezierCurveTo(r * .32, -r * .30, -r * .46, r * .23, r * .01, r * .83);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,224,178,.13)';
    ctx.lineWidth = r * .035;
    ctx.beginPath();
    ctx.ellipse(-r * .24, -r * .13, r * .43, r * .68, -.1, Math.PI * .65, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
}

function drawOrbitingBeans(ctx, cx, cy, radius, phase, count, alpha, front) {
    if (alpha < .01)
        return;
    const entries = [];
    for (let i = 0; i < count; i++) {
        const a = i / count * Math.PI * 2 + phase * (.58 + (i % 3) * .12);
        const radiusFactor = .78 + (i % 5) * .075;
        const z = Math.sin(a) * 95;
        const p = projectPoint(Math.cos(a) * radius * radiusFactor, Math.sin(a) * radius * .42 + Math.cos(a * 1.7 + i) * radius * .15, z);
        entries.push({
            p,
            z,
            a,
            i
        });
    }
    entries.sort((a, b) => a.z - b.z);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const o of entries) {
        if ((o.z > 0) !== front)
            continue;
        drawCoffeeBean(ctx, cx + o.p.x, cy + o.p.y, clamp(radius * .095, 9, 29) * o.p.k * (.8 + o.i % 4 * .11), o.a * 1.25 + o.i, .85 + o.z / 420);
    }
    ctx.restore();
}

function drawOrbitRibbon(ctx, cx, cy, r, t, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 9]);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * .34, -.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
}
// Product illustration: perspective-like tapered body, projected elliptical rim, lighting and a rotating label.

// ==========================================================================
// 07. Cup illustration, steam and roasting particles
// ==========================================================================

function drawCoffeeCup(ctx, cx, cy, s, rotation, color = '#eae0c8', liquid = '#442416', cold = false, alpha = 1) {
    if (alpha <= .001)
        return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.rotate(Math.sin(rotation * .65) * .065);
    const top = -102, bottom = 105, rt = 72, rb = 49, depth = 19;
    const g = ctx.createLinearGradient(-rt, 0, rt, 0);
    g.addColorStop(0, shadeColor(color, .68));
    g.addColorStop(.19, shadeColor(color, .91));
    g.addColorStop(.42, shadeColor(color, 1.06));
    g.addColorStop(.62, shadeColor(color, .99));
    g.addColorStop(1, shadeColor(color, .66));
    ctx.beginPath();
    ctx.moveTo(-rt, top);
    ctx.lineTo(-rb, bottom);
    ctx.ellipse(0, bottom, rb, 13, 0, Math.PI, 0, true);
    ctx.lineTo(rt, top);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#20171218';
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
        let yy = 62 + i * 4;
        ctx.beginPath();
        ctx.ellipse(0, yy, 65 - i * .4, 17, 0, 0, Math.PI);
        ctx.stroke();
    }
    const yaw = Math.sin(rotation) * .48;
    ctx.translate(yaw * 36, -1);
    ctx.scale(1 - Math.abs(yaw) * .34, 1);
    ctx.fillStyle = '#201712';
    ctx.textAlign = 'center';
    ctx.font = '900 36px Space Grotesk, Arial, sans-serif';
    ctx.fillText('NOVA', 0, 12);
    ctx.font = '700 10px Arial';
    ctx.fillText('COFFEE STUDIO', 0, 29);
    ctx.font = '700 8px Arial';
    ctx.fillText('NEVER ORDINARY.', 0, 48);
    ctx.restore();
    drawEllipse(ctx, 0, top, rt + 3, depth + 3, shadeColor(color, .87));
    drawEllipse(ctx, 0, top, rt, depth, '#f6e7ce');
    drawEllipse(ctx, 0, top + 1, rt - 6, depth - 5, liquid);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, top + 1, rt - 6, depth - 5, 0, 0, Math.PI * 2);
    ctx.clip();
    if (cold) {
        for (let i = 0; i < 5; i++) {
            ctx.save();
            ctx.translate((i - 2) * 20, top + Math.sin(i * 3) * 4);
            ctx.rotate(i * .5);
            ctx.fillStyle = '#e1e9e699';
            ctx.fillRect(-8, -5, 16, 10);
            ctx.strokeStyle = '#ffffffbb';
            ctx.strokeRect(-8, -5, 16, 10);
            ctx.restore();
        }
    } else {
        ctx.strokeStyle = '#d8a875bb';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.ellipse(0, top + 1, 17 + i * 12, 3 + i * 2.2, 0, .2, Math.PI * 1.55);
            ctx.stroke();
        }
        ctx.fillStyle = '#f0c496';
        ctx.beginPath();
        ctx.moveTo(0, top + 8);
        ctx.bezierCurveTo(-33, top - 3, -7, top - 12, 0, top - 4);
        ctx.bezierCurveTo(13, top - 12, 32, top - 2, 0, top + 8);
        ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#fff6e1bb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, top, rt, depth, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
}

function drawSteam(ctx, cx, cy, scale, t, alpha = .35) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
        let f = (t * .28 + i * .23) % 1;
        let a = alpha * Math.sin(f * Math.PI);
        ctx.strokeStyle = `rgba(255,242,219,${a})`;
        let x = (i - 1.5) * 15;
        ctx.beginPath();
        ctx.moveTo(x, -f * 45);
        ctx.bezierCurveTo(x - 18, -25 - f * 55, x + 22, -45 - f * 60, x + Math.sin(t + i) * 12, -75 - f * 65);
        ctx.stroke();
    }
    ctx.restore();
}

function drawSparks(ctx, cx, cy, r, t, alpha) {
    ctx.save();
    for (let i = 0; i < 45; i++) {
        let a = i * 2.399 + t * .09;
        let d = r * (.30 + ((i * 37) % 100) / 100);
        let y = Math.sin(a) * d * .65;
        ctx.globalAlpha = alpha * (.15 + .85 * (.5 + .5 * Math.sin(t * 1.3 + i)));
        drawEllipse(ctx, cx + Math.cos(a) * d, cy + y, 1 + (i % 3) * .65, 1 + (i % 3) * .65, i % 4 === 0 ? '#d7a16b' : '#ff7846');
    }
    ctx.restore();
}

function drawHeatTrails(ctx, cx, cy, r, t, alpha) {
    if (alpha < .01)
        return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-.28);
    ctx.globalCompositeOperation = 'screen';
    for (let j = 0; j < 4; j++) {
        const offset = j * .65;
        const g = ctx.createLinearGradient(-r, 0, r, 0);
        g.addColorStop(0, '#ff784600');
        g.addColorStop(.28, '#ff7846aa');
        g.addColorStop(.54, '#f8c48e');
        g.addColorStop(.8, '#ff784677');
        g.addColorStop(1, '#ff784600');
        ctx.strokeStyle = g;
        ctx.globalAlpha = alpha * (.25 + j * .13);
        ctx.lineWidth = 2 + j * 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
            const u = i / 90;
            const x = (u * 2 - 1) * r * 1.3;
            const y = Math.sin(u * 8 + t * 1.1 + offset) * r * .26 + Math.sin(u * 3 + t * .4) * r * .16;
            if (i === 0)
                ctx.moveTo(x, y);
            else
                ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    ctx.restore();
}

// ==========================================================================
// 08. Hero, film and coffee lab scenes
// ==========================================================================

function drawHero() {
    const { ctx, w, h } = hero;
    ctx.clearRect(0, 0, w, h);
    let r = Math.min(w, h) * .37, cx = w * .5 + pointer.x * 12, cy = h * .49 + pointer.y * 9;
    let s = Math.min(w / 355, h / 350) * .94;
    const bob = motionOn ? Math.sin(animationTime * 1.35) * 8 : 0;
    drawShadow(ctx, cx, cy + 120 * s, r * .78, .26);
    drawOrbitRibbon(ctx, cx, cy, r, animationTime, '#d3a06b', .38);
    drawOrbitingBeans(ctx, cx, cy, r, animationTime * .7, 10, .95, false);
    drawCoffeeCup(ctx, cx, cy + bob, s, animationTime * .7 + pointer.x, '#eae0c8', '#442416');
    drawOrbitingBeans(ctx, cx, cy, r, animationTime * .7, 10, .95, true);
}

function drawFilm() {
    const { ctx, w, h } = film;
    ctx.clearRect(0, 0, w, h);
    let mobile = w < 720, cx = w * (mobile ? .53 : .64), cy = h * (mobile ? .36 : .48), r = Math.min(w * (mobile ? .40 : .30), h * .32), s = Math.min(r / 115, 1.8);
    let p = filmProgress;
    // The timeline is scrubbed by scroll: a bean, a roasting cloud, then a finished drink.
    let origin = 1 - smoothStep((p - .23) / .21), roast = smoothStep((p - .17) / .20) * (1 - smoothStep((p - .58) / .22)), ritual = smoothStep((p - .60) / .22);
    const phase = animationTime * .45 + p * 7;
    if (origin > .001) {
        ctx.save();
        ctx.globalAlpha = origin;
        drawOrbitRibbon(ctx, cx, cy, r * 1.1, phase, '#e6c5a2', .5);
        drawShadow(ctx, cx, cy + r * .71, r * .8, .45);
        drawCoffeeBean(ctx, cx, cy, r * .57 * (1 + p * .25), -.32 + p * 1.6 + Math.sin(animationTime * .6) * .13, 1.16);
        ctx.restore();
    }
    if (roast > .001) {
        drawSparks(ctx, cx, cy, r * 1.1, animationTime + p * 10, roast);
        drawHeatTrails(ctx, cx, cy, r, animationTime + p * 8, roast);
        drawOrbitingBeans(ctx, cx, cy, r * 1.1, phase, 22, roast, false);
        ctx.save();
        ctx.globalAlpha = roast;
        let glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * .65);
        glow.addColorStop(0, '#ff7846aa');
        glow.addColorStop(1, '#ff784600');
        drawEllipse(ctx, cx, cy, r * .65, r * .65, glow);
        ctx.restore();
        drawOrbitingBeans(ctx, cx, cy, r * 1.1, phase, 22, roast, true);
    }
    if (ritual > .001) {
        drawShadow(ctx, cx, cy + 115 * s, r * .85, .35 * ritual);
        drawSteam(ctx, cx, cy - 100 * s, s, animationTime, ritual * .5);
        drawCoffeeCup(ctx, cx, cy + (1 - ritual) * 35, s, phase * .5, '#d7a16b', '#442416', false, ritual);
        drawOrbitingBeans(ctx, cx, cy, r, phase, 8, ritual * .65, true);
    }
}

function drawLab() {
    const { ctx, w, h } = lab;
    ctx.clearRect(0, 0, w, h);
    let cx = w * .5, cy = h * .44, s = Math.min(w / 365, h / 400) * .92 * labScale;
    drawShadow(ctx, cx, cy + 115 * s, 110 * s, .25);
    drawCoffeeCup(ctx, cx, cy + (motionOn ? Math.sin(animationTime * 1.4) * 5 : 0), s, animationTime * .55, labState.color, labState.liquid, labState.cold);
    if (!labState.cold && motionOn)
        drawSteam(ctx, cx, cy - 103 * s, s, animationTime, .34);
}

// ==========================================================================
// 09. Animation loop and motion controls
// ==========================================================================

function renderVisibleScenes() {
    if (hero && hero.visible)
        drawHero();
    if (film && film.visible)
        drawFilm();
    if (lab && lab.visible)
        drawLab();
}

function animateFrame(now) {
    animationFrameId = 0;
    if (!motionOn || document.hidden)
        return;
    const dt = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, .05) : 0;
    lastFrameTime = now;
    animationTime += dt;
    pointer.x = interpolate(pointer.x, targetPointer.x, .10);
    pointer.y = interpolate(pointer.y, targetPointer.y, .10);
    labScale = interpolate(labScale, labState.scale, .10);
    renderVisibleScenes();
    if (surfaces.some(s => s.visible))
        animationFrameId = requestAnimationFrame(animateFrame);
}

function startAnimation() {
    if (motionOn && !document.hidden && !animationFrameId && surfaces.some(s => s.visible)) {
        lastFrameTime = 0;
        animationFrameId = requestAnimationFrame(animateFrame);
    }
}

function stopAnimation() {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    lastFrameTime = 0;
}

function setMotion(on) {
    motionOn = on;
    document.body.classList.toggle('motion-on', on);
    document.body.classList.toggle('motion-off', !on);
    $('#motion').setAttribute('aria-pressed', String(!on));
    $('#motion').innerHTML = on ? 'Ⅱ <span>Motion</span>' : '▶ <span>Motion</span>';
    $('#motion').setAttribute('aria-label', on ? 'Pause motion' : 'Resume motion');
    if (on) {
        updateScroll();
        startAnimation();
    } else {
        stopAnimation();
        pointer.x = pointer.y = 0;
        labScale = labState.scale;
        showChapter(filmProgress < .34 ? 0 : filmProgress < .68 ? 1 : 2);
        renderVisibleScenes();
    }
}
$('#motion').addEventListener('click', () => setMotion(!motionOn));
motionPreference.addEventListener?.('change', e => setMotion(!e.matches));
document.addEventListener('visibilitychange', () => document.hidden ? stopAnimation() : startAnimation());

// ==========================================================================
// 10. Pointer tracking and viewport observers
// ==========================================================================
$('#heroArt').addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse')
        return;
    const r = e.currentTarget.getBoundingClientRect();
    targetPointer.x = (e.clientX - r.left) / r.width * 2 - 1;
    targetPointer.y = (e.clientY - r.top) / r.height * 2 - 1;
});
$('#heroArt').addEventListener('pointerleave', () => {
    targetPointer = {
        x: 0, y: 0
    };
});
const resizeObserver = new ResizeObserver(entries => {
    for (const entry of entries) {
        surfaces.find(s => s.canvas === entry.target)?.resize();
    }
});
surfaces.forEach(s => resizeObserver.observe(s.canvas));
const canvasVisibilityObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
        const s = surfaces.find(s => s.canvas === entry.target);
        s.visible = entry.isIntersecting;
        if (s.visible && !motionOn) {
            if (s === hero)
                drawHero();
            if (s === film)
                drawFilm();
            if (s === lab)
                drawLab();
        }
    }
    startAnimation();
}, {
    rootMargin: '80px'
});
surfaces.forEach(s => canvasVisibilityObserver.observe(s.canvas));
// Scroll timeline: sticky stage and three selectable chapters.

// ==========================================================================
// 11. Scroll timeline and chapter navigation
// ==========================================================================

function showChapter(index) {
    index = clamp(index, 0, 2);
    if (index === activeChapter)
        return;
    activeChapter = index;
    const data = chapters[index];
    $('#filmWord').textContent = data.word;
    $('#filmLabel').textContent = data.label;
    $('#filmTitle').innerHTML = data.title;
    $('#filmText').textContent = data.text;
    $('#filmCounter').textContent = `0${index + 1} / 03`;
    $$('[data-chapter]').forEach((b, i) => i === index ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    if (motionOn)
        $('#filmCopy').animate([
            {
                opacity: .2, transform: 'translateY(10px)'
            }, {
                opacity: 1, transform: 'none'
            }
        ], {
            duration: 420, easing: 'ease-out'
        });
}
let scrollFrame = 0;

function updateScroll() {
    scrollFrame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#progress').style.transform = `scaleX(${clamp(max > 0 ? scrollY / max : 0)})`;
    if (motionOn) {
        const section = $('#film'), r = section.getBoundingClientRect(), stage = $('#filmStage'), top = $('.header').offsetHeight;
        filmProgress = clamp((top - r.top) / Math.max(1, section.offsetHeight - stage.offsetHeight));
        showChapter(filmProgress < .34 ? 0 : filmProgress < .68 ? 1 : 2);
    }
    $('#filmMeter').style.transform = `scaleX(${filmProgress})`;
}

function requestScroll() {
    if (!scrollFrame)
        scrollFrame = requestAnimationFrame(updateScroll);
}
window.addEventListener('scroll', requestScroll, {
    passive: true
});
window.addEventListener('resize', requestScroll);
$$('[data-chapter]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.dataset.chapter), p = [.10, .48, .92][i];
    if (motionOn) {
        const section = $('#film');
        const top = section.getBoundingClientRect().top + scrollY - $('.header').offsetHeight;
        window.scrollTo({
            top: top + p * (section.offsetHeight - $('#filmStage').offsetHeight), behavior: 'smooth'
        });
    } else {
        filmProgress = p;
        showChapter(i);
        $('#filmMeter').style.transform = `scaleX(${p})`;
        drawFilm();
    }
}));
// Reveal only if motion is enabled; content remains usable when paused.

// ==========================================================================
// 12. Section reveal animations
// ==========================================================================
const revealObserver = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) {
        e.target.classList.remove('pending');
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
    }
}), {
    threshold: .08
});

function reveal(root = document) {
    root.querySelectorAll('.reveal:not(.visible):not(.pending)').forEach(el => {
        el.classList.add('pending');
        revealObserver.observe(el);
    });
}
// Navigation.

// ==========================================================================
// 13. Mobile navigation
// ==========================================================================
const nav = $('#nav'), navToggle = $('#navToggle');

function closeNav() {
    nav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
}
navToggle.addEventListener('click', () => {
    navToggle.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
});
$$('#nav a').forEach(a => a.addEventListener('click', closeNav));
document.addEventListener('keydown', e => {
    if (e.key === 'Escape')
        closeNav();
});
// Menu and interactive tilt; fixed product data is the source of truth.

// ==========================================================================
// 14. Dynamic menu and card tilt
// ==========================================================================

function renderMenu(filter = 'all') {
    const list = products.filter(p => filter === 'all' || p.type === filter);
    $('#productCount').textContent = `${String(list.length).padStart(2, '0')} DRINKS`;
    $('#menuGrid').innerHTML = list.map(p => `
            <article class="product">
                <div class="product-image">
                    <img src="${p.image}"
                         srcset="${productPhotoSrcset(p.image)}"
                         sizes="(max-width: 360px) 92vw, (max-width: 950px) 46vw, 23vw"
                         alt="${p.name}" loading="lazy" decoding="async">
                    <span>${p.tag}</span>
                </div>
                <div class="product-body">
                    <div class="product-top">
                        <h3>${p.name}</h3>
                        <b>${formatPrice(p.price)}</b>
                    </div>
                    <p>${p.desc}</p>
                    <button data-add="${p.id}" aria-label="Add ${p.name} to bag">
                        Add to bag <span>+</span>
                    </button>
                </div>
            </article>
        `).join('');
    if (matchMedia('(hover:hover) and (pointer:fine)').matches)
        $$('.product').forEach(card => {
            card.addEventListener('pointermove', e => {
                if (!motionOn)
                    return;
                const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
                card.style.transform = `perspective(900px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg) translateY(-3px)`;
            });
            card.addEventListener('pointerleave', () => card.style.transform = '');
        });
}
$$('[data-filter]').forEach(b => b.addEventListener('click', () => {
    $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderMenu(b.dataset.filter);
}));
// Coffee lab: prices are integer cents to avoid floating-point rounding issues.

// ==========================================================================
// 15. Coffee customization and price calculation
// ==========================================================================

function getCoffeeConfiguration() {
    const product = products.find(item => item.id === $('#coffeeType').value) || products[0];
    const size = $('#builder input[name=size]:checked').value;
    const extras = $$('#builder input[type=checkbox]:checked').map(input => input.value);
    return {
        id: product.id,
        size,
        extras
    };
}

function getItemDetails(item) {
    const p = products.find(x => x.id === item.id), size = sizes[item.size], extras = item.extras;
    return {
        p,
        size,
        price: p.price + size.price + extras.reduce((sum, x) => sum + extraPrices[x], 0),
        text: `${size.name} · ${extras.length ? extras.join(' + ') : 'Original'}`
    };
}

function updateLab() {
    const item = getCoffeeConfiguration(), d = getItemDetails(item);
    labState = {
        color: d.p.color,
        liquid: d.p.liquid,
        scale: d.size.scale,
        cold: d.p.type === 'cold'
    };
    $('#labName').textContent = d.p.name;
    $('#labDetails').textContent = d.text;
    $('#labPrice').textContent = formatPrice(d.price);
    if (!motionOn) {
        labScale = labState.scale;
        drawLab();
    }
}
$('#builder').addEventListener('change', updateLab);
$('#builder').addEventListener('submit', e => {
    e.preventDefault();
    addToCart(getCoffeeConfiguration());
});
// Cart: store only validated product IDs, sizes, extras and quantities.

// ==========================================================================
// 16. Shopping bag storage and item management
// ==========================================================================
const storageKey = 'nova-v4-bag';
let cart = [];
try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(stored)) {
        cart = stored.filter(item =>
            item &&
            products.some(product => product.id === item.id) &&
            Object.hasOwn(sizes, item.size) &&
            Array.isArray(item.extras) &&
            item.extras.every(extra => Object.hasOwn(extraPrices, extra)) &&
            new Set(item.extras).size === item.extras.length &&
            Number.isInteger(item.qty) &&
            item.qty > 0 && item.qty <= 99
        );
    }
} catch {
    // Keep an empty, usable bag if browser storage is unavailable.
}

function itemKey(x) {
    return [x.id, x.size, ...[...x.extras].sort()].join('|');
}

function saveCart() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
        // The bag still works for the current session.
    }
    renderBag();
}

function addToCart(item) {
    const existing = cart.find(x => itemKey(x) === itemKey(item));
    if (existing) {
        if (existing.qty >= 99) {
            showNotification('Maximum quantity reached.');
            return;
        }
        existing.qty++;
    }
    else
        cart.push({
            ...item, qty: 1
        });
    saveCart();
    showNotification(`${getItemDetails(item).p.name} added to your bag.`);
}
$('#menuGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (b)
        addToCart({
            id: b.dataset.add,
            size: 'regular',
            extras: []
        });
});

// ==========================================================================
// 17. Bag rendering and quantity controls
// ==========================================================================

function renderBag() {
    const count = cart.reduce((s, x) => s + x.qty, 0), total = cart.reduce((s, x) => s + getItemDetails(x).price * x.qty, 0);
    $('#bagCount').textContent = count;
    $('#bagTotal').textContent = formatPrice(total);
    $('#checkout').disabled = !count;
    $('#bagItems').innerHTML = cart.length ? cart.map((x, i) => {
        const d = getItemDetails(x);
        return `
                <article class="bag-item">
                    <img src="${photoAtWidth(d.p.image, 240)}" alt="${d.p.name}" loading="lazy" decoding="async">
                    <div>
                        <h3>${d.p.name}</h3>
                        <p>${d.text}</p>
                        <strong>${formatPrice(d.price * x.qty)}</strong>
                        <div class="quantity">
                            <button data-index="${i}" data-change="-1" aria-label="Decrease ${d.p.name} quantity">−</button>
                            <span>${x.qty}</span>
                            <button data-index="${i}" data-change="1" aria-label="Increase ${d.p.name} quantity">+</button>
                            <button class="remove" data-index="${i}" data-change="remove">Remove</button>
                        </div>
                    </div>
                </article>
            `;
    }).join('') : '<p>Your bag is empty. Find your new favorite in the menu.</p>';
}
$('#bagItems').addEventListener('click', e => {
    const b = e.target.closest('[data-change]');
    if (!b)
        return;
    let i = Number(b.dataset.index);
    if (!cart[i])
        return;
    if (b.dataset.change === 'remove')
        cart.splice(i, 1); else {
        cart[i].qty = Math.min(99, cart[i].qty + Number(b.dataset.change));
        if (cart[i].qty <= 0)
            cart.splice(i, 1);
    }
    saveCart();
    const next = $(`#bagItems [data-index="${i}"][data-change="${b.dataset.change}"]`);
    (next || $('#bagClose')).focus();
});

// ==========================================================================
// 18. Shopping bag dialog and checkout preview
// ==========================================================================
const bag = $('#bag');
$('#bagOpen').addEventListener('click', () => {
    closeNav();
    if (!bag.open)
        bag.showModal();
});
$('#bagClose').addEventListener('click', () => bag.close());
bag.addEventListener('click', e => {
    const r = bag.getBoundingClientRect();
    if (e.target === bag && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom))
        bag.close();
});
$('#checkout').addEventListener('click', () => {
    const total = $('#bagTotal').textContent;
    bag.close();
    showNotification(`Demo order: ${total}. No purchase was made.`);
});

// ==========================================================================
// 19. Toast notifications
// ==========================================================================
let toastTimer;

function showNotification(text) {
    $('#toast').textContent = text;
    $('#toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3500);
}

// ==========================================================================
// 20. Contact form (demo)
// ==========================================================================
$('#contactForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#name').value.trim(), message = $('#message').value.trim();
    if (!name || !message) {
        $('#formStatus').textContent = 'Please complete all fields.';
        return;
    }
    $('#formStatus').textContent = `Thanks, ${name}. This is a concept demo; no message was sent.`;
    e.target.reset();
});

// ==========================================================================
// 21. External photo fallback
// ==========================================================================

const photoFallback = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 240">
        <rect width="300" height="240" fill="#352115"/>
        <circle cx="150" cy="112" r="80" fill="#4e3020"/>
        <g fill="none" stroke="#dfad74" stroke-width="4" stroke-linecap="round">
            <path d="M93 91h100v35a50 50 0 0 1-100 0z"/>
            <path d="M194 102h12a18 18 0 0 1 0 36h-16M85 183h120"/>
            <path d="M128 76q-12-13 0-26M151 76q-12-13 0-26M174 76q-12-13 0-26"/>
        </g>
    </svg>
`);

function usePhotoFallback(image) {
    if (image.dataset.fallback === 'true') return;
    image.dataset.fallback = 'true';
    // Clear responsive sources so the browser cannot retry a failed candidate.
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
    image.src = photoFallback;
    if (image.alt) image.alt = 'Coffee illustration — photo unavailable';
}

function initializePhotoFallbacks() {
    // Capture error events for both existing and dynamically inserted photos.
    document.addEventListener('error', event => {
        if (event.target instanceof HTMLImageElement) {
            usePhotoFallback(event.target);
        }
    }, true);

    $$('img').forEach(image => {
        if (image.complete && image.naturalWidth === 0) {
            usePhotoFallback(image);
        }
    });
}

// ==========================================================================
// 22. Custom cursor halo and pointer interaction
// ==========================================================================

function initializeCustomCursor() {
    const halo = $('#cursorHalo');
    const desktopPointer = matchMedia('(hover: hover) and (pointer: fine)');
    const interactiveSelector = 'a[href], button:not(:disabled), select:not(:disabled), label:has(input:not(:disabled))';
    const textSelector = 'input:not([type="radio"]):not([type="checkbox"]), textarea, [contenteditable="true"], :disabled';

    let position = { x: 0, y: 0 };
    let target = { x: 0, y: 0 };
    let cursorFrame = 0;
    let visible = false;

    function canAnimate() {
        return desktopPointer.matches && motionOn &&
            !motionPreference.matches && !document.hidden && !bag.open;
    }

    function hideCursor() {
        visible = false;
        halo.classList.remove('is-visible', 'is-interactive');
        cancelAnimationFrame(cursorFrame);
        cursorFrame = 0;
    }

    function drawCursor() {
        cursorFrame = 0;

        if (!visible || !canAnimate()) {
            hideCursor();
            return;
        }

        // Interpolate toward the mouse for a soft trailing motion.
        position.x = interpolate(position.x, target.x, .24);
        position.y = interpolate(position.y, target.y, .24);
        halo.style.transform = `translate3d(${position.x}px, ${position.y}px, 0) translate(-50%, -50%)`;

        const distance = Math.hypot(target.x - position.x, target.y - position.y);
        if (distance > .15) {
            cursorFrame = requestAnimationFrame(drawCursor);
        }
    }

    document.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse' || !canAnimate() ||
            !(event.target instanceof Element) || event.target.closest(textSelector)) {
            hideCursor();
            return;
        }

        target = { x: event.clientX, y: event.clientY };

        if (!visible) {
            // Start at the current mouse location instead of flying in from a corner.
            position = { ...target };
            visible = true;
            halo.classList.add('is-visible');
        }

        halo.classList.toggle('is-interactive', Boolean(event.target.closest(interactiveSelector)));

        if (!cursorFrame) {
            cursorFrame = requestAnimationFrame(drawCursor);
        }
    }, { passive: true });

    document.addEventListener('pointerout', event => {
        if (!event.relatedTarget) hideCursor();
    });
    document.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'mouse') hideCursor();
    });
    window.addEventListener('blur', hideCursor);
    document.addEventListener('visibilitychange', hideCursor);
    desktopPointer.addEventListener('change', hideCursor);
    motionPreference.addEventListener('change', hideCursor);
    $('#motion').addEventListener('click', hideCursor);
    $('#bagOpen').addEventListener('click', hideCursor);
}

// ==========================================================================
// 23. Application initialization
// ==========================================================================

function initializeWebsite() {
    $('#year').textContent = new Date().getFullYear();
    initializePhotoFallbacks();
    initializeCustomCursor();
    renderMenu();
    renderBag();
    updateLab();
    reveal();
    setMotion(motionOn);
    surfaces.forEach(s => s.resize());
    updateScroll();
    startAnimation();
}
initializeWebsite();
