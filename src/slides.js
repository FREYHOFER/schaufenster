// Aktualisiert am 23.12.2026: 1 Buch pro Folie, echte Klappentext-Auszüge, Diogenes-Sprüche, neue Keller-/Buchclub-Folie.
export const slideDurationMs = 20000;

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';
const SHOP_BASE_URL = 'https://schnelsener-buechereck.buchhandlung.de/shop';

const pickupAvailability = {
  label: 'Abholung im Laden',
  detail: 'Lieferbarkeit und Abholtermin im Shop prüfen'
};

function orderDetails(isbn, availability = pickupAvailability) {
  return {
    isbn,
    shopUrl: `${SHOP_BASE_URL}/articleByEan/${isbn}`,
    availability
  };
}

function posterSlide({
  title,
  author = '',
  note = 'Schnelsener Büchereck – die Eckbuchhandlung um die Ecke.',
  palette = ['#7cc7c2', '#ef9f8f'],
  durationMs = 18000
}) {
  return {
    type: 'poster',
    theme: 'poster',
    eyebrow: 'Schaufenster-Spruch',
    kicker: '',
    title,
    author,
    audience: '',
    focus: '',
    note,
    palette,
    symbol: 'D',
    durationMs
  };
}

function topicBook({ eyebrow = '', title, author, isbn, focus = '', availability }) {
  const coverSrc = `${BASE}media/covers/${isbn}.jpg`;

  return {
    eyebrow,
    title,
    author,
    focus,
    ...orderDetails(isbn, availability),
    media: {
      kind: 'image',
      src: coverSrc,
      coverSrc,
      alt: `Buchcover von ${title}`
    }
  };
}

function singleBookSlides({
  eyebrow,
  title,
  palette,
  symbol,
  books,
  durationMs = 20000
}) {
  const total = books.length;

  return books.map((book, index) => ({
    type: 'collection',
    eyebrow: total > 1 ? `${eyebrow} · ${index + 1}/${total}` : eyebrow,
    kicker: '',
    title,
    author: title,
    audience: '',
    focus: '',
    note: '',
    palette,
    symbol,
    durationMs,
    media: {
      kind: 'collection',
      items: [
        {
          title: book.title,
          author: book.author,
          label: book.eyebrow,
          focus: book.focus || '',
          isbn: book.isbn,
          shopUrl: book.shopUrl,
          availability: book.availability,
          src: book.media.coverSrc,
          alt: book.media.alt
        }
      ]
    }
  }));
}

const diogenesAmazonasSlide = posterSlide({
  title: 'Sie müssen nicht zum Amazonas reisen, wenn es Bücher bei Ihnen um die Ecke gibt.',
  author: 'Diogenes',
  palette: ['#69b9c5', '#f19b76']
});

const diogenesLooksSlide = posterSlide({
  title: 'Wer liest, sieht besser aus.',
  author: 'Diogenes',
  palette: ['#e4a85d', '#748ab8']
});

const diogenesOfflineSlide = posterSlide({
  title: 'Sie sind nicht online. Loslassen.',
  author: 'Diogenes',
  palette: ['#7cc7c2', '#e8a27c']
});

const diogenesKidsSlide = posterSlide({
  title: 'Verbieten Sie den Kindern das Lesen. Vielleicht hilft’s.',
  author: 'Diogenes',
  palette: ['#b99bd5', '#e7c95c']
});

const newYearSlides = singleBookSlides({
  eyebrow: 'Neujahr',
  title: 'Neujahr',
  palette: ['#f2c86b', '#4d8da6'],
  symbol: '★',
  durationMs: 21000,
  books: [
    topicBook({
      title: 'Die 1%-Methode',
      author: 'James Clear',
      isbn: '9783442178582',
      focus: 'Praktische Strategien, mit denen man jeden Tag ein kleines Stück besser wird bei dem, was man sich vornimmt.'
    }),
    topicBook({
      eyebrow: 'Jubiläumsausgabe',
      title: 'Das Café am Rande der Welt',
      author: 'John Strelecky',
      isbn: '9783423285827',
      focus: 'Ein kleines Café mitten im Nirgendwo wird zum Wendepunkt im Leben von John – auf der Speisekarte stehen drei Fragen über das Leben.'
    }),
    topicBook({
      eyebrow: 'Neu 2026',
      title: 'Gesunder Erfolg ist planbar',
      author: 'Nina Psenicka',
      isbn: '9783527512829',
      focus: 'Als Oberärztin funktioniert Clara Tag für Tag – doch eine zufällige Begegnung stellt die Frage: Was, wenn Erfolg Klarheit statt Anstrengung braucht?'
    }),
    topicBook({
      title: 'Zeit für Fragen im Café am Rande der Welt',
      author: 'John Strelecky',
      isbn: '9783423352765',
      focus: 'John Strelecky beantwortet die großen Fragen seiner Leserinnen und Leser – von Mut und Bestimmung bis zum Sinn des Lebens.'
    })
  ]
});

const currentAffairsSlides = singleBookSlides({
  eyebrow: 'Aktuell',
  title: 'Aktuell',
  palette: ['#efc654', '#d85f72'],
  symbol: '!',
  durationMs: 21000,
  books: [
    topicBook({
      eyebrow: 'Deutscher Buchpreis 2026',
      title: 'Die Lücken',
      author: 'Shida Bazyar',
      isbn: '9783462005011',
      focus: 'Heimesbach im Hunsrück: neunzig Jahre deutsche Geschichte, die sich in Mauern und Biografien eingenistet haben.'
    }),
    topicBook({
      title: 'Afrika',
      author: 'Daniel Kehlmann',
      isbn: '9783498003883',
      focus: 'Winter 1884: Auf Einladung Bismarcks beraten die Großmächte über Afrika – während der österreichische Gesandte ganz eigene Probleme hat.'
    }),
    topicBook({
      title: 'Broder',
      author: 'Dörte Hansen',
      isbn: '9783328604556',
      focus: 'Broder Bahnsen wollte nie etwas anderes als Bauer werden. Doch den Hof bekommt sein Zwillingsbruder Henning.'
    }),
    topicBook({
      title: 'Der Nachtzug',
      author: 'Sebastian Fitzek',
      isbn: '9783426281765',
      focus: 'Im luxuriösesten Nachtzug der Welt lockt eine Mörderin den Strafverteidiger Adrian Corvin in ein teuflisches Angebot um seinen entführten Sohn.'
    }),
    topicBook({
      title: 'Pony Show',
      author: 'Juli Zeh',
      isbn: '9783630878652',
      focus: 'Eine prominente Verlegerin unter Mordverdacht, ein spektakulärer Schwurgerichtsprozess und die Frage: Wie verhandelbar ist die Wahrheit?'
    })
  ]
});

const politicsSlides = singleBookSlides({
  eyebrow: 'Sachbuch',
  title: 'Sachbuch',
  palette: ['#d9bc6f', '#294b5c'],
  symbol: 'P',
  durationMs: 20000,
  books: [
    topicBook({
      title: 'Mein richtiges Leben',
      author: 'Joachim Sauer',
      isbn: '9783103977103',
      focus: 'Joachim Sauer erzählt erstmals persönlich von seinem halben Leben in der DDR, seiner Forscherkarriere und der deutschen Einheit.'
    }),
    topicBook({
      title: 'Was würde Helmut Schmidt dazu sagen?',
      author: 'Maischberger, Steinbrück, Karlauf & di Lorenzo',
      isbn: '9783827016003',
      focus: 'Vier Wegbegleiter diskutieren, wie Helmut Schmidt heute auf Russland, die USA, Nato und Demokratie blicken würde – ergänzt um Originalzitate.'
    }),
    topicBook({
      title: 'Die Träume, die wir hatten',
      author: 'Christiane Hoffmann',
      isbn: '9783406840050',
      focus: 'Ende der achtziger Jahre studieren junge Frauen Russisch und reisen durch die Sowjetunion. Jahrzehnte später nimmt sich eine von ihnen das Leben.'
    })
  ]
});

const kitchenSlides = singleBookSlides({
  eyebrow: 'Kochen & Backen',
  title: 'Kochen & Backen',
  palette: ['#8fc69f', '#d98a5f'],
  symbol: '♨',
  durationMs: 20000,
  books: [
    topicBook({
      eyebrow: 'Vegan',
      title: 'Rosa kocht grün',
      author: 'Rosa Roderigo',
      isbn: '9783758904431',
      focus: 'Über 80 unkomplizierte vegane Wohlfühlrezepte – von knackigen Salaten bis zu wärmenden Ofengerichten.'
    }),
    topicBook({
      title: 'Einfach geil Backen',
      author: 'Axel Schmitt',
      isbn: '9783833899256',
      focus: 'Von indischem Naan bis italienischer Focaccia: unkomplizierte Brotrezepte ohne endlose Zutatenlisten.'
    }),
    topicBook({
      title: 'Sallys Backen mit Kindern',
      author: 'Saliha Özcan',
      isbn: '9783833898563',
      focus: 'Teig rühren, Plätzchen ausstechen, Muffins backen – einfache Rezepte mit wenig Zutaten zum gemeinsamen Ausprobieren.'
    })
  ]
});

const mangaAndYaSlides = singleBookSlides({
  eyebrow: 'Manga & Jugend',
  title: 'Manga & Jugend',
  palette: ['#f4c94c', '#4e7fac'],
  symbol: '漫',
  durationMs: 20000,
  books: [
    topicBook({
      eyebrow: 'Manga',
      title: 'One Piece 113',
      author: 'Eiichiro Oda',
      isbn: '9783551805225',
      focus: 'Auf Elban, der Insel der Riesen, hat der Ritterorden der Götter Kinder als Geiseln genommen. Was werden Ruffy und seine Crew tun?'
    }),
    topicBook({
      eyebrow: 'Manga',
      title: 'Sakamoto Days 24',
      author: 'Yuto Suzuki',
      isbn: '9783551809902',
      focus: 'In Japan bricht Chaos aus, und Sakamoto und seine Freunde setzen alles daran, die Ordnung des Alltags wiederherzustellen.'
    }),
    topicBook({
      eyebrow: 'Romantasy',
      title: 'Throne of Ice and Blood',
      author: 'Marion Blackwood',
      isbn: '9783736327993',
      focus: 'Nach dem tödlichen Turnier der Drachenwandler gerät Selena im Palast zwischen ihre Bindung zu Draven und einen aufziehenden Widerstand.'
    }),
    topicBook({
      eyebrow: 'Jugendroman',
      title: 'So leicht kommen wir nicht davon',
      author: 'Dorit Linke',
      isbn: '9783401608532',
      focus: 'Nach ihrer Flucht in die BRD fällt die Mauer – Hanna kehrt zurück in die DDR und steht zwischen Vergangenheit und neuem Anfang.'
    })
  ]
});

const childrenSlides = singleBookSlides({
  eyebrow: 'Kinder',
  title: 'Kinder',
  palette: ['#82c5b5', '#e58572'],
  symbol: '♡',
  durationMs: 20000,
  books: [
    topicBook({
      eyebrow: 'ab 10',
      title: 'Ein Mädchen namens Willow 6: Zwischenzeit',
      author: 'Sabine Bohlmann',
      isbn: '9783522509718',
      focus: 'Willow entdeckt eine zerbrochene Geige im Wald – gemeinsam mit ihren Freundinnen geht sie auf eine Reise durch die Zeit, um Arthur zu retten.'
    }),
    topicBook({
      eyebrow: 'ab 12',
      title: 'Das verfluchte Gold von Hell Gate',
      author: 'Davide Morosinotto',
      isbn: '9783522204101',
      focus: 'New York, 1927: Ein Toter unter der Eisenbahnbrücke, eine geheimnisvolle Zeichnung und die Spur zu siebzig Truhen voller Gold.'
    }),
    topicBook({
      eyebrow: 'ab 6',
      title: 'Voll DADA',
      author: 'Florence Dailleux',
      isbn: '9783948743635',
      focus: 'Ein Klapp-Bilderbuch als Metamorphosen-Lege-Spiel: Seiten umklappen und immer neue Figuren und Sätze zusammenmixen.'
    })
  ]
});

const cellarSlide = {
  type: 'community',
  eyebrow: 'Unser Keller',
  kicker: '',
  title: 'Buchclub & Raum',
  author: 'Unten ist Platz für mehr.',
  audience: '',
  focus: '',
  note: 'Anmeldung und Fragen direkt im Laden oder auf Instagram @schnelsener_buechereck.',
  palette: ['#1b1812', '#0b0e14'],
  symbol: '↘',
  durationMs: 24000,
  communityItems: [
    {
      heading: 'Schnelsen Buchclub',
      text: 'Jeden 1. Mittwoch im Monat · gemeinsam Bücher von und über starke Frauen lesen.'
    },
    {
      heading: 'Neuen Buchclub starten?',
      text: 'Ihr habt Lust auf eine eigene Leserunde? Meldet euch bei uns im Laden.'
    },
    {
      heading: 'Bandraum & ruhige Events',
      text: 'Unser Keller kann auch als Proberaum oder für ruhige Abende genutzt werden.'
    }
  ],
  nextEvent: {
    eyebrow: 'Nächster Termin',
    day: '13. JAN',
    meta: '2027 · 19:00–21:30 Uhr',
    title: 'Schnelsen Buchclub',
    topic: 'Thema: Starke Frauen',
    place: 'Glißmannweg 7 · Hamburg-Schnelsen'
  }
};

export const slides = [
  diogenesAmazonasSlide,
  ...newYearSlides,
  diogenesLooksSlide,
  ...currentAffairsSlides,
  ...politicsSlides,
  diogenesOfflineSlide,
  ...kitchenSlides,
  ...mangaAndYaSlides,
  diogenesKidsSlide,
  ...childrenSlides,
  cellarSlide
];
