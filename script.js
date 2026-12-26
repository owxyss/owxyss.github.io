page: {
  const root = document.documentElement;
  const $ = id => document.getElementById(id);

  // Theme: follow the system until the visitor picks one.
  const system = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme || (system.matches ? 'dark' : 'light')) === 'dark';
  const syncTheme = () => {
    const dark = isDark();
    root.dataset.mode = dark ? 'dark' : 'light';
    $('theme').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    document.querySelector('meta[name=theme-color]').content = dark ? '#071a1e' : '#fbfcfc';
  };
  $('theme').onclick = () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    syncTheme();
  };
  system.addEventListener('change', syncTheme);
  syncTheme();
  if (!$('wave')) break page; // Case study pages only need the theme switch.

  // Serial signal: each character is a UART 8N1 frame:
  // start bit (0), eight data bits with the lowest first, stop bit (1).
  const wave = $('wave'), msg = $('msg'), read = $('read');
  const esc = c => c.replace(/[&<>"]/g, m => `&#${m.charCodeAt(0)};`);
  const frames = () => [...new TextEncoder().encode(msg.value || ' ')].map(byte => ({
    byte,
    label: byte === 32 ? 'space' : byte > 32 && byte < 127 ? String.fromCharCode(byte) : '·',
    bits: [0, ...Array.from({ length: 8 }, (_, i) => byte >> i & 1), 1],
  }));
  const describe = f => {
    read.textContent = f
      ? `“${f.label}” is byte 0x${f.byte.toString(16).toUpperCase().padStart(2, '0')}. On the wire: start 0, data ${f.bits.slice(1, 9).join('')} (lowest bit first), stop 1.`
      : 'Every letter is ten bits on one wire. The yellow edges mark where each one starts and stops. Point at a letter to read it.';
  };
  const draw = () => {
    const list = frames(), W = wave.clientWidth, H = wave.clientHeight;
    const cell = W / (list.length * 10), hi = 34, lo = H - 74;
    const y = b => b ? hi : lo;
    let sig = `M0 ${hi}`, frm = '', groups = '';
    list.forEach((f, n) => {
      const x0 = n * 10 * cell;
      f.bits.forEach((b, i) => { sig += `V${y(b)}H${x0 + (i + 1) * cell}`; });
      frm += `M${x0} ${hi}V${lo}H${x0 + cell}M${x0 + 9 * cell} ${hi}H${x0 + 10 * cell}`;
      const bits = cell < 15 ? '' : f.bits.map((b, i) =>
        `<text x="${x0 + (i + .5) * cell}" y="${lo + 25}" font-size="${Math.min(13, cell * .6)}">${b}</text>`).join('');
      groups += `<g data-n="${n}"><rect class="hit" x="${x0}" y="0" width="${10 * cell}" height="${H}"/>${bits}
        ${n ? `<path class="sep" d="M${x0} 8V${H}"/>` : ''}
        <text class="ch" x="${x0 + 5 * cell}" y="${H - 14}" font-size="${f.label.length > 1 ? 13 : 20}">${esc(f.label)}</text></g>`;
    });
    wave.setAttribute('viewBox', `0 0 ${W} ${H}`);
    wave.innerHTML = `${groups}<g pointer-events="none"><path class="sig" pathLength="1" d="${sig}"/><path class="frm" d="${frm}"/></g>`;
    wave.setAttribute('aria-label', `Serial waveform of “${msg.value}”`);
  };
  const point = e => {
    const g = e.target.closest('g[data-n]');
    wave.querySelectorAll('.on').forEach(el => el.classList.remove('on'));
    g?.classList.add('on');
    describe(g && frames()[g.dataset.n]);
  };
  wave.addEventListener('pointermove', point);
  wave.addEventListener('pointerdown', point);
  wave.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') point({ target: wave }); });
  msg.addEventListener('input', () => { draw(); describe(); });
  let lastW = wave.clientWidth;
  draw();
  new ResizeObserver(() => { if (wave.clientWidth !== lastW) { lastW = wave.clientWidth; draw(); } }).observe(wave);
  describe();

  // Backtester: average points per traded day, from the December 2026 audit.
  const days = [['2023', 16], ['2024', 20.1], ['2025', 29.3], ['Early 2026', 43.3], ['Fall 2026', -15.7], ['Dec 2026', -11.1]];
  $('chart').innerHTML = days.map(([name, v]) => {
    const bar = `<i style="height:${Math.abs(v) * 2.6}px"></i>`;
    return `<div class="col"><div>${v > 0 ? `+${v.toFixed(1)}${bar}` : ''}</div><div>${v < 0 ? `${bar}−${Math.abs(v).toFixed(1)}` : ''}</div><span>${name}</span></div>`;
  }).join('');
}
