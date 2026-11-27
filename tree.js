const canvas = document.querySelector('#tree');
const context = canvas.getContext('2d');

if (context) mountScene();

function mountScene() {
  const tau = Math.PI * 2;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = { spin: !motion.matches, lights: true, snow: !motion.matches };
  const backdrop = document.createElement('canvas');
  const background = backdrop.getContext('2d');
  const layers = Array.from({ length: 72 }, () => []);
  const branches = [];
  const foliage = [];
  const decorations = [];
  let seed = 8449;
  let width, height, scale, ratio, center, ground;
  let angle = .38;
  let time = 0;
  let snowTime = 0;
  let frame = 0;
  let lastFrame;

  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const greens = ['#193328', '#234635', '#2c5541', '#3c664b', '#52785a', '#73906a', '#a1a685'];
  const bulbs = [
    ['#ffe7a7', '255,169,56'], ['#fff4d0', '255,207,109'], ['#ffc778', '249,125,37'],
  ];
  const glass = [
    ['#fff2d0', '#c28d36', '#4b2910'], ['#ffd4a8', '#a74342', '#39121e'],
    ['#fff9e9', '#b8aa84', '#4d4839'],
  ];

  const point = (azimuth, radius, y) => ({ x: Math.cos(azimuth) * radius, y, z: Math.sin(azimuth) * radius });
  const freeSnow = Array.from({ length: 105 }, () => ({
    x: random(), y: random(), radius: .35 + random() ** 2 * 2, speed: .015 + random() * .048,
    opacity: .15 + random() * .5, phase: random() * tau,
  }));
  const stars = Array.from({ length: 83 }, () => [random(), random() * .77, random()]);

  for (let tier = 0; tier < 10; tier++) {
    const level = tier / 9;
    const y = .48 + level * 3.89;
    const radius = 1.68 * (1 - level) ** .86 + .10;
    const count = Math.round(13 - level * 7);

    for (let branch = 0; branch < count; branch++) {
      const azimuth = (branch / count + tier * .071) * tau + (random() - .5) * .28;
      const reach = radius * (.86 + random() * .2);
      const droop = .13 + (1 - level) * .31;
      const tip = point(azimuth, reach, y - droop);
      branches.push({ ...tip, start: { x: 0, y: y + .39, z: 0 }, type: 'branch' });

      for (let needle = 0; needle < 59; needle++) {
        const fraction = .12 + random() * .91;
        const spread = (1 - fraction * .76) * (.52 - .16 * level);
        const a = azimuth + (random() - .5) * 2 * spread;
        const r = reach * fraction;
        const rise = y + (1 - fraction) * (.45 + random() * .28) - droop * fraction;
        const position = point(a, r, rise + (random() - .45) * .29);
        const end = point(a + (random() - .5) * .19, r + .035 + random() * .155, position.y - .015 + random() * .075);
        foliage.push({ ...position, end, shade: random(), type: 'needle' });
      }

      if (tier < 8 && random() < .67) {
        const ornament = point(azimuth, reach * (.77 + random() * .19), y - droop - .04);
        decorations.push({ ...ornament, type: 'glass', size: .041 + random() * .036, color: Math.floor(random() * glass.length) });
      }
    }
  }

  for (let i = 0; i < 188; i++) {
    const level = i / 187;
    const azimuth = level * tau * 6.25 + .75;
    const radius = 1.68 * (1 - level) ** .85 + .16;
    const position = point(azimuth, radius, .36 + level * 4.01 + .035 * Math.sin(azimuth * 2));
    decorations.push({ ...position, type: 'light', size: .013 + random() * .014, color: Math.floor(random() * bulbs.length), phase: random() * tau });
  }

  for (let i = 0; i < 50; i++) {
    const level = random() * .91;
    const position = point(random() * tau, (1.72 * (1 - level) ** .85 + .10) * (.67 + random() * .34), .51 + level * 4.02);
    decorations.push({ ...position, type: 'light', size: .017 + random() * .015, color: 1, phase: random() * tau });
  }

  const models = [...branches, ...foliage, ...decorations];

  function halo(ctx, x, y, radius, color, opacity) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(${color},${opacity})`);
    gradient.addColorStop(.28, `rgba(${color},${opacity * .46})`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function disk(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
  }

  function stroke(ctx, x, y, toX, toY, color, size) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(toX, toY);
    ctx.stroke();
  }

  function renderBackdrop() {
    background.setTransform(ratio, 0, 0, ratio, 0, 0);
    background.clearRect(0, 0, width, height);
    for (const [x, y, brightness] of stars) {
      disk(background, x * width, y * height, .35 + brightness * .63, `rgba(240,229,196,${.14 + brightness * .38})`);
    }

    for (const [x, y, size] of [[.18, .27, 5], [.78, .24, 6], [.86, .49, 4], [.22, .58, 4], [.64, .13, 3]]) {
      halo(background, x * width, y * height, size * 2.7, '239,208,130', .19);
      stroke(background, x * width - size, y * height, x * width + size, y * height, '#e6cea479', .8);
      stroke(background, x * width, y * height - size, x * width, y * height + size, '#e6cea479', .8);
    }

    background.save();
    background.translate(center, ground + scale * .02);
    background.scale(1, .17);
    halo(background, 0, 0, scale * 2.7, '145,176,151', .43);
    halo(background, 0, 0, scale * 1.15, '5,13,9', .93);
    background.restore();

    const trunk = background.createLinearGradient(center - scale * .13, 0, center + scale * .13, 0);
    trunk.addColorStop(0, '#201b13');
    trunk.addColorStop(.35, '#6d5334');
    trunk.addColorStop(1, '#211c12');
    background.fillStyle = trunk;
    background.beginPath();
    background.moveTo(center - scale * .125, ground);
    background.lineTo(center - scale * .075, ground - scale * .7);
    background.lineTo(center + scale * .058, ground - scale * .7);
    background.lineTo(center + scale * .13, ground);
    background.closePath();
    background.fill();
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    ratio = Math.min(2, window.devicePixelRatio || 1);
    scale = Math.min(width / 4.55, height / 6.05);
    center = width / 2;
    ground = height / 2 + scale * 2.37;
    canvas.width = backdrop.width = Math.round(width * ratio);
    canvas.height = backdrop.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    renderBackdrop();
    schedule();
  }

  function drawTree() {
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    function project(item) {
      const x = item.x * cosine - item.z * sine;
      const z = item.x * sine + item.z * cosine;
      const perspective = 10.5 / (10.5 - z);
      return { x: center + x * scale * perspective, y: ground - ((item.y - 2.25) * perspective + 2.25 - z * .115) * scale, z, size: scale * perspective };
    }

    for (const layer of layers) layer.length = 0;
    for (const model of models) {
      const projected = project(model);
      const layer = Math.max(0, Math.min(layers.length - 1, Math.floor((projected.z + 2) * 18)));
      layers[layer].push({ model, projected });
    }

    context.lineCap = 'round';
    for (const layer of layers) {
      for (const { model, projected: at } of layer) {
        if (model.type === 'needle') {
          const end = project(model.end);
          const light = (center - at.x) / (scale * 8) + at.z * .078;
          const shade = Math.max(0, Math.min(greens.length - 1, Math.floor((model.shade * .77 + light) * greens.length)));
          stroke(context, at.x, at.y, end.x, end.y, greens[shade], at.size * (.008 + model.shade * .011));
        } else if (model.type === 'branch') {
          const start = project(model.start);
          stroke(context, start.x, start.y, at.x, at.y, '#25392a', at.size * .023);
        } else if (model.type === 'glass') {
          const radius = at.size * model.size;
          const [highlight, color, shadow] = glass[model.color];
          const gradient = context.createRadialGradient(at.x - radius * .32, at.y - radius * .38, radius * .06, at.x, at.y, radius);
          gradient.addColorStop(0, highlight);
          gradient.addColorStop(.34, color);
          gradient.addColorStop(1, shadow);
          stroke(context, at.x, at.y - radius * 1.35, at.x, at.y - radius * .8, '#b6a077', 1);
          disk(context, at.x, at.y, radius, gradient);
        } else if (state.lights) {
          const radius = at.size * model.size;
          const [color, glow] = bulbs[model.color];
          const pulse = .65 + .35 * Math.sin(time * 1.7 + model.phase);
          halo(context, at.x, at.y, radius * 6.5, glow, (.2 + pulse * .31) * (at.z < 0 ? .65 : 1));
          disk(context, at.x, at.y, radius * (.68 + pulse * .28), color);
        }
      }
    }

    const star = project({ x: 0, y: 4.77, z: 0 });
    drawStar(star.x, star.y, scale * .29);
  }

  function drawStar(x, y, radius) {
    if (state.lights) {
      halo(context, x, y, radius * 4.7, '244,172,70', .34);
      halo(context, x, y, radius * 2.1, '255,218,134', .53);
      stroke(context, x - radius * 1.9, y, x + radius * 1.9, y, '#ffdc8d64', .65);
      stroke(context, x, y - radius * 1.8, x, y + radius * 1.8, '#ffdc8d64', .65);
    }

    const corners = Array.from({ length: 10 }, (_, index) => {
      const a = index * tau / 10 - Math.PI / 2;
      const r = index % 2 ? radius * .42 : radius;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    });

    const facets = ['#fae2a0', '#ad743a', '#e9b86e', '#b38242', '#ffe9ac'];
    corners.forEach(([px, py], index) => {
      const next = corners[(index + 1) % corners.length];
      context.fillStyle = facets[index % facets.length];
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(px, py);
      context.lineTo(...next);
      context.closePath();
      context.fill();
    });
  }

  function draw(now) {
    frame = 0;
    const elapsed = lastFrame === undefined ? 0 : Math.min(.06, (now - lastFrame) / 1000);
    lastFrame = now;
    if (state.spin) angle = (angle + elapsed * .205) % tau;
    if (!motion.matches) time += elapsed;
    if (state.snow) snowTime += elapsed;

    if (width && height) {
      context.clearRect(0, 0, width, height);
      context.drawImage(backdrop, 0, 0, width, height);
      drawTree();
      if (state.snow) {
        for (const flake of freeSnow) {
          const y = ((flake.y + snowTime * flake.speed) % 1) * height;
          const x = flake.x * width + Math.sin(flake.phase + snowTime * .45) * 14;
          disk(context, x, y, flake.radius, `rgba(242,244,226,${flake.opacity})`);
        }
      }
    }

    if ((state.spin || state.snow || (state.lights && !motion.matches)) && !document.hidden) schedule();
    else lastFrame = undefined;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  for (const key of Object.keys(state)) {
    const button = document.getElementById(key);
    button.disabled = false;
    button.setAttribute('aria-pressed', state[key]);
    button.addEventListener('click', () => {
      state[key] = !state[key];
      button.setAttribute('aria-pressed', state[key]);
      schedule();
    });
  }

  motion.addEventListener('change', ({ matches }) => {
    for (const key of ['spin', 'snow']) {
      state[key] = !matches;
      document.getElementById(key).setAttribute('aria-pressed', state[key]);
    }
    schedule();
  });
  document.addEventListener('visibilitychange', () => {
    lastFrame = undefined;
    if (!document.hidden) schedule();
  });
  new ResizeObserver(resize).observe(canvas);
  resize();
}
