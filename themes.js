// A theme is a [data-t] block of CSS variables in style.css plus the background scene here.
// "art" keeps its shape and sits centred on the bottom edge; "ground" stretches to the screen width.
const art = (body, align = 'xMidYMax') => `<svg viewBox="0 0 375 760" preserveAspectRatio="${align} meet">${body}</svg>`;
const ground = body => `<svg viewBox="0 0 375 760" preserveAspectRatio="none">${body}</svg>`;
// Repeats a full-width drawing to both sides for wide screens.
const tiled = (id, body) => `<g id="${id}">${body}</g>` + [-3, -2, -1, 1, 2, 3].map(i => `<use href="#${id}" x="${i * 375}"/>`).join('');

const stars = tiled('stars', `
    <g fill="#eef5ee"><circle cx="48" cy="52" r="1.5"/><circle cx="120" cy="24" r="1"/><circle cx="215" cy="66" r="1.3"/><circle cx="330" cy="40" r="1.5"/><circle cx="30" cy="190" r="1"/><circle cx="350" cy="235" r="1.3"/><circle cx="90" cy="372" r="1.3"/><circle cx="165" cy="330" r="1"/></g>`);
// A snowy pine standing at x, y.
const pine = (x, y, size, leaf, snow) => `<g transform="translate(${x} ${y})scale(${size})"><path d="M-4 0v-14h8V0z" fill="#5d4034"/>` + [
  ['M0-56L34-12H-34z', 'M-34-12L-24-25-16-21-8-28 0-22 8-28 16-21 24-25 34-12z'],
  ['M0-80L27-40H-27z', 'M-27-40L-19-52-12-47-5-54 3-48 10-53 19-52 27-40z'],
  ['M0-100L20-66H-20z', 'M-20-66L-13-78-6-73 1-79 7-73 13-78 20-66z'],
].map(([tier, green]) => `<path d="${tier}" fill="${snow}"/><path d="${green}" fill="${leaf}"/>`).join('') + '</g>';
const glow = (x, y, r) => `<radialGradient id="warm"><stop offset=".3" stop-color="#ffe08a" stop-opacity=".85"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#warm)"/>`;
const snowfall = '<div class="snow"></div><div class="snow far"></div>';

export default {
  card: { name: 'Card room', scene: art(`
    <g class="hero" style="--up:-215px"><g fill="none" stroke="#f6efdc" opacity=".17"><circle cx="187" cy="505" r="112" stroke-width="2"/><circle cx="187" cy="505" r="103"/></g>
    <use href="#S" x="122" y="438" width="130" height="130" fill="#f6efdc" opacity=".12"/></g>`) + ground(`
    <path d="M0 672Q187 622 375 672V760H0z" fill="#3a170e"/><path d="M0 682Q187 632 375 682V760H0z" fill="#6d3019"/>
    <path d="M0 712Q187 660 375 706M0 742Q170 690 375 738" fill="none" stroke="#4d2010" stroke-width="3"/>
    <path d="M0 672Q187 622 375 672" fill="none" stroke="#d8ae62" stroke-width="3"/>`) },
  pool: { name: 'Poolside', scene: art(tiled('waves', `
    <g fill="none" stroke="#a5ecea" stroke-width="7" stroke-linecap="round"><path d="M-10 60q45-28 90 0t90 0M230 110q40-26 80 0t80 0M-20 330q45-28 90 0t90 0M210 390q45-28 90 0t90 0M-10 600q45-28 90 0t90 0M20 480q35-24 70 0"/></g>`) + `
    <g class="hero" style="--up:-230px"><ellipse cx="262" cy="536" rx="86" ry="82" fill="#37b3bd"/>
    <circle cx="252" cy="520" r="62" fill="none" stroke="#fff3df" stroke-width="42"/>
    <circle cx="252" cy="520" r="62" fill="none" stroke="#ff7d6b" stroke-width="42" stroke-dasharray="48.7 48.7"/>
    <path d="M186 476a80 80 0 0 1 50-34" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>` + tiled('tiles', `
    <path d="M0 646H376V760H0z" fill="#2f9fae"/><path d="M0 656H376V760H0z" fill="#ffd36b"/>
    <path d="M0 678H375M0 656V760M62 656V760M125 656V760M187 656V760M250 656V760M312 656V760" stroke="#f3bb48" stroke-width="3"/>`)) },
  lake: { name: 'Night lake', scene: art(stars + `
    <g class="hero" style="--up:-110px"><circle cx="278" cy="398" r="38" fill="#f4efd8"/><circle cx="266" cy="390" r="7" fill="#dfd9bd"/><circle cx="288" cy="410" r="10" fill="#dfd9bd"/></g>`) + ground(`
    <path d="M0 500Q50 440 92 452T170 492Q230 425 268 446T375 486V590H0z" fill="#3d7674"/>
    <path d="M0 540Q70 470 120 502T230 548Q300 495 375 530V600H0z" fill="#25565a"/>
    <path d="M0 584H375V760H0z" fill="#1b4549"/>`) + art(`
    <path d="M240 600h76M252 616h50M232 634h88M262 652h36" stroke="#f4efd8" stroke-width="4" stroke-linecap="round" opacity=".6"/>`) + art(`
    <path d="M0 760V590l12-40 8 22 12-48 14 50 9-20 13 46 9-14 16 46q60 20 282 36H4000v92z" fill="#0c2026"/>`, 'xMinYMax') },
  snow: { name: 'Snow day', scene: art(`
    <g class="hero" style="--up:-60px">${glow(272, 362, 100)}<circle cx="272" cy="362" r="40" fill="#ffd23f"/>
    <circle cx="272" cy="362" r="56" fill="none" stroke="#ffd23f" stroke-width="11" stroke-dasharray="5 24.32"/></g>`) + ground(`
    <path d="M0 520L60 452 105 498 165 424 232 505 290 446 375 525V640H0z" fill="#9cc4e2"/>
    <path d="M60 452L40 474l12 0 8 8 9-9 10 4zM165 424l-25 30 14-1 10 11 10-12 14 5zM290 446l-24 22 14 0 9 9 9-10 16 4z" fill="#fff"/>
    <path d="M0 560Q90 505 190 552T375 540V760H0z" fill="#d3e7f5"/><path d="M0 622Q120 575 230 612T375 600V760H0z" fill="#f4faff"/>`) + art(
    pine(28, 622, .8, '#2f7d64', '#fff') + pine(150, 606, .55, '#3f8f77', '#fff') + pine(78, 650, 1.15, '#23694f', '#fff') + `
    <g transform="translate(300 672)"><ellipse rx="38" ry="6" fill="#c3dbec"/><g fill="#fff" stroke="#b4cfe3" stroke-width="2"><circle cy="-26" r="28"/><circle cy="-66" r="20"/><circle cy="-97" r="15"/></g>
    <path d="M-19-70l-24-16M19-70l24-18" stroke="#7a5236" stroke-width="3" stroke-linecap="round"/>
    <path d="M-14-86Q0-78 14-86l2 7Q0-70-16-79zM5-76l12 20-9 3-9-21z" fill="#d3243f"/><path d="M0-98l18 4-18 3z" fill="#ff8a1f"/>
    <g fill="#16324a"><circle cx="-5" cy="-102" r="2"/><circle cx="6" cy="-102" r="2"/><circle cy="-62" r="2.2"/><circle cy="-34" r="2.2"/><circle cy="-20" r="2.2"/><path d="M-18-111h36v4h-36zM-11-111v-20h22v20z"/></g></g>`) + snowfall },
  frost: { name: 'Winter night', scene: art(stars) + ground(`
    <filter id="soft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="13"/></filter>
    <g filter="url(#soft)" fill="none"><path d="M-60 300Q70 190 180 262T435 170" stroke="#9a7bff" stroke-width="64" opacity=".45"/><path d="M-60 345Q70 235 180 305T435 215" stroke="#5dffc0" stroke-width="30" opacity=".6"/>
    <path d="M-60 450Q90 370 220 420T435 350" stroke="#5dd8ff" stroke-width="24" opacity=".35"/></g>`) + art(`
    <path class="hero" style="--up:-110px" d="M84 366a38 38 0 1 0 38 50a32 32 0 0 1-38-50z" fill="#f6f1d5"/>`) + ground(`
    <path d="M0 545Q60 480 130 515T260 520Q320 480 375 505V640H0z" fill="#4c6ca6"/><path d="M0 585Q90 535 190 572T375 560V760H0z" fill="#86a5d6"/>
    <path d="M0 635Q120 590 230 625T375 615V760H0z" fill="#c6d9f3"/>`) + art(
    pine(345, 632, .85, '#1d4c63', '#dce9fb') + pine(188, 616, .55, '#24566e', '#dce9fb') + pine(32, 640, .9, '#1d4c63', '#dce9fb') + `
    <g transform="translate(262 662)">${glow(0, -24, 74)}<g fill="#dce9fb" opacity=".35"><circle cx="24" cy="-84" r="5"/><circle cx="30" cy="-98" r="7"/><circle cx="40" cy="-115" r="9"/></g>
    <path d="M17-46v-30h14v30z" fill="#7a4a3a"/><path d="M15-78h18v6h-18z" fill="#f4f9ff"/><path d="M-40 0v-42h80V0z" fill="#5b3a2e"/><path d="M-40-30h80M-40-18h80M-40-6h80" stroke="#482c22" stroke-width="2"/>
    <path d="M-52-36L0-74 52-36q-7 7-13 0-7 7-13 0-7 7-13 0-7 7-13 0-7 7-13 0-7 7-13 0-7 7-13 0-6 7-13 0z" fill="#f4f9ff"/>
    <path d="M-30-26h16v14h-16zM14-26h16v14h-16z" fill="#ffd36b"/><path d="M-22-26v14M-30-19h16M22-26v14M14-19h16" stroke="#5b3a2e" stroke-width="2"/><path d="M-8 0v-26h16V0z" fill="#a83a3a"/></g>` +
    pine(98, 672, 1.2, '#173f55', '#e8f1fd') + `
    <g transform="translate(98 672)"><circle cy="-121" r="5" fill="#ffd36b"/><circle cx="-9" cy="-84" r="3" fill="#ff6b6b"/><circle cx="9" cy="-82" r="3" fill="#ffd36b"/><circle cx="-18" cy="-52" r="3" fill="#6fe3ff"/><circle cx="2" cy="-54" r="3" fill="#ff6b6b"/><circle cx="19" cy="-51" r="3" fill="#8dffb0"/><circle cx="-25" cy="-18" r="3" fill="#ffd36b"/><circle cx="-7" cy="-20" r="3" fill="#8dffb0"/><circle cx="11" cy="-18" r="3" fill="#6fe3ff"/><circle cx="27" cy="-19" r="3" fill="#ff6b6b"/></g>`) + snowfall },
};
