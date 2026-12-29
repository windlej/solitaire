// A theme is a [data-t] block of CSS variables in style.css plus the background scene here.
// "art" keeps its shape and sits centred on the bottom edge; "ground" stretches to the screen width.
const art = (body, align = 'xMidYMax') => `<svg viewBox="0 0 375 760" preserveAspectRatio="${align} meet">${body}</svg>`;
const ground = body => `<svg viewBox="0 0 375 760" preserveAspectRatio="none">${body}</svg>`;
// Repeats a full-width drawing to both sides for wide screens.
const tiled = (id, body) => `<g id="${id}">${body}</g>` + [-3, -2, -1, 1, 2, 3].map(i => `<use href="#${id}" x="${i * 375}"/>`).join('');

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
  lake: { name: 'Night lake', scene: art(tiled('stars', `
    <g fill="#eef5ee"><circle cx="48" cy="52" r="1.5"/><circle cx="120" cy="24" r="1"/><circle cx="215" cy="66" r="1.3"/><circle cx="330" cy="40" r="1.5"/><circle cx="30" cy="190" r="1"/><circle cx="350" cy="235" r="1.3"/><circle cx="90" cy="372" r="1.3"/><circle cx="165" cy="330" r="1"/></g>`) + `
    <g class="hero" style="--up:-110px"><circle cx="278" cy="398" r="38" fill="#f4efd8"/><circle cx="266" cy="390" r="7" fill="#dfd9bd"/><circle cx="288" cy="410" r="10" fill="#dfd9bd"/></g>`) + ground(`
    <path d="M0 500Q50 440 92 452T170 492Q230 425 268 446T375 486V590H0z" fill="#3d7674"/>
    <path d="M0 540Q70 470 120 502T230 548Q300 495 375 530V600H0z" fill="#25565a"/>
    <path d="M0 584H375V760H0z" fill="#1b4549"/>`) + art(`
    <path d="M240 600h76M252 616h50M232 634h88M262 652h36" stroke="#f4efd8" stroke-width="4" stroke-linecap="round" opacity=".6"/>`) + art(`
    <path d="M0 760V590l12-40 8 22 12-48 14 50 9-20 13 46 9-14 16 46q60 20 282 36H4000v92z" fill="#0c2026"/>`, 'xMinYMax') },
};
