// Band member data. Ring order is the array order.
// Histories are drafted in our own words from public sources and need the captain's review
// before going live: status "draft-for-review". Members without a history show "Story coming soon".
//
// Line-up checked 2026-12-15 (sources in .firstmate/reports/slice.md):
// current = Axl Rose, Slash, Duff McKagan, Dizzy Reed, Richard Fortus, Melissa Reese, Isaac Carpenter.
// Isaac Carpenter replaced Frank Ferrer on drums in March 2025. Melissa Reese stayed off the 2026 tour
// for personal reasons but is still listed as a member.

export const members = [
  {
    id: 'axl', name: 'Axl Rose', role: 'Lead vocals', years: '1985–present', era: ['classic', 'current'],
    look: ['Long red hair under a red bandana', 'White tee, black leather jacket, studded belt', 'A hand-held mic, always'],
  },
  {
    id: 'slash', name: 'Slash', role: 'Lead guitar', years: '1985–1996 · 2016–present', era: ['classic', 'current'],
    look: ['Black top hat over a wall of curls', 'Aviator shades, black leather', 'A cherry single-cut guitar slung low'],
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'London to Los Angeles',
        body: [
          'Slash was born Saul Hudson on 23 July 1965 in Hampstead, London. His father, Anthony Hudson, was an English artist who designed album covers. His mother, Ola Hudson, was an American fashion designer whose clients came from the music world. He spent his first years in Stoke-on-Trent, then moved to Los Angeles with his father as a small boy, where the family joined his mother.',
          'He grew up around musicians and artists. The nickname came early: the actor Seymour Cassel, a family friend, called him "Slash" because the boy never stopped rushing from one thing to the next. He raced BMX bikes as a teenager, and that might have been the whole story.',
        ],
      },
      {
        kicker: 'Learning the trade',
        title: 'Twelve hours a day',
        body: [
          'Around 1979 he and his school friend Steven Adler planned a band. Adler had already claimed the guitar, so Slash signed up for bass lessons at the Fairfax Music School. At the first lesson he heard his teacher, Robert Wolin, play a rock riff on guitar and switched instruments on the spot. He started on an old flamenco guitar his grandmother had given him.',
          'He gave up racing and practised for up to twelve hours a day. His first bands, Tidus Sloan and then Road Crew with Adler, came and went. A bass player named Duff McKagan answered one of Road Crew\'s ads. He also played in Hollywood Rose, the band that brought him into the orbit of a singer called Axl Rose.',
        ],
      },
      {
        kicker: 'Joining',
        title: 'The fifth piece',
        body: [
          'In 1985 Axl Rose and Izzy Stradlin asked Slash to join their new band, Guns N\' Roses, alongside McKagan and Adler. The line-up that had started the band only months earlier was almost entirely replaced, and the classic five were in place.',
          'They played the clubs of the Sunset Strip relentlessly and built a reputation as the most dangerous live act in town. In March 1986 they signed with Geffen Records.',
        ],
      },
      {
        kicker: 'The big years',
        title: 'Riffs heard round the world',
        body: [
          'Appetite for Destruction came out in July 1987. It was slow to take off, then unstoppable. It became one of the best-selling debut albums of all time, and "Sweet Child o\' Mine", built on a guitar figure Slash had been playing as a warm-up exercise, gave the band its only US number one in 1988.',
          'Use Your Illusion I and II followed together in September 1991 and debuted at numbers two and one on the US chart. The world tour around them ran for about two and a half years, from 1991 into July 1993. Slash\'s tone, his low-slung guitar and the top hat became some of the most recognisable images in rock.',
        ],
      },
      {
        kicker: 'Leaving & returning',
        title: 'Snakepit, Velvet Revolver, home again',
        body: [
          'In 1994 he formed Slash\'s Snakepit, which released It\'s Five O\'Clock Somewhere in 1995. In October 1996 he announced that he had left Guns N\' Roses. Snakepit released a second album, Ain\'t Life Grand, in 2000.',
          'In 2002 he co-founded Velvet Revolver with Duff McKagan, drummer Matt Sorum, guitarist Dave Kushner and singer Scott Weiland. Their albums Contraband (2004) and Libertad (2007) brought him back to arenas, and the band won a Grammy for the song "Slither". He published his autobiography in 2007 and released a star-studded solo album, Slash, in 2010. In 2012 he was inducted into the Rock and Roll Hall of Fame as a member of Guns N\' Roses.',
          'With Myles Kennedy and the Conspirators he recorded Apocalyptic Love (2012), World on Fire (2014), Living the Dream (2018) and 4 (2022). In 2016 he rejoined Guns N\' Roses for a reunion tour, Not in This Lifetime..., which ran until 2019 and became one of the highest-grossing tours ever.',
        ],
      },
      {
        kicker: 'Today',
        title: 'Still out there',
        body: [
          'Slash is back in the band and still on the road. He toured the world with Guns N\' Roses through the 2020s, including the 2026 tour with the current line-up. In between he keeps his own projects going, among them Orgy of the Damned, a 2024 album of blues songs recorded with guest singers.',
          'Four decades after joining a band in a West Hollywood rehearsal room, he is still the figure in the hat at stage left, playing it loud.',
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Slash (musician)', url: 'https://en.wikipedia.org/wiki/Slash_(musician)' },
      { label: 'Rock & Roll Hall of Fame: Guns N\' Roses (2012 inductees)', url: 'https://www.rockhall.com/inductees/guns-n-roses' },
      { label: 'Wikipedia: List of Guns N\' Roses members', url: 'https://en.wikipedia.org/wiki/List_of_Guns_N%27_Roses_members' },
      { label: 'Wikipedia: Guns N\' Roses', url: 'https://en.wikipedia.org/wiki/Guns_N%27_Roses' },
    ],
  },
  {
    id: 'izzy', name: 'Izzy Stradlin', role: 'Rhythm guitar', years: '1985–1991', era: ['classic'],
    look: ['Dark straight hair with a fringe', 'Round shades and a scarf', 'A hollow-body guitar'],
  },
  {
    id: 'duff', name: 'Duff McKagan', role: 'Bass', years: '1985–1997 · 2016–present', era: ['classic', 'current'],
    look: ['Spiky bleached hair', 'Black leather and a chain', 'A long-neck bass'],
  },
  {
    id: 'steven', name: 'Steven Adler', role: 'Drums', years: '1985–1990', era: ['classic'],
    look: ['A cloud of blond curls', 'The biggest grin in the band', 'Drumsticks in both hands'],
  },
  {
    id: 'dizzy', name: 'Dizzy Reed', role: 'Keyboards', years: '1990–present', era: ['current'],
    look: ['A fedora over long dark hair', 'Wrap-around shades', 'A keyboard on an X stand'],
  },
  {
    id: 'fortus', name: 'Richard Fortus', role: 'Rhythm guitar', years: '2002–present', era: ['current'],
    look: ['Slicked-back dark hair', 'A sharp waistcoat', 'A white double-cut guitar'],
  },
  {
    id: 'reese', name: 'Melissa Reese', role: 'Keyboards & synths', years: '2016–present', era: ['current'],
    look: ['Long dark hair with a red streak', 'Headphones round the neck', 'A synth on a stand'],
    note: 'Sat out the 2026 tour for personal reasons.',
  },
  {
    id: 'carpenter', name: 'Isaac Carpenter', role: 'Drums', years: '2025–present', era: ['current'],
    look: ['Short dark hair and a beard', 'A plain black tee', 'Drumsticks in both hands'],
  },
];

export const byId = Object.fromEntries(members.map((m) => [m.id, m]));
