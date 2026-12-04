// Hand drawn SVG illustrations for the website, README banners and social
// card. Every function takes an id prefix so gradients never collide when
// several drawings share a page. Theme dependent tones use CSS variables
// (with fallbacks) so the same markup works in light and dark mode.

/** The perched hawk on a glowing block cursor. viewBox 0 0 320 320. */
export function hawkScene(p = 'h', { glow = true } = {}) {
  return `<defs>
<linearGradient id="${p}body" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#ffc54d"/><stop offset=".55" stop-color="#f08a24"/><stop offset="1" stop-color="#c4501b"/></linearGradient>
<linearGradient id="${p}head" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#f29a2a"/></linearGradient>
<linearGradient id="${p}wing" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#d9662a"/><stop offset=".6" stop-color="#a8401a"/><stop offset="1" stop-color="#6e2610"/></linearGradient>
<linearGradient id="${p}cov" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3a04a"/><stop offset="1" stop-color="#c95f22"/></linearGradient>
<linearGradient id="${p}breast" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4dc"/><stop offset="1" stop-color="#ffd59a"/></linearGradient>
<linearGradient id="${p}beak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a5368"/><stop offset="1" stop-color="#151b2a"/></linearGradient>
<linearGradient id="${p}cur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cf5c8"/><stop offset="1" stop-color="#1fbf86"/></linearGradient>
<radialGradient id="${p}iris" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffd66b"/><stop offset="1" stop-color="#c97a12"/></radialGradient>
<filter id="${p}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="${p}soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<ellipse cx="160" cy="300" rx="104" ry="10" fill="var(--il-shadow, rgba(0,0,0,.35))" filter="url(#${p}soft)"/>
${glow ? `<rect x="66" y="236" width="188" height="42" rx="12" fill="#34e3a4" opacity=".55" filter="url(#${p}blur)"/>` : ''}
<g class="hawk-tail">
<path d="M126 196 Q98 250 74 300 Q86 306 98 302 Q120 256 146 210 Z" fill="#7a2a10"/>
<path d="M138 204 Q114 258 100 310 Q114 314 126 308 Q140 262 158 214 Z" fill="#a8401a"/>
<path d="M150 210 Q134 262 128 312 Q142 314 152 306 Q160 262 170 218 Z" fill="#c4501b"/>
<path d="M88 286 l10 4 M108 292 l10 4 M128 296 l10 3" stroke="#ffd59a" stroke-width="3" stroke-linecap="round" opacity=".55"/>
</g>
<g class="th-cursor">
<rect x="64" y="236" width="192" height="40" rx="11" fill="url(#${p}cur)"/>
<rect x="72" y="241" width="176" height="7" rx="3.5" fill="#fff" opacity=".45"/>
</g>
<path d="M150 92 C200 80 238 118 234 168 C230 214 198 244 160 244 C126 244 110 214 114 180 C118 140 122 100 150 92 Z" fill="url(#${p}body)"/>
<path d="M198 118 C224 132 228 178 214 210 C202 234 178 242 164 238 C188 212 198 170 198 118 Z" fill="url(#${p}breast)"/>
<g stroke="#d2701f" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".55">
<path d="M196 150 l5 5 l5 -5"/><path d="M206 168 l5 5 l5 -5"/><path d="M193 176 l5 5 l5 -5"/><path d="M203 194 l5 5 l5 -5"/><path d="M188 204 l5 5 l5 -5"/><path d="M211 142 l4 4 l4 -4"/>
</g>
<path d="M146 110 C116 128 100 178 110 224 C114 248 128 266 142 274 C152 244 170 208 178 170 C184 140 172 114 146 110 Z" fill="url(#${p}wing)"/>
<path d="M148 112 C130 120 120 140 122 160 C140 156 160 150 176 152 C178 132 168 114 148 112 Z" fill="url(#${p}cov)"/>
<g fill="none" stroke="#ffd59a" stroke-width="2.4" stroke-linecap="round" opacity=".4">
<path d="M124 168 C134 164 150 162 172 164"/><path d="M120 190 C134 186 150 186 166 190"/><path d="M120 214 C132 212 146 214 158 220"/>
</g>
<path d="M116 226 Q124 252 140 272 M126 222 Q136 248 148 262" stroke="#5a1d0b" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".5"/>
<ellipse cx="170" cy="112" rx="26" ry="10" fill="#fff" opacity=".18" transform="rotate(-18 170 112)"/>
<g class="hawk-head">
<path d="M164 60 L146 50 L156 70 Z M172 56 L158 40 L170 64 Z" fill="#e0861f"/>
<path d="M168 60 C196 46 232 56 240 84 C246 108 232 128 206 130 C180 132 158 118 156 96 C154 80 158 66 168 60 Z" fill="url(#${p}head)"/>
<path d="M200 106 C214 114 230 112 240 104 C234 122 214 128 200 120 Z" fill="#fff1d6"/>
<path d="M182 82 C198 70 224 70 240 82 C228 84 216 88 207 96 C198 88 190 85 182 82 Z" fill="#1b2232"/>
<circle cx="214" cy="96" r="9" fill="#fff6e3"/>
<circle cx="215" cy="96.5" r="6.6" fill="url(#${p}iris)"/>
<circle class="hawk-pupil" cx="216" cy="97" r="3.6" fill="#0d1424"/>
<circle cx="218.2" cy="94" r="1.9" fill="#fff"/>
<path d="M235 84 C244 81 251 85 253 92 L241 99 Z" fill="#ffd23f"/>
<path d="M240 86 C260 83 272 97 268 114 C266 121 258 121 256 114 C254 106 248 101 238 101 Z" fill="url(#${p}beak)"/>
<path d="M244 90 C252 89 259 93 262 100" stroke="#fff" stroke-width="1.6" fill="none" opacity=".35" stroke-linecap="round"/>
<ellipse cx="196" cy="68" rx="18" ry="6" fill="#fff" opacity=".28" transform="rotate(-14 196 68)"/>
</g>
<g fill="#ffc93c"><rect x="163" y="226" width="9" height="14" rx="3"/><rect x="187" y="224" width="9" height="16" rx="3"/></g>
<g fill="none" stroke="#1b2232" stroke-width="3.4" stroke-linecap="round"><path d="M161 239 q-5 0 -6 6 M167.5 239 v6 M174 239 q5 0 6 6"/><path d="M185 239 q-5 0 -6 6 M191.5 239 v6 M198 239 q5 0 6 6"/></g>`;
}

/** The hawk in flight, wings spread. viewBox 0 0 320 200. */
export function hawkFlying(p = 'f') {
  return `<defs>
<linearGradient id="${p}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3a04a"/><stop offset="1" stop-color="#8f3510"/></linearGradient>
<linearGradient id="${p}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc54d"/><stop offset="1" stop-color="#c4501b"/></linearGradient>
</defs>
<path d="M150 96 C110 60 60 50 8 62 C40 74 62 86 76 100 C56 102 40 112 30 124 C70 116 110 116 146 112 Z" fill="url(#${p}w)"/>
<path d="M170 96 C210 60 260 50 312 62 C280 74 258 86 244 100 C264 102 280 112 290 124 C250 116 210 116 174 112 Z" fill="url(#${p}w)"/>
<g stroke="#ffd59a" stroke-width="2" opacity=".45" fill="none" stroke-linecap="round"><path d="M40 70 C70 76 100 88 132 100"/><path d="M280 70 C250 76 220 88 188 100"/></g>
<path d="M148 120 L160 176 L172 120 Z" fill="#a8401a"/>
<ellipse cx="160" cy="108" rx="22" ry="34" fill="url(#${p}b)"/>
<ellipse cx="160" cy="116" rx="12" ry="22" fill="#fff1d6" opacity=".9"/>
<circle cx="160" cy="74" r="16" fill="#ffc54d"/>
<ellipse cx="160" cy="66" rx="9" ry="4" fill="#fff" opacity=".35"/>
<circle cx="153.5" cy="74" r="3" fill="#fff6e3"/><circle cx="166.5" cy="74" r="3" fill="#fff6e3"/>
<circle cx="154" cy="74.5" r="1.8" fill="#0d1424"/><circle cx="166" cy="74.5" r="1.8" fill="#0d1424"/>
<path d="M157 80 Q160 78 163 80 L160 89 Z" fill="#2a3244"/>`;
}

/** Spot illustrations, viewBox 0 0 200 120, toned by --il-* variables. */
export const spots = {
  color: (p = 'sc') => `<defs><linearGradient id="${p}g" x1="0" x2="1"><stop offset="0" stop-color="#f6a823"/><stop offset=".5" stop-color="#e2489b"/><stop offset="1" stop-color="#34e3a4"/></linearGradient></defs>
<rect x="20" y="14" width="160" height="16" rx="8" fill="var(--il-muted, #8b93a5)" opacity=".35"/>
${Array.from({ length: 16 }, (_, i) => `<rect x="${20 + i * 10}" y="40" width="9" height="16" rx="2" fill="${['#000000', '#cd3131', '#0dbc79', '#e5e510', '#2472c8', '#bc3fbc', '#11a8cd', '#e5e5e5', '#666666', '#f14c4c', '#23d18b', '#f5f543', '#3b8eea', '#d670d6', '#29b8db', '#ffffff'][i]}" stroke="var(--il-line, rgba(0,0,0,.15))"/>`).join('')}
${Array.from({ length: 8 }, (_, i) => `<rect x="${20 + i * 20}" y="66" width="20" height="16" fill="${['#ffaf00', '#ff8700', '#ff5f5f', '#d75f87', '#af5faf', '#8787d7', '#5fafd7', '#5fd7af'][i]}"/>`).join('')}
<rect x="20" y="92" width="160" height="16" rx="8" fill="url(#${p}g)"/>
<g font-family="var(--font-mono, monospace)" font-size="9" fill="var(--il-ink, #333)"><text x="8" y="26">0</text><text x="8" y="52">1</text><text x="8" y="78">2</text><text x="8" y="104">3</text></g>`,
  unicode: () => `<rect x="22" y="16" width="70" height="88" rx="12" fill="var(--il-card, #fff)" stroke="var(--il-line, rgba(0,0,0,.15))"/>
<rect x="108" y="16" width="70" height="88" rx="12" fill="var(--il-card, #fff)" stroke="var(--il-line, rgba(0,0,0,.15))"/>
<path d="M38 44 l10 10 l20 -22" stroke="#1fbf86" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M36 74 h40 M36 74 v18 M76 74 v18 M36 92 h40" stroke="var(--il-ink, #333)" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
<rect x="124" y="30" width="38" height="44" rx="4" fill="none" stroke="var(--il-muted, #8b93a5)" stroke-width="3" stroke-dasharray="5 5"/>
<path d="M136 44 q7 -8 13 0 q3 6 -6 10 v5" stroke="#f14c4c" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="143" cy="66" r="2.6" fill="#f14c4c"/>
<text x="143" y="92" text-anchor="middle" font-family="var(--font-mono, monospace)" font-size="10" fill="var(--il-muted, #8b93a5)">TERM=linux</text>`,
  link: () => `<rect x="18" y="22" width="164" height="64" rx="14" fill="var(--il-card, #fff)" stroke="var(--il-line, rgba(0,0,0,.15))"/>
<text x="34" y="60" font-family="var(--font-mono, monospace)" font-size="15" fill="#3b8eea">kwy404.github.io</text>
<path d="M34 66 h128" stroke="#3b8eea" stroke-width="2" stroke-dasharray="3 3"/>
<path d="M146 62 l0 34 l9 -8 l6 13 l6 -3 l-6 -12 l12 -1 Z" fill="var(--il-ink, #222)" stroke="var(--il-card, #fff)" stroke-width="2" stroke-linejoin="round"/>
<g fill="none" stroke="var(--il-muted, #8b93a5)" stroke-width="5" stroke-linecap="round"><rect x="36" y="94" width="26" height="14" rx="7"/><rect x="54" y="94" width="26" height="14" rx="7"/></g>`,
  ci: () => `<path d="M30 60 H170" stroke="var(--il-line, rgba(0,0,0,.2))" stroke-width="4" stroke-linecap="round"/>
<circle cx="30" cy="60" r="14" fill="#1fbf86"/><path d="M24 60 l4 4 l8 -9" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="76" cy="60" r="14" fill="#1fbf86"/><path d="M70 60 l4 4 l8 -9" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="122" cy="60" r="14" fill="var(--il-card, #fff)" stroke="#f6a823" stroke-width="3"/><path class="spin" d="M122 50 a10 10 0 0 1 10 10" stroke="#f6a823" stroke-width="4" fill="none" stroke-linecap="round" style="transform-origin:122px 60px"/>
<circle cx="168" cy="60" r="14" fill="var(--il-card, #fff)" stroke="var(--il-line, rgba(0,0,0,.2))" stroke-width="3"/>
<g font-family="var(--font-mono, monospace)" font-size="9" fill="var(--il-muted, #8b93a5)" text-anchor="middle"><text x="30" y="94">lint</text><text x="76" y="94">test</text><text x="122" y="94">build</text><text x="168" y="94">ship</text></g>`,
  size: (p = 'ss') => `<defs><linearGradient id="${p}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#c4501b"/></linearGradient></defs>
<path d="M60 100 L140 100" stroke="var(--il-ink, #333)" stroke-width="4" stroke-linecap="round" opacity=".7"/>
<path d="M100 100 L100 52 M56 52 H144" stroke="var(--il-ink, #333)" stroke-width="4" stroke-linecap="round" opacity=".7"/>
<path d="M44 52 l-14 26 h28 Z M156 52 l-14 26 h28 Z" fill="none" stroke="var(--il-muted, #8b93a5)" stroke-width="3" stroke-linejoin="round"/>
<path d="M30 78 h28 a14 6 0 0 1 -28 0 Z M142 78 h28 a14 6 0 0 1 -28 0 Z" fill="var(--il-muted, #8b93a5)" opacity=".4"/>
<path d="M34 72 C38 56 52 46 62 44 C58 56 48 66 34 72 Z" fill="url(#${p}f)"/><path d="M34 72 L60 46" stroke="#7a2a10" stroke-width="1.5"/>
<rect x="144" y="56" width="24" height="18" rx="4" fill="var(--il-card, #fff)" stroke="var(--il-line, rgba(0,0,0,.2))"/><text x="156" y="69" text-anchor="middle" font-size="8" font-family="var(--font-mono, monospace)" fill="var(--il-ink, #333)">kB</text>`,
  runtimes: () => ['Node', 'Bun', 'Deno', 'Web'].map((n, i) => `<g transform="translate(${16 + (i % 2) * 88} ${14 + Math.floor(i / 2) * 50})"><rect width="80" height="40" rx="12" fill="var(--il-card, #fff)" stroke="var(--il-line, rgba(0,0,0,.15))"/><circle cx="20" cy="20" r="7" fill="${['#34e3a4', '#f6a823', '#7c8cff', '#e2489b'][i]}"/><text x="34" y="24.5" font-family="var(--font-mono, monospace)" font-size="12" fill="var(--il-ink, #333)">${n}</text></g>`).join(''),
};

/** The 404 scene: an empty sky, a dotted search loop and a lost cursor. viewBox 0 0 320 220. */
export function lostScene(p = 'l') {
  return `<defs><radialGradient id="${p}sky" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#f6a823" stop-opacity=".35"/><stop offset="1" stop-color="#f6a823" stop-opacity="0"/></radialGradient></defs>
<circle cx="160" cy="110" r="100" fill="url(#${p}sky)"/>
<path d="M60 150 C40 90 120 40 180 60 C250 84 270 150 210 170 C160 186 120 150 150 120" stroke="var(--il-muted, #8b93a5)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/>
<g transform="translate(118 70) scale(.28)">${hawkFlying(p + 'f')}</g>
<rect x="196" y="150" width="34" height="16" rx="4" fill="#34e3a4" class="th-cursor"/>
<g fill="var(--il-ink, #333)" opacity=".5"><circle cx="40" cy="40" r="2"/><circle cx="280" cy="50" r="2.4"/><circle cx="260" cy="190" r="1.8"/><circle cx="30" cy="180" r="2.2"/></g>`;
}
