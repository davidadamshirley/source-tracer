const minerals = 'https://pubs.usgs.gov/publication/mcs2026';
const cotton = 'https://www.ers.usda.gov/topics/crops/cotton-and-wool/cotton-sector-at-a-glance';
const cocoa = 'https://www.icco.org/wp-content/uploads/Production_QBCS-LI-No.-2.pdf';
const sugar = 'https://www.fas.usda.gov/data/sugar-world-markets-and-trade';

function part(name, material, origin_country, iso2, lat, lon, role, source, confidence = 'medium') {
  return { name, material, origin_country, iso2, lat, lon, role, confidence, source_urls: [source] };
}

function make(product, aliases, components, notes, hook, beats, closing_line) {
  const intervals = ['0–3s', '3–19s', '19–37s', '37–55s', '55–60s'];
  return {
    query: product,
    aliases,
    item: {
      product, components, notes,
      script: {
        hook: { timestamp: intervals[0], narration: hook[0], on_screen_text: hook[1] },
        beats: beats.map(([narration, on_screen_text], index) => ({
          timestamp: intervals[index + 1], narration, on_screen_text,
        })),
        closing: { timestamp: intervals[4], narration: closing_line, on_screen_text: 'Check the source' },
      },
    },
  };
}

export const samples = [
  make('Smartphone', ['phone', 'mobile phone'], [
    part('Battery lithium', 'Lithium compounds', 'Australia', 'AU', -25.3, 133.8, 'Australia is a possible source of mined lithium used in rechargeable cells.', minerals),
    part('Battery cathode', 'Cobalt', 'Democratic Republic of the Congo', 'CD', -2.9, 23.7, 'Cobalt from Congolese mines can enter the supply chain for some cathode chemistries.', minerals),
    part('Circuit connections', 'Copper', 'Chile', 'CL', -30, -71, 'Chile is a possible source of mined copper used in conductors and circuit traces.', minerals),
  ], 'Illustrative mining origins. Refining, component manufacturing and final assembly can happen in different countries.',
  ['How many places are hiding in your phone?', 'Inside a smartphone'], [
    ['Start with the battery. Many phones use lithium-ion cells. Australia is one possible starting point for the lithium, which has to be processed before it reaches a cell factory.', 'Lithium · possible origin: Australia'],
    ['Some batteries use cobalt in the cathode, the part that helps the cell store and release energy. The Democratic Republic of the Congo is a major mining source. Battery designs and suppliers vary.', 'Cobalt · one possible origin'],
    ['Look closer at the circuit board. Tiny copper paths carry signals between components. Chile is a major copper producer, and the material can pass through several suppliers before reaching a phone.', 'Copper · possible origin: Chile'],
  ], 'Ask your phone maker which suppliers it discloses.'),
  make('Cotton T-shirt', ['cotton shirt', 't-shirt', 'cotton t shirt'], [
    part('Cotton fibre', 'Cotton lint', 'India', 'IN', 22.8, 79.1, 'India is one possible source of raw cotton fibre for yarn.', cotton),
    part('Knitted fabric', 'Cotton yarn', 'Vietnam', 'VN', 16, 108, 'A possible textile processing location where yarn can become fabric.', cotton, 'low'),
    part('Cut-and-sew assembly', 'Cotton jersey', 'Bangladesh', 'BD', 23.7, 90.3, 'A possible manufacturing location for a finished garment.', cotton, 'low'),
  ], 'These stages show possible locations. A single shirt may follow a different path, and its garment label mainly identifies where it was made.',
  ['Where did your T-shirt start?', 'Before it was a T-shirt'], [
    ['Before there was a shirt, there was a cotton plant. India is a major cotton producer. Harvested cotton goes through ginning, which separates the fibre from the seeds.', 'Cotton fibre · India'],
    ['That fibre can be spun into yarn, then knitted into jersey. The little loops in jersey help the fabric stretch. Vietnam is one possible location for textile processing.', 'From yarn to jersey'],
    ['The fabric is cut into shapes that are sewn together. Bangladesh is one possible place for garment production. The label can identify where the garment was made, while the cotton itself could come from elsewhere.', 'Cut and sewn · Bangladesh'],
  ], 'Check your label, then look for fibre traceability.'),
  make('Chocolate bar', ['chocolate', 'dark chocolate bar'], [
    part('Cocoa solids', 'Cocoa beans', 'Côte d’Ivoire', 'CI', 7.6, -5.6, 'A major cocoa-growing origin for beans used in chocolate.', cocoa),
    part('Cocoa butter', 'Cocoa fat', 'Ghana', 'GH', 7.9, -1.0, 'Ghana is a possible growing origin for beans pressed to make cocoa butter.', cocoa),
    part('Sweetener', 'Cane sugar', 'Brazil', 'BR', -10.8, -52.9, 'Brazil is a possible source of cane sugar for sweetened chocolate.', sugar),
  ], 'Illustrative origins for a sweetened dark chocolate bar. Cocoa solids and butter may come from the same beans, and sugar can come from other crops or regions.',
  ['What’s inside a square of chocolate?', 'Trace a chocolate bar'], [
    ['Start with cocoa beans. Côte d’Ivoire is a major producer. After harvesting, beans are fermented and dried. Roasting and grinding the nibs turns them into a thick cocoa mass.', 'Cocoa beans · Côte d’Ivoire'],
    ['Pressing cocoa mass separates some of the fat. That cocoa butter helps chocolate melt smoothly. Ghana is another possible growing origin, and the solids and butter can come from the same beans.', 'Cocoa butter · possible origin: Ghana'],
    ['Now add sweetness. Cane sugar could come from Brazil, a major producer. Recipes vary by maker and bar, so check the ingredients before guessing how the chocolate got its flavour.', 'Cane sugar · Brazil'],
  ], 'Look for a bar that names its cocoa origin.'),
];
