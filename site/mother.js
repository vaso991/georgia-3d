import * as THREE from 'three';

// Kartlis Deda. Local +Z faces the city. Heights above the plinth are in metres.
export function motherOfGeorgia(k) {
  const silver = 0xc2cbd2, light = 0xdce2e5, pewter = 0x99a6b1, shade = 0x74818c;
  k.cyl(9, 9.6, 2.2, 0, -1.4, 0, 0xc9c5ba, 32, 1)
    .cyl(6, 6.4, 1.2, 0, .8, 0, 0xd5d0c4, 32, 1)
    .box(6.7, .4, 5.5, 0, 2, 0, 0xa69888, 1)
    .box(6.3, 2.6, 5.1, 0, 2.4, 0, 0xb3a596, 1);
  k.sub(0, 5, 0, 0, () => {
    // Each section gives height, half-width, half-depth and forward offset.
    function loft(sections, color, folds = 0, n = 24) {
      k.quads(sections.map(([y, w, d, z = 0]) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = -2 * Math.PI * i / n;
          const r = 1 - folds * (1 - Math.cos(8 * a));
          return [w * r * Math.sin(a), y, z + d * r * Math.cos(a)];
        })), color);
    }
    function oval(x, y, z, w, h, d, color = silver, tilt = 0) {
      k.add(new THREE.SphereGeometry(1, 12, 8).scale(w, h, d).rotateZ(tilt).translate(x, y, z), color);
    }
    function taper(a, b, r, s, color = silver) {
      const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
      const axis = end.clone().sub(start), mid = start.lerp(end, .5);
      const g = new THREE.CylinderGeometry(s, r, axis.length(), 12);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()));
      k.add(g.translate(mid.x, mid.y, mid.z), color);
    }

    // Fluted skirt with overlapping rectangular panels down the centre.
    loft([[0, 2.36, 1.52], [6, 2.23, 1.43], [10.6, 2.1, 1.38],
      [11.5, 1.98, 1.29], [12.5, 1.45, 1.02]], silver, .05, 48);
    for (let i = 0; i < 11; i++) {
      k.box(.88 - .018 * i, .95, .18, 0, i * .94, 1.54 - i * .014, i % 2 ? silver : light);
    }
    loft([[10.7, 1.98, 1.32], [11.5, 1.91, 1.34], [12.6, 1.4, 1.06],
      [13.15, 1.38, 1.04], [14.5, 1.81, 1.26], [15.35, 1.94, 1.26],
      [16, 1.75, .92], [16.46, .73, .67], [17.7, .59, .58, .15]], silver);
    loft([[12.95, 1.42, 1.09], [13.12, 1.43, 1.09]], pewter);
    // Veil flares behind the shoulders.
    loft([[13, 0, 0, -.95], [13, 1.85, .61, -.95], [16, 1.38, .72, -.68],
      [18.9, .87, .7, -.21], [19.65, 0, 0]], pewter, .055, 48);
    for (const s of [-1, 1]) {
      oval(s * .98, 15.28, .88, .84, .73, .62);
      oval(s * 1.83, 15.37, 0, .72, .8, .73);
      taper([s * 1.85, 15.45, 0], [s * 2.6, 13.7, .42], .7, .55);
      taper([s * 2.58, 13.75, .41], [s * 2.69, 13.52, .48], .57, .55, light);
    }

    // Right hand grips a double-bevelled blade across the hips.
    taper([-2.67, 13.55, .47], [-3.33, 12.79, 1.03], .51, .46);
    taper([-3.33, 12.79, 1.03], [-3.46, 12.18, 1.55], .46, .52);
    taper([-3.46, 12.18, 1.55], [-3.51, 10.63, 2], .52, .32);
    oval(-3.51, 10.32, 2, .56, .59, .41);
    k.sub(-3.51, 10.16, 2.1, 0, () => {
      const section = (x, h, d) => {
        const y = -.042 * x;
        return [[x,y+h,0], [x,y,-d], [x,y-h,0], [x,y,d], [x,y+h,0]];
      };
      k.quads([section(-1.37,0,0), section(-.68,.36,.19), section(.62,.27,.15),
        section(7.2,.29,.13), section(7.84,0,0)], light);
      k.box(.17, 1.08, .52, .59, -.57, 0, pewter);
      for (let i = 0; i < 4; i++) oval(-.39 + .24 * i, .07, .24, .124, .46, .17, silver, .08);
    });

    // Bent left elbow, upturned palm and hollow wine bowl.
    taper([2.65, 13.58, .46], [3.14, 12.72, .87], .53, .43);
    oval(3.14, 12.72, .87, .44, .49, .44);
    taper([3.14, 12.72, .87], [3.23, 13.75, 1.25], .44, .51);
    taper([3.23, 13.75, 1.25], [3.24, 15.56, 1.78], .51, .29);
    oval(3.62, 15.68, 1.8, .69, .28, .43, silver, .26);
    for (let i = 0; i < 4; i++) taper([3.98, 15.76, 1.51 + .19*i], [4.68, 16.21 + .05*i, 1.51 + .19*i], .13, .08);
    k.lathe([[0,0], [.48,.03], [.8,.39], [1.01,.86], [1.04,.98],
      [.94,.98], [.72,.47], [.42,.18], [0,.14]], 3.82, 15.85, 1.78, light, 28);

    // Angular jaw, cheek planes and downcast eyes under the circlet.
    loft([[17.28, 0, 0, .74], [17.42, .39, .44, .62], [17.85, .73, .74, .36],
      [18.35, .87, .92, .22], [18.84, .89, .94, .17], [19.57, .7, .75],
      [20, 0, 0]], light, 0, 16);
    for (const s of [-1, 1]) {
      oval(s * .34, 18.39, 1.058, .21, .052, .046, shade, s * .06);
      oval(s * .35, 18.55, 1.03, .32, .087, .11, silver, -s * .12);
      oval(s * .83, 18.15, .19, .15, .29, .19);
    }
    taper([0, 18.57, 1.09], [0, 18.03, 1.24], .08, .155);
    oval(0, 17.82, 1.113, .22, .046, .06, pewter);
    loft([[18.71, .98, 1.04, .12], [18.88, 1.04, 1.08, .1],
      [19.43, 1, 1.02, .05], [19.83, .67, .68], [20, 0, 0]], pewter);
    for (let i = 0; i < 16; i++) k.sub(0, 0, .08, i * Math.PI / 8, () => {
      oval(0, 19.32, 1, .19, .45, .13, i % 2 ? silver : light, .37);
    });
  });
}
