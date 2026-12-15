// Band member data. Ring order is the array order.
// Histories are drafted in our own words from public sources and need the captain's review
// before going live: status "draft-for-review". Members without a history show "Story coming soon".
//
// Line-up checked 2026-12-15 (sources in .firstmate/reports/slice.md and stories.md):
// current = Axl Rose, Slash, Duff McKagan, Dizzy Reed, Richard Fortus, Melissa Reese, Isaac Carpenter.
// Isaac Carpenter replaced Frank Ferrer on drums in March 2025. Melissa Reese stayed off the 2026 tour
// for personal reasons (band statement, 27 Mar 2026) but is still listed as a member.
// Song titles only, never lyrics.

const WIKI_BAND = { label: 'Wikipedia: Guns N\' Roses', url: 'https://en.wikipedia.org/wiki/Guns_N%27_Roses' };
const WIKI_MEMBERS = { label: 'Wikipedia: List of Guns N\' Roses members', url: 'https://en.wikipedia.org/wiki/List_of_Guns_N%27_Roses_members' };
const ROCKHALL = { label: 'Rock & Roll Hall of Fame: Guns N\' Roses (2012 inductees)', url: 'https://www.rockhall.com/inductees/guns-n-roses' };
const SINGLES_2025 = { label: 'Blabbermouth (4 Dec 2025): Guns N\' Roses release "Nothin\'" and "Atlas"', url: 'https://blabbermouth.net/news/guns-n-roses-release-two-new-singles-nothin-and-atlas' };
const TOUR_2026 = { label: 'Loudwire (27 Mar 2026): Guns N\' Roses 2026 line-up change', url: 'https://loudwire.com/guns-n-roses-2026-lineup-change/' };
const LINEUP_MAY_2026 = { label: '95.9 Kiss FM (2 May 2026): new touring line-up at the Florida opener', url: 'https://www.959kissfm.com/2026/05/02/guns-n-roses-debuts-new-touring-lineup-at-florida-opener/' };
const NITL = { label: 'Wikipedia: Not in This Lifetime... Tour', url: 'https://en.wikipedia.org/wiki/Not_in_This_Lifetime..._Tour' };
const APPETITE = { label: 'Wikipedia: Appetite for Destruction', url: 'https://en.wikipedia.org/wiki/Appetite_for_Destruction' };
const SWEET_CHILD = { label: 'Wikipedia: Sweet Child o\' Mine', url: 'https://en.wikipedia.org/wiki/Sweet_Child_o%27_Mine' };
const TROUBADOUR_2026 = { label: 'Stereogum (24 Mar 2026): Slash, Duff, Gilby Clarke and Steven Adler reunite in LA', url: 'https://stereogum.com/2493427/guns-n-roses-slash-duff-mckagan-gilby-clarke-steven-adler-reunite-in-la/news/' };
const CARPENTER_2025 = { label: 'Blabbermouth (20 Mar 2025): Guns N\' Roses announce new drummer Isaac Carpenter', url: 'https://blabbermouth.net/news/guns-n-roses-announces-new-drummer-isaac-carpenter' };

export const members = [
  {
    id: 'axl', name: 'Axl Rose', role: 'Lead vocals', years: '1985–present', era: ['classic', 'current'],
    look: ['Long red hair under a red bandana', 'White tee, black leather jacket, studded belt', 'A hand-held mic, always'],
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'A boy called Bill',
        body: [
          "Axl Rose was born William Bruce Rose Jr. on 6 February 1962 in Lafayette, Indiana. His parents separated when he was about two. His mother remarried, and he grew up as William Bailey, with his stepfather's surname, in a strict religious household. He sang in a Pentecostal church choir from the age of about five.",
          "At seventeen, going through family insurance papers, he found out about his birth father and his original name, and began calling himself W. Rose. At high school in Lafayette he played in a band with a friend named Jeffrey Isbell, who would later be known as Izzy Stradlin.",
        ],
      },
      {
        kicker: 'Before GN\'R',
        title: 'Hollywood Rose',
        body: [
          "In December 1982 he left Indiana for Los Angeles. Within months he was singing with a band called Rapidfire, and with Izzy he formed Hollywood Rose. That band recorded a demo in January 1984, which was finally released twenty years later as The Roots of Guns N' Roses. Slash and Steven Adler both passed through Hollywood Rose before it fell apart, and Rose also had a spell singing for L.A. Guns.",
        ],
      },
      {
        kicker: 'Joining',
        title: 'Two bands, one name',
        body: [
          "In March 1985 Rose and guitarist Tracii Guns merged Hollywood Rose and L.A. Guns into a new band and named it after both: Guns N' Roses. The founding line-up did not last. By June 1985 it had settled into the five who made the band famous: Rose, Slash, Izzy Stradlin, Duff McKagan and Steven Adler.",
          "In March 1986, just before the band signed with Geffen Records, he legally changed his name to W. Axl Rose.",
        ],
      },
      {
        kicker: 'The GN\'R years',
        title: 'The voice and the storm',
        body: [
          "Appetite for Destruction came out in July 1987. It sold slowly for a year, then reached number one in the US in August 1988 and has since sold more than 30 million copies worldwide. G N' R Lies followed that November. In September 1991 the band released Use Your Illusion I and II on the same day; they entered the US chart at numbers two and one.",
          "The tour that carried them ran from May 1991 to July 1993 and was known for turmoil as well as size. A concert near St. Louis in July 1991 ended in a riot, and the line-up kept changing: Adler had been fired in 1990, and Izzy left in November 1991. Through it all, Rose's voice and his restless stage presence stayed at the centre of the band.",
        ],
      },
      {
        kicker: 'Holding the name',
        title: 'The Chinese Democracy years',
        body: [
          "In 1995 Rose formally left the band's original partnership and set up a new one that kept the Guns N' Roses name, saying he wanted to save the band rather than take it. By August 1997 Slash and Duff McKagan had both gone, leaving him and keyboardist Dizzy Reed from the Illusion era.",
          "He brought a new Guns N' Roses back to the stage at Rock in Rio on 14 January 2001. The album he had been building for years, Chinese Democracy, finally arrived in November 2008. When the classic line-up was voted into the Rock and Roll Hall of Fame in 2012, he declined to attend, explaining his reasons in an open letter published three days before the ceremony.",
        ],
      },
      {
        kicker: 'Today',
        title: 'Reunited and still singing',
        body: [
          "In 2016 he and Slash, with Duff McKagan, reunited for the Not in This Lifetime... tour. It opened with a club show at the Troubadour in West Hollywood on 1 April 2016, ran until November 2019 and grossed about $584 million. That same spring he also stepped in as AC/DC's singer for the rest of their Rock or Bust world tour, after Brian Johnson stopped touring because of hearing problems.",
          "The band released two new songs, \"Perhaps\" and \"The General\", in 2023, and that summer headlined Glastonbury for the first time. Two more, \"Nothin'\" and \"Atlas\", followed in December 2025. On 28 March 2026 Guns N' Roses opened a new world tour in Monterrey, Mexico, with Rose still out front, four decades after the band began.",
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Axl Rose', url: 'https://en.wikipedia.org/wiki/Axl_Rose' },
      { label: 'Wikipedia: Izzy Stradlin', url: 'https://en.wikipedia.org/wiki/Izzy_Stradlin' },
      APPETITE, NITL, ROCKHALL, WIKI_BAND, SINGLES_2025, TOUR_2026,
    ],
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
          'Slash was born Saul Hudson on 23 July 1965 in Hampstead, London. His father, Anthony Hudson, was an English artist who designed album covers. His mother, Ola Hudson, was an American fashion designer whose clients came from the music world. He spent his first years in Stoke-on-Trent, then moved to Los Angeles at about five or six, where the family joined his mother.',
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
          'They played the clubs of the Sunset Strip relentlessly and built a reputation as one of the wildest live acts in town. In March 1986 they signed with Geffen Records.',
        ],
      },
      {
        kicker: 'The big years',
        title: 'Riffs heard round the world',
        body: [
          'Appetite for Destruction came out in July 1987. It was slow to take off, then unstoppable: it reached number one in the US in August 1988 and became one of the best-selling debut albums of all time. "Sweet Child o\' Mine", which grew out of a guitar exercise Slash was playing while warming up with Adler, gave the band its only US number one single in 1988.',
          'Use Your Illusion I and II followed together in September 1991 and debuted at numbers two and one on the US chart. The world tour around them ran for more than two years, from May 1991 to July 1993. Slash\'s tone, his low-slung guitar and the top hat became some of the most recognisable images in rock.',
        ],
      },
      {
        kicker: 'Leaving & returning',
        title: 'Snakepit, Velvet Revolver, home again',
        body: [
          'In 1994 he formed Slash\'s Snakepit, which released It\'s Five O\'Clock Somewhere in February 1995. In October 1996 he announced that he was no longer part of Guns N\' Roses. Snakepit released a second album, Ain\'t Life Grand, in 2000.',
          'In 2002 he co-founded Velvet Revolver with Duff McKagan, drummer Matt Sorum, guitarist Dave Kushner and singer Scott Weiland. Their albums Contraband (2004) and Libertad (2007) brought him back to arenas, and "Slither" won the Grammy for Best Hard Rock Performance in 2005. He published his autobiography in 2007 and released a star-studded solo album, Slash, in 2010. In 2012 he was inducted into the Rock and Roll Hall of Fame as a member of Guns N\' Roses.',
          'With Myles Kennedy and the Conspirators he recorded Apocalyptic Love (2012), World on Fire (2014), Living the Dream (2018) and 4 (2022). In 2016 he rejoined Guns N\' Roses for a reunion tour, Not in This Lifetime..., which ran until November 2019 and grossed about $584 million. When it ended, it ranked as the third-highest-grossing tour in the history of Billboard\'s Boxscore chart.',
        ],
      },
      {
        kicker: 'Today',
        title: 'Still out there',
        body: [
          'Slash is back in the band and still on the road. He played on the band\'s new singles "Nothin\'" and "Atlas" in December 2025 and on the 2026 world tour with the current line-up. In between he keeps his own projects going, among them Orgy of the Damned, an album of blues covers recorded with guest singers and released in May 2024.',
          'Four decades after joining a band in a West Hollywood rehearsal room, he is still the figure in the hat at stage left, playing it loud.',
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Slash (musician)', url: 'https://en.wikipedia.org/wiki/Slash_(musician)' },
      ROCKHALL, WIKI_MEMBERS, WIKI_BAND, APPETITE, SWEET_CHILD,
      { label: 'Wikipedia: Slither (song)', url: 'https://en.wikipedia.org/wiki/Slither_(song)' },
      NITL,
      { label: 'Wikipedia: Orgy of the Damned', url: 'https://en.wikipedia.org/wiki/Orgy_of_the_Damned' },
      SINGLES_2025, LINEUP_MAY_2026,
    ],
  },
  {
    id: 'izzy', name: 'Izzy Stradlin', role: 'Rhythm guitar', years: '1985–1991', era: ['classic'],
    look: ['Dark straight hair with a fringe', 'Round shades and a scarf', 'A hollow-body guitar'],
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'Lafayette, Indiana',
        body: [
          "Izzy Stradlin was born Jeffrey Dean Isbell on 8 April 1962 in Lafayette, Indiana. His parents divorced when he was eight. The biggest early musical influence in his life was his grandmother, who played drums in a swing jazz band.",
          "At high school he started a band with friends, one of them a singer called William Bailey, the future Axl Rose. They played cover songs in a garage. He graduated in 1980 and, ahead of his friend, headed west.",
        ],
      },
      {
        kicker: 'Before GN\'R',
        title: 'Club bands and Hollywood Rose',
        body: [
          "In Los Angeles he worked his way through a run of club bands, among them Naughty Women, The Atoms and Shire, and it was in Shire that he settled on rhythm guitar. In 1983 he and Axl formed Hollywood Rose. The band recorded a five-song demo in January 1984 but did not last, and its members drifted between the bands of the Hollywood scene.",
        ],
      },
      {
        kicker: 'Joining',
        title: 'A founder',
        body: [
          "In March 1985 he co-founded Guns N' Roses. Over the next three months the line-up shifted until it settled, by June, into Axl Rose, Slash, Izzy Stradlin, Duff McKagan and Steven Adler. From the start he was one of the band's main songwriters.",
        ],
      },
      {
        kicker: 'The GN\'R years',
        title: 'The songwriter who walked away',
        body: [
          "Stradlin wrote or co-wrote most of the songs on Appetite for Destruction, released in July 1987. G N' R Lies (1988) carried his song \"Patience\", and he co-wrote \"Don't Cry\" and \"You Could Be Mine\" for the Use Your Illusion albums of September 1991.",
          "By then he had stopped using drugs, and life in the band looked different to him sober. He later said that he did not like the complications that had become part of everyday life in Guns N' Roses, and that a new contract would have cut his share of the royalties. He quit on 7 November 1991, a few months into the Illusion tour.",
        ],
      },
      {
        kicker: 'After',
        title: 'His own pace',
        body: [
          "He formed Izzy Stradlin and the Ju Ju Hounds, whose self-titled album came out in October 1992. In May 1993 he briefly returned to Guns N' Roses for five shows in Europe and the Middle East, filling in for Gilby Clarke, who had broken his wrist. He then went back to the Ju Ju Hounds, played their last show in Tokyo that September, and stepped away from music for a while.",
          "Solo albums followed at his own pace: 117° in 1998, River in 2001, and later a run of records released mostly online, ending with Wave of Heat in 2010. He turned down a place in Velvet Revolver, saying he did not want life on the road. He did rejoin Axl Rose on stage as a guest, for shows in 2006 and again in 2012.",
        ],
      },
      {
        kicker: 'Today',
        title: 'Out of the spotlight',
        body: [
          "In April 2012 he was inducted into the Rock and Roll Hall of Fame with the classic line-up. He did not attend the ceremony. When the band reunited in 2016, he said he would have no part in it, and later explained that the disagreement was over how the money would be shared. In 2017 he played guitar on John Mellencamp's song \"Grandview\".",
          "Since then he has kept a very low profile. The 2025 and 2026 sources we checked report no new album, tour or public return, and he is not part of the current line-up.",
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Izzy Stradlin', url: 'https://en.wikipedia.org/wiki/Izzy_Stradlin' },
      { label: 'Wikipedia: Axl Rose', url: 'https://en.wikipedia.org/wiki/Axl_Rose' },
      ROCKHALL, WIKI_MEMBERS, SINGLES_2025, LINEUP_MAY_2026,
    ],
  },
  {
    id: 'duff', name: 'Duff McKagan', role: 'Bass', years: '1985–1997 · 2016–present', era: ['classic', 'current'],
    look: ['Spiky bleached hair', 'Black leather and a chain', 'A long-neck bass'],
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'Seattle punk',
        body: [
          "Duff McKagan was born Michael Andrew McKagan on 5 February 1964 in Seattle, Washington, the youngest of eight children. His brother Bruce taught him to play bass.",
          "Seattle's punk scene was his school. At fifteen he played bass in The Vains. He then played drums for The Fastbacks, appearing on their 1981 single, and for The Fartz, a band that grew into 10 Minute Warning, where he switched to guitar.",
        ],
      },
      {
        kicker: 'Before GN\'R',
        title: 'An ad in Los Angeles',
        body: [
          "In the autumn of 1984 he moved to Los Angeles with one of his brothers. He answered a musicians-wanted ad and met two teenagers, Slash and Steven Adler. The three formed a band called Road Crew, which never got far, but the friendship would matter.",
        ],
      },
      {
        kicker: 'Joining',
        title: 'The bass player',
        body: [
          "In March 1985 he joined the newly formed Guns N' Roses, replacing their first bass player, Ole Beich. Slash and Adler followed him into the band that spring. The classic five played their first show at the Troubadour in West Hollywood on 6 June 1985.",
        ],
      },
      {
        kicker: 'The GN\'R years',
        title: 'Big years, hard lessons',
        body: [
          "He played on Appetite for Destruction (1987), G N' R Lies (1988) and the two Use Your Illusion albums (1991), and toured the world with the band into 1993. That year he also released his first solo album, Believe in Me.",
          "Years of heavy drinking caught up with him. On 10 May 1994 he was taken to hospital with acute pancreatitis, and his doctors told him he would not survive if he kept drinking. He stopped, and it changed the course of his life. In August 1997 he resigned from Guns N' Roses, the last member of the Appetite line-up besides Axl Rose to leave.",
        ],
      },
      {
        kicker: 'After',
        title: 'Student, writer, Velvet Revolver',
        body: [
          "He led his own band, Loaded, and in 2000 enrolled at Seattle University's business school. Studies went on hold when Velvet Revolver took off: he co-founded the band in 2002 with Slash, Matt Sorum, Dave Kushner and singer Scott Weiland, and they released Contraband (2004) and Libertad (2007).",
          "He kept busy. He briefly joined Jane's Addiction in 2010, published his memoir It's So Easy (and Other Lies) in 2011 and a second book, How to Be a Man, in 2015, founded a wealth-management firm for musicians, and formed Walking Papers in 2012. On 14 October 2010 he joined Guns N' Roses on stage in London, his first show with the band since 1993, and in April 2012 he was inducted into the Rock and Roll Hall of Fame with the classic line-up.",
        ],
      },
      {
        kicker: 'Today',
        title: 'Back on bass',
        body: [
          "In 2016 he returned to Guns N' Roses for Coachella and the Not in This Lifetime... tour, and he has been the band's bass player ever since. Alongside the band he has made solo records: Tenderness in 2019 and Lighthouse in October 2023, with guest spots from Slash, Jerry Cantrell and Iggy Pop. In autumn 2024 he took Lighthouse on a fifteen-city solo tour of Europe.",
          "He plays on the band's December 2025 singles \"Nothin'\" and \"Atlas\" and on the 2026 world tour. In March 2026 he joined Slash, Steven Adler and Gilby Clarke at a benefit show at the Troubadour, the club where the classic five first played together.",
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Duff McKagan', url: 'https://en.wikipedia.org/wiki/Duff_McKagan' },
      { label: 'Wikipedia: Slash (musician)', url: 'https://en.wikipedia.org/wiki/Slash_(musician)' },
      { label: 'Louder (14 Jun 2023): Duff McKagan announces Lighthouse', url: 'https://www.loudersound.com/news/duff-mckagan-launches-solo-album-lighthouse' },
      { label: 'Blabbermouth (15 Apr 2024): Duff McKagan October 2024 European tour', url: 'https://blabbermouth.net/news/duff-mckagan-announces-october-2024-european-tour' },
      ROCKHALL, SINGLES_2025, LINEUP_MAY_2026, TROUBADOUR_2026,
    ],
  },
  {
    id: 'steven', name: 'Steven Adler', role: 'Drums', years: '1985–1990', era: ['classic'],
    look: ['A cloud of blond curls', 'The biggest grin in the band', 'Drumsticks in both hands'],
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'Cleveland to the Valley',
        body: [
          "Steven Adler was born Michael Coletti on 22 January 1965 in Cleveland, Ohio. After his father left, his mother moved the family to Los Angeles and renamed him Steven, and he took the surname of his stepfather, Adler. He grew up in the San Fernando Valley, and at thirteen went to live with his grandparents in Hollywood.",
        ],
      },
      {
        kicker: 'Before GN\'R',
        title: 'Two kids and a plan',
        body: [
          "At Bancroft Junior High he met another teenager called Saul Hudson, soon known as Slash, and the two decided to start a band. Adler had wanted to play guitar, but in high school he learned the drums instead.",
          "After a failed audition for the band London, he and Slash formed Road Crew, with a new bass player from Seattle named Duff McKagan. When Road Crew broke up, Adler spent a short time in Hollywood Rose, the band led by Axl Rose and Izzy Stradlin.",
        ],
      },
      {
        kicker: 'Joining',
        title: 'Completing the five',
        body: [
          "In June 1985 Adler joined Guns N' Roses, completing the classic line-up with Rose, Slash, Stradlin and McKagan. The band spent the next months playing the Hollywood clubs and in March 1986 signed with Geffen Records.",
        ],
      },
      {
        kicker: 'The GN\'R years',
        title: 'The swing behind Appetite',
        body: [
          "Appetite for Destruction, released in July 1987, is the sound of that line-up, with Adler's drums driving it. \"Sweet Child o' Mine\" began during a jam when he and Slash were warming up together. He also played on G N' R Lies, released in November 1988.",
          "His drug use grew worse as the band's fame did. In early 1990 he was briefly fired, then brought back after signing an agreement to stop. His last show with the band was Farm Aid IV on 7 April 1990, and on 11 July 1990 he was fired for good; Matt Sorum took over the drums. Adler later argued in court that the medication he was taking to get clean had affected his playing.",
        ],
      },
      {
        kicker: 'After',
        title: 'The long road back',
        body: [
          "In July 1991 he sued his former bandmates. The case was settled out of court in 1993, with a payment of $2.25 million and a 15% share of royalties for the music recorded while he was in the band.",
          "The years that followed were marked by addiction and many attempts at recovery, some of them public: he appeared on Celebrity Rehab with Dr. Drew in 2008 and 2011. Through it all he kept playing. He formed Adler's Appetite in 2003, played on Slash's 2010 solo album, published his memoir My Appetite for Destruction in 2010, and released Back from the Dead with his band Adler in 2012.",
          "In April 2012 he was inducted into the Rock and Roll Hall of Fame with Guns N' Roses, and called it an honour and a dream come true.",
        ],
      },
      {
        kicker: 'Today',
        title: 'Behind the kit again',
        body: [
          "On 6 July 2016, in Cincinnati, Adler joined Guns N' Roses on stage during the Not in This Lifetime... tour, his first appearance with the band since 1990. He sat in again at more shows that year, in Nashville, Los Angeles and Buenos Aires.",
          "In 2019 he started playing with a new band of his own, performing the songs he helped make famous. On 23 March 2026 he played \"It's So Easy\" with Slash, Duff McKagan and Gilby Clarke at a benefit show at the Troubadour in West Hollywood.",
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Steven Adler', url: 'https://en.wikipedia.org/wiki/Steven_Adler' },
      SWEET_CHILD, APPETITE, ROCKHALL, TROUBADOUR_2026,
    ],
  },
  {
    id: 'dizzy', name: 'Dizzy Reed', role: 'Keyboards', years: '1990–present', era: ['current'],
    look: ['A fedora over long dark hair', 'Wrap-around shades', 'A keyboard on an X stand'],
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'Organ lessons',
        body: [
          "Dizzy Reed was born Darren Arthur Reed on 18 June 1963 in Hinsdale, Illinois, and grew up in Colorado. His grandmother started teaching him the organ when he was small, and before he had finished elementary school he was already putting together little bands with friends.",
        ],
      },
      {
        kicker: 'Before GN\'R',
        title: 'The band next door',
        body: [
          "As a young man he moved to Los Angeles to make a go of music. He was a founding member of The Wild, a club band he stayed with for about five years.",
          "In 1985 The Wild rehearsed in a studio next to the one used by a new band called Guns N' Roses. Reed got to know the classic line-up there and kept in touch with them as they rose from the clubs to the arenas.",
        ],
      },
      {
        kicker: 'Joining',
        title: 'The call from Axl',
        body: [
          "In 1990 Axl Rose invited him to play on the two Use Your Illusion albums and to join the tour that would follow. Piano and keyboards run all through those records, and Reed has been on stage with the band ever since.",
        ],
      },
      {
        kicker: 'The GN\'R years',
        title: 'The one who stayed',
        body: [
          "He has played on every Guns N' Roses album since Use Your Illusion I. Through the 1990s, as Slash, Duff McKagan and the rest of the Illusion-era band left one by one, Reed stayed. Until 2016 he was the only member from that era, apart from Axl Rose, still in the band.",
          "He co-wrote several songs on Chinese Democracy (2008), among them the title track. In 2012 he was inducted into the Rock and Roll Hall of Fame as a member of Guns N' Roses, though he did not attend the ceremony. His signature is one of seven on the band's Hall of Fame plaque.",
          "Alongside the band he kept other projects going: Hookers & Blow, which he started in 2003 with guitarist Alex Grossi and in which he sings lead; the band Johnny Crash, on its 2008 album Unfinished Business; and a spell in The Dead Daisies, which he left in 2015 to focus on Guns N' Roses. Over the years he has also played on records by Motörhead, Mick Taylor, Doug Aldrich, Backyard Babies, Gilby Clarke and Duff McKagan.",
        ],
      },
      {
        kicker: 'Reunion',
        title: 'Old friends back',
        body: [
          "When Slash and Duff McKagan returned in 2016, Reed was there to welcome them back into a band he had never left. He played the whole Not in This Lifetime... tour, which ran until 2019. In February 2018 he released his first solo album, Rock 'N Roll Ain't Easy, on the label Golden Robot Records, after almost three decades of playing on other people's records.",
        ],
      },
      {
        kicker: 'Today',
        title: 'Still at the keys',
        body: [
          "He is the band's longest-serving member after Axl Rose. In August 2025 he released a second solo album, Rock 'N' Roll Chose Me, on the Pittsburgh label 50q Records. Asked about his long time in the band, he has said he feels Guns N' Roses is where he was meant to be.",
          "In the studio he plays on the band's recent singles, \"Perhaps\" and \"The General\" in 2023 and \"Nothin'\" and \"Atlas\" in December 2025. On stage he is part of the line-up on the 2026 world tour, more than thirty-five years after Axl Rose first asked him to join.",
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Dizzy Reed', url: 'https://en.wikipedia.org/wiki/Dizzy_Reed' },
      { label: 'Blabbermouth (27 Jun 2025): Dizzy Reed to release Rock \'N\' Roll Chose Me', url: 'https://blabbermouth.net/news/guns-n-roses-keyboardist-dizzy-reed-to-release-new-solo-album-rock-n-roll-chose-me-in-august' },
      ROCKHALL, SINGLES_2025, LINEUP_MAY_2026,
    ],
  },
  {
    id: 'fortus', name: 'Richard Fortus', role: 'Rhythm guitar', years: '2002–present', era: ['current'],
    look: ['Slicked-back dark hair', 'A sharp waistcoat', 'A white double-cut guitar'],
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'Violin first',
        body: [
          "Richard Fortus was born on 17 November 1966 in St. Louis, Missouri. He started on the violin at four and took up the drums a year later. He studied at the Conservatory of the Arts in St. Louis and at Southern Illinois University, and played in several St. Louis youth orchestras before rock took over.",
        ],
      },
      {
        kicker: 'Before GN\'R',
        title: 'Guitarist for hire',
        body: [
          "In 1984 he founded The Eyes, an alternative band from St. Louis. Signed to Atlantic Records, they became Pale Divine and released one album, Straight to Goodbye, in 1991, then toured the US opening for The Psychedelic Furs.",
          "That tour led somewhere. In 1992 he formed Love Spit Love with the Furs' singer Richard Butler and drummer Frank Ferrer. In the mid-1990s he also played New York clubs and festivals with the band Loup Garou, which led to their 1996 album Ten Wines from Job's Vineyard.",
          "When The Psychedelic Furs re-formed in 2000, he joined as their second guitarist and played on their live album Beautiful Chaos: Greatest Hits Live (2001). Love Spit Love then went on indefinite hiatus. He toured with the electronic musician BT that same year, and over the years recorded or played live with artists including Rihanna, NSYNC, Nena and Ben Folds.",
        ],
      },
      {
        kicker: 'Joining',
        title: 'Second time lucky',
        body: [
          "His first try for Guns N' Roses came in 1999, when he auditioned to replace guitarist Robin Finck; the job went to Buckethead. In May 2002, while touring Europe with Enrique Iglesias, he got a call from the band's bass player, Tommy Stinson, asking him to audition again. He joined officially in July 2002. By then, of the band that had made Use Your Illusion, only Axl Rose and Dizzy Reed remained.",
        ],
      },
      {
        kicker: 'The GN\'R years',
        title: 'Through every era since',
        body: [
          "Fortus recorded guitar parts for Chinese Democracy, released in 2008, and toured with the band through the years that followed. He also played outside the band: with X Japan at the Tokyo Dome in 2008, and again with them in 2018, including at Coachella; a brief spell as lead guitarist of Thin Lizzy in 2011; and several years with The Dead Daisies, who made two albums with him before he left to focus on Guns N' Roses. In September 2015 he was badly hurt in a motorcycle accident.",
          "When Slash and Duff McKagan returned in 2016, Fortus stayed, playing rhythm guitar beside Slash on the Not in This Lifetime... tour, from its first show at the Troubadour in April 2016 to its last in November 2019. He joined the band after the classic era, so he was not among the members inducted into the Rock and Roll Hall of Fame in 2012.",
        ],
      },
      {
        kicker: 'Today',
        title: 'Over twenty years in',
        body: [
          "Fortus is now the band's longest-serving member after Axl Rose and Dizzy Reed. He plays on the singles the band has released since 2023, including \"Nothin'\" and \"Atlas\" in December 2025, and is part of the line-up on the 2026 world tour.",
          "One thread runs right through his story: Frank Ferrer, his drummer in Love Spit Love in the 1990s, later joined Guns N' Roses too and was the band's drummer from 2006 until 2025.",
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Richard Fortus', url: 'https://en.wikipedia.org/wiki/Richard_Fortus' },
      ROCKHALL, WIKI_MEMBERS, SINGLES_2025, LINEUP_MAY_2026, CARPENTER_2025,
    ],
  },
  {
    id: 'reese', name: 'Melissa Reese', role: 'Keyboards & synths', years: '2016–present', era: ['current'],
    look: ['Long dark hair with a red streak', 'Headphones round the neck', 'A synth on a stand'],
    note: 'Sat out the 2026 tour for personal reasons.',
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'Seattle',
        body: [
          "Melissa Reese grew up in Seattle, Washington; published sources disagree on her year of birth. She began singing and playing the piano at four and was writing her own music on the piano by twelve. At thirteen her talent was spotted by the songwriter Tom Whitlock. At Roosevelt High School she sang in the vocal jazz ensemble and won an outstanding soloist award at the Lionel Hampton Jazz Festival.",
          "By seventeen she had learned the studio software that would become an instrument in its own right for her. In her early twenties she moved to Los Angeles to study music full time.",
        ],
      },
      {
        kicker: 'Before GN\'R',
        title: 'Scoring games',
        body: [
          "In Los Angeles she formed a composing partnership with the drummer Bryan \"Brain\" Mantia, who had himself played drums for Guns N' Roses. Working as Brain and Melissa, they wrote music for video games including Infamous 2, which earned them a nomination from the Academy of Interactive Arts and Sciences for original music, as well as ModNation Racers, Twisted Metal and Infamous: Second Son. In 2010 the pair released two albums with the guitarist Buckethead, Kind Regards and Best Regards.",
          "She also made music under her own name. In 2007 she released an EP, Lissa, with Mantia among the players, and in 2010 her theme for ModNation Racers came out on the game's soundtrack.",
        ],
      },
      {
        kicker: 'Joining',
        title: 'The first woman in the band',
        body: [
          "In March 2016, on the recommendation of Mantia, with whom she had worked on many projects, she joined Guns N' Roses as its second keyboard player, alongside Dizzy Reed, replacing Chris Pitman. She was the band's first female member. Her first show was the first show of the reunion tour, at the Troubadour in West Hollywood on 1 April 2016.",
        ],
      },
      {
        kicker: 'The GN\'R years',
        title: 'Keys and synths',
        body: [
          "She played the whole Not in This Lifetime... tour, which ran until 2019, and has toured with the band since. Her first recordings with the band were the 2021 songs \"Absurd\" and \"Hard Skool\". In a 2020 interview she made clear she saw herself as a full member of the band, and described her bandmates as protective, like family or big brothers. She is credited as a member on the December 2025 singles \"Nothin'\" and \"Atlas\".",
        ],
      },
      {
        kicker: 'Today',
        title: '2026: what the sources say',
        body: [
          "On 27 March 2026, the day before the 2026 world tour opened in Monterrey, Mexico, the band announced that Reese would not join the tour \"due to unforeseen personal reasons\" and added that they hoped fans would understand. Coverage at the time (Blabbermouth and Loudwire, both 27 March 2026) named no replacement and gave no further reason. The tour went on through South America and Europe, with US shows from 30 April and a North American stadium run from 23 July.",
          "A radio report from 2 May 2026 still listed her in the band's current line-up, and the Wikipedia article on her, as last edited in September 2026, still describes her as a current member. We found no later statement from Reese or the band about her return, and the coverage we read did not say whether her absence covered every date of the year. We have not guessed beyond what these sources say.",
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Melissa Reese', url: 'https://en.wikipedia.org/wiki/Melissa_Reese' },
      { label: 'Blabbermouth (27 Mar 2026): Melissa Reese to sit out tour', url: 'https://blabbermouth.net/news/guns-n-roses-keyboardist-melissa-reese-to-sit-out-tour-due-to-unforeseen-personal-reasons' },
      TOUR_2026, LINEUP_MAY_2026, SINGLES_2025,
    ],
  },
  {
    id: 'carpenter', name: 'Isaac Carpenter', role: 'Drums', years: '2025–present', era: ['current'],
    look: ['Short dark hair and a beard', 'A plain black tee', 'Drumsticks in both hands'],
    status: 'draft-for-review',
    chapters: [
      {
        kicker: 'Early life',
        title: 'Tri-Cities, Washington',
        body: [
          "Isaac Carpenter was born Isaac Heath Carpenter on 29 August 1979 in the Tri-Cities area of Washington state. In 1995, still at high school, he and three friends, Davey Ingersoll, Mark Watrous and Shane Middleton, formed a hard rock band. It started life as a Guns N' Roses cover band called .22s and Tulips before becoming Loudermilk and writing its own songs.",
        ],
      },
      {
        kicker: 'Before GN\'R',
        title: 'Twenty years of drumming',
        body: [
          "Loudermilk released an independent album in 1998 and signed to Rick Rubin's label American. When American dropped them, DreamWorks picked them up and released The Red Record in 2002. Renamed Gosling, the band released an EP in 2004 and the album Here Is... in 2006, and their cover of David Bowie's \"Cat People (Putting Out Fire)\" appeared on the soundtrack of the film Underworld: Evolution.",
          "After that Carpenter worked widely as a drummer for other artists. He played on The Exies' 2007 album A Modern Way of Living with the Truth and toured with them for a month. In September 2009 he joined Duff McKagan's band Loaded, first as a fill-in for a UK tour; the drummer he replaced announced that the band had hired \"the great Isaac Carpenter\". In September 2010 he joined Adam Lambert's Glam Nation tour and played with Lambert until 2012.",
          "In 2014 he began touring with AWOLNATION, the start of about a decade with the band, and he played drums on their 2015 album Run. He has also worked with A Perfect Circle, Ours and Black Lab, done session work for film and television, and in 2024 co-founded The Barbarians of California with AWOLNATION's Aaron Bruno and Zach Irons.",
        ],
      },
      {
        kicker: 'Joining',
        title: 'The new drummer',
        body: [
          "In March 2025 Guns N' Roses announced that they had parted ways with Frank Ferrer, their drummer since 2006. On 20 March 2025 they named Carpenter as his replacement, reuniting him with his old Loaded bandmate, Duff McKagan. The band's announcement said he would play their 2025 tour of Asia, the Middle East and Europe.",
        ],
      },
      {
        kicker: 'The GN\'R years',
        title: 'First tour',
        body: [
          "There was little time to settle in. His first tour with the band, titled Because What You Want & What You Get Are Two Completely Different Things, opened on 1 May 2025 in South Korea and moved through the Middle East and Europe before ending in Germany on 31 July. The show in South Korea, at Incheon, was the band's first concert with him on drums, and it gave fans their first look at a line-up that now included two members of the old Loaded band.",
        ],
      },
      {
        kicker: 'Today',
        title: 'On the 2026 tour',
        body: [
          "Carpenter is credited as the band's drummer on the December 2025 singles \"Nothin'\" and \"Atlas\". He is behind the kit for the 2026 world tour, which opened in Monterrey, Mexico, on 28 March 2026 and went on through South America and Europe before a North American stadium run from 23 July. He was named in the band's touring line-up for its first US shows of the year, in Florida at the start of May.",
          "Having started out playing Guns N' Roses songs in a high-school cover band, he now plays them on stage with Axl Rose, Slash and Duff McKagan.",
        ],
      },
    ],
    sources: [
      { label: 'Wikipedia: Isaac Carpenter (drummer)', url: 'https://en.wikipedia.org/wiki/Isaac_Carpenter_(drummer)' },
      CARPENTER_2025, SINGLES_2025, TOUR_2026, LINEUP_MAY_2026,
    ],
  },
];

export const byId = Object.fromEntries(members.map((m) => [m.id, m]));
