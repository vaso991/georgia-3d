// Coordinates in the city grid. Building outlines from the packed OSM / Overture data.
export const shells = {
  gelovani: [
    [-4194.1,-2068.9],[-4192.3,-2068.7],[-4192.1,-2067.7],[-4191.1,-2066.9],[-4189.9,-2067.1],
    [-4189.1,-2068.3],[-4184.5,-2067.8],[-4185.4,-2061.3],[-4171.1,-2059.8],[-4178.2,-1996],
    [-4201.7,-1998.6],[-4199.2,-2020.2],[-4203.5,-2020.6],[-4205.2,-2005.5],[-4223.1,-2007.8],
    [-4217.1,-2060.2],[-4204.4,-2058.7],[-4203.9,-2063.1],[-4195,-2062.2],
  ],
  sanapiro: [
    [-2253.6,2781.9],[-2237.3,2769.4],[-2236.3,2770.1],[-2235.1,2769.8],[-2234.4,2768.8],
    [-2234.7,2767.4],[-2214.22,2751.76],[-2178.02,2798.46],[-2205.4,2819.5],[-2232,2785],
    [-2243.8,2794.3],
  ],
  chiladze: [
    [-4842.9,150.5],[-4841.8,157.9],[-4837.1,157.2],[-4834.9,175],[-4827.7,173.9],
    [-4821.7,217.5],[-4856.3,222.1],[-4865.7,153.7],
  ],
  gldani: [
    [-1008,-7015],[-1013.1,-7009],[-990.8,-6989.9],[-1002,-6977.2],[-1034.8,-7005.4],
    [-1018.7,-7024.1],
  ],
  krtsanisi: [[-661.6,6212.1],[-655.8,6208.5],[-653.5,6212.1],[-648.6,6209],[-644.8,6215],[-655.8,6221.7]]
};
export const groceryReplacements = [[-4197.1, -2032.45, 0.12], [-2215.45, 2785.35, 0.12], [-4843.7, 186.3, 0.12], [-1012.8, -7000.65, 0.12], [-653.2, 6215.1, 0.12]];

// The pin is on the public-facing wall, including for tenants of a shared building.
// id, district, Georgian name, address, x, z, outward angle (degrees), width, view distance
export const goodwill = [
  ['dighomi','Dighomi','დიღომი','1 Parnavaz Mepe Avenue',-4544,-6577,-90,24,65],
  ['city','City Mall Saburtalo','სითი მოლი საბურთალო','1 Kavtaradze Street',-6920,768.1,6.84,19,21],
  ['pixel','Pixel Centre','პიქსელი ვაკე','34 Chavchavadze Avenue, Vake',-4141.4,2322.15,165.55,21,28],
  ['galleria','Galleria Tbilisi','გალერია თბილისი','2/4 Rustaveli Avenue, Freedom Square',-1630,3936.6,117.85,10,28],
  ['university','University Street','უნივერსიტეტის ქუჩა','2 University Street, Saburtalo',-6550.35,1206.4,-165.1,14,30],
  ['dolidze','Dolidze','დოლიძე','46 Viktor Dolidze Street',-3973.9,1526.05,107.1,16,20],
  ['krtsanisi','Krtsanisi','კრწანისი','17 Krtsanisi 2nd Lane, Grande Group',-650.3,6218.35,31.35,12,12]
];
export const agrohub = [
  ['gelovani','Gelovani','გელოვანი','22 Marshal Gelovani Avenue',-4174,-2033,83.65,27,57],
  ['vake','Vake','ვაკე','37M Chavchavadze Avenue, Axis Towers',-5275,2055.45,-12.5,36,43],
  ['saburtalo','University Street','უნივერსიტეტის ქუჩა','27 University Street, Saburtalo',-8413.55,1378.5,.44,25,37],
  ['sanapiro','Sanapiro','სანაპირო','80 Zviad Gamsakhurdia Embankment',-2196.12,2775.11,127.78,28,70],
  ['sports','Sports Palace','სპორტის სასახლე','7 Bidzina Kvernadze Street / 12 Pavle Aslanidi Street',-3375.1,1235.15,-76,15,21],
  ['chiladze','Chiladze','ჭილაძე','9 Otar Chiladze Street',-4861,188,-82.18,32,34],
  ['gldani','Gldani','გლდანი','1 Kerchi Street',-1026.75,-7014.75,-130.75,23,24]
];
export const stores=[...goodwill,...agrohub];
export const storeRings = (depth,margin=0,rows=stores) => rows.map(([,,,,x,z,angle,w])=>{
  const a=angle*Math.PI/180, c=Math.cos(a), s=Math.sin(a), r=w/2+margin;
  return [[-r,0],[r,0],[r,depth],[-r,depth]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);
});

// Forecourts extend from the glazing to the existing footpath. Shared mall
// plazas already have a paving layer.
const depths={pixel:5,university:7,krtsanisi:5,gelovani:11,vake:8,saburtalo:9,chiladze:5,gldani:7};
export const forecourts=stores.filter(([id])=>depths[id]).map(row=>[9,storeRings(depths[row[0]],.4,[row])[0]]);
