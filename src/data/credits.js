// Every photo on the home page: all from Wikimedia Commons under a free licence
// (public domain, CC0, CC BY or CC BY-SA). Each licence was read on the file page.
// On this site the photos are cropped, resized and colour-graded, and the hero
// photo carries animated overlays (light, grain, smoke). For CC BY-SA photos our
// edited versions are shared under the same licence.
//
// `files` are the derived files in public/photos/ (each as .webp and .jpg).

const PD = (template) => ({ licence: `Public domain (${template})`, licenceUrl: `https://commons.wikimedia.org/wiki/Template:${template}` });
const CC = (kind, v) => ({
  licence: `CC ${kind.toUpperCase().replace('-', ' ')} ${v}`.replace('CC BY SA', 'CC BY-SA'),
  licenceUrl: `https://creativecommons.org/licenses/${kind}/${v}/`,
});

export const credits = [
  {
    title: "Guns N' Roses, 1987 publicity photo",
    author: 'Robert John (photographer); distributed by Geffen Records',
    ...PD('PD-US-1978-89'),
    note: 'Published in 1987 without a copyright notice.',
    source: 'https://commons.wikimedia.org/wiki/File:Gnr1987.jpeg',
    files: ['band-1987', 'band-1987-960', 'five-izzy', 'five-steven', 'five-axl', 'five-duff', 'five-slash'],
    used: 'Hero (graded, with light, grain and smoke overlays); the five portraits in Origins (crops)',
  },
  {
    title: "Exterior of Doug Weston's Troubadour, West Hollywood (2006)",
    author: 'Gary Minnaert',
    ...PD('PD-self'),
    source: 'https://commons.wikimedia.org/wiki/File:Troubadour_02.jpg',
    files: ['troubadour-front'],
    used: 'Origins',
  },
  {
    title: 'Troubadour nightclub sign, West Hollywood (2006)',
    author: 'Gary Minnaert',
    ...PD('PD-self'),
    source: 'https://commons.wikimedia.org/wiki/File:Troubadour_01.jpg',
    files: ['troubadour-sign'],
    used: 'Origins',
  },
  {
    title: 'Marquee outside Whisky a Go Go on the Sunset Strip (2 June 2009)',
    author: 'MarkDante',
    ...CC('by', '1.0'),
    source: 'https://commons.wikimedia.org/wiki/File:Marquee_outside_Whiskey_a_Go_Go_on_the_Sunset_Strip,_June_2,_2009.JPG',
    files: ['whisky-marquee-2009'],
    used: 'Origins',
  },
  {
    title: 'Whisky a Go-Go, 8901 W. Sunset Blvd. (2006)',
    author: 'Mike Dillon',
    ...CC('by-sa', '3.0'),
    source: 'https://commons.wikimedia.org/wiki/File:Whisky_a_Go-Go.jpg',
    files: ['whisky-2006'],
    used: 'Origins',
    shareAlike: true,
  },
  {
    title: 'The Roxy on the Sunset Strip (2013)',
    author: 'Jukka (Flickr: jukk_a)',
    ...CC('by', '2.0'),
    source: 'https://commons.wikimedia.org/wiki/File:We_stopped_briefly_in_front_of_Roxy_at_Hollywood_(11319507825).jpg',
    files: ['roxy-night-2013'],
    used: 'Origins',
  },
  {
    title: 'Los Angeles at night from above the Sunset Strip (March 2025)',
    author: 'Joe Mabel',
    ...CC('by-sa', '4.0'),
    source: 'https://commons.wikimedia.org/wiki/File:Los_Angeles_nighttime_pano_from_above_Sunset_Strip_01.jpg',
    files: ['strip-night-pano'],
    used: 'Origins (background, heavily graded)',
    shareAlike: true,
  },
  {
    title: 'Axl Rose at Yarkon Park, Tel Aviv (May 1993)',
    author: 'אליבאבא (original uploader, Hebrew Wikipedia)',
    ...CC('by-sa', '3.0'),
    note: 'Released under the GFDL and relicensed to CC BY-SA 3.0.',
    source: 'https://commons.wikimedia.org/wiki/File:Axl_Rose_at_Yarkon_Park_in_Tel_Aviv,_Israel_--_May_1993.jpg',
    files: ['live-1993-tel-aviv'],
    used: 'Live',
    shareAlike: true,
  },
  {
    title: 'Axl & Slash, Soldier Field, Chicago (2 July 2016)',
    author: 'KiernanSanders',
    ...CC('by-sa', '2.0'),
    source: 'https://commons.wikimedia.org/wiki/File:AXL_%26_SLASH_(27434284284).jpg',
    files: ['live-2016-chicago'],
    used: 'Live',
    shareAlike: true,
  },
  {
    title: "Guns N' Roses, London Stadium (16 June 2017)",
    author: 'Raph_PH',
    ...CC('by', '2.0'),
    source: 'https://commons.wikimedia.org/wiki/File:GunsNRoses160617-61_(35271773841).jpg',
    files: ['live-2017-london'],
    used: 'Live',
  },
  {
    title: "Guns N' Roses at Glastonbury Festival, Pyramid Stage (24 June 2023)",
    author: 'Raph_PH',
    ...CC('by', '2.0'),
    source: 'https://commons.wikimedia.org/wiki/File:Glasto2023_(202_of_468)_(53008350752).jpg',
    files: ['live-2023-glastonbury'],
    used: 'Live',
  },
  {
    title: "Guns N' Roses at Ušće Park, Belgrade (18 July 2025)",
    author: 'AxeAdam20',
    licence: 'CC0 1.0 (public domain dedication)',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    source: 'https://commons.wikimedia.org/wiki/File:GNR_Belgrade_2025_01.jpg',
    files: ['live-2025-belgrade'],
    used: 'Live',
  },
];
