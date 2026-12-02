/* ---------- Everything you edit lives in this file ---------- */

// true: pages turn like the pages of a book. false: they slide sideways as before.
export const PAGE_TURN = true;

// true shows dashed "Draft only" reminders wherever a page is still missing its words.
export const DRAFT = false;

// Cover. The line under her name, in two parts.
export const COVER = { lead: "From A to Z", line: "A story of our family" };

// Reunion date for the countdown on the Z page, as "YYYY-MM-DD". null hides the countdown.
export const REUNION: string | null = "2026-12-19";
// The last line of the book, under the countdown.
export const SIGNOFF = "From A to Z, I love you";

// S page. youtube is the video id (the part after "v=" in the link).
// start: how many seconds in the song should begin.
// parts: play only these stretches, in order, with a short fade between them.
//   { from: 0, to: 20 } plays 0:00 to 0:20. Leave "to" off to play to the end.
// file: your own recording of the song in public/media/, as "media/song-name.mp3" (or .m4a).
//   With a file the song plays straight from the book: no YouTube, so never an ad.
//   Without one it plays from YouTube, which sometimes puts an ad first.
//   start and parts work the same either way, counted from the start of the file.
export interface Song {
  title: string; artist: string; note: string; youtube: string;
  file?: string;
  start?: number;
  parts?: { from: number; to?: number }[];
}
export const SONGS: Song[] = [
  { title: "Dearly Beloved", artist: "Yoko Shimomura · Kingdom Hearts", note: "Our first dance", youtube: "MU4OhuoKNJc" },
  {
    title: "Young and Beautiful", artist: "Lana Del Rey", note: "Playing when I proposed", youtube: "o_1aF54DO60",
    parts: [{ from: 49, to: 82 }], // the chorus, starting where Justin wants it to come in
  },
  {
    title: "The Weight", artist: "Dustin Kensrue · acoustic", note: "How I first described love to you", youtube: "QwWcpEKVzcI",
    // His spoken verse first, then the chorus. 45 seconds of playing time in all.
    parts: [{ from: 0, to: 9 }, { from: 75, to: 111 }],
  },
];

// T page. video is the show's theme song on YouTube. lead sits above the three blocks,
// words are what the blocks spell when tapped, after shows once all three are turned.
// file: your own copy of the clip in public/media/, as "media/three-words.mp4". With a file the TV
// plays it straight from the book (never an ad); left empty, it plays the YouTube video.
export const THREE = {
  video: "0DE7mEBFyLk",
  file: "",
  lead: "My three little words for you are",
  words: ["I", "love", "you"],
  after: "Always.",
};

// X page. Every place on the globe, and the spots that are ours in each one.
// image: a picture for that spot, e.g. "media/binc.jpg". Tap it and it opens big. Leave it off and the card shows an empty frame.
export interface Place {
  id: string; name: string; lon: number; lat: number;
  label?: "left";            // put the name to the left of the X instead of the right
  soon?: boolean;            // somewhere we have not been yet
  spots: { title: string; line: string; image?: string }[];
}
export const PLACES: Place[] = [
  { id: "nyc", name: "New York", lon: -73.97, lat: 40.75, label: "left", spots: [
    { title: "The Binc", line: "Our first date.", image: "media/x-binc-3.jpg" },
    { title: "Wagner Cove", line: "Where I asked, and you said yes.", image: "media/x-wagner-2.jpg" },
    { title: "Brooklyn", line: "Our first home, and where our family started.", image: "media/x-brooklyn-2.jpg" },
  ] },
  { id: "miami", name: "Miami", lon: -80.14, lat: 25.79, label: "left", spots: [
    { title: "Miami Beach", line: "Where we first said I love you.", image: "media/x-miami-2.jpg" },
    { title: "Flamingo Point", line: "Our month by the bay.", image: "media/x-flamingo-2.jpg" },
  ] },
  { id: "colombia", name: "Colombia", lon: -74.2, lat: 4.9, label: "left", spots: [
    { title: "Hacienda La Victoria", line: "Subachoque, where we said I do.", image: "media/x-hacienda.jpg" },
    { title: "Usaquén", line: "Our lunch dates.", image: "media/x-usaquen.jpg" },
    { title: "Cartagena", line: "Our honeymoon. Hot days, beautiful sunsets and the ocean.", image: "media/x-cartagena.jpg" },
  ] },
  { id: "paris", name: "Paris", lon: 2.35, lat: 48.86, soon: true, spots: [
    { title: "Paris", line: "Next year's birthday. A promise.", image: "media/x-paris-2.jpg" },
  ] },
];
// The lines drawn between places, in the order they appear.
export const ROUTES: [string, string][] = [["nyc", "miami"], ["nyc", "colombia"], ["nyc", "paris"]];

// D page. The scripture under the star and the cross, one after the other.
export const VERSES: { text: string; from: string }[] = [
  { text: "I am my beloved's, and my beloved is mine.", from: "Song of Songs 6:3" },
  { text: "Husbands, love your wives, just as Christ loved the church and gave himself up for her.", from: "Ephesians 5:25" },
];

// G page. A stack of thank-you notes she taps through. Each line is shown after the word "Gracias".
export const GRACIAS: string[] = [
  "for being the best mom to our babies",
  "for being the best dog mommy",
  "for being the best, loving wife in the world",
  "for bringing me to God, and changing my life",
  "for being my best friend I can always laugh with",
];

// Q page. A little quiz about us. answer is the position of the right option, counting from 0.
// after: what she sees once she gets it right.
export interface Quiz { q: string; options: string[]; answer: number; after: string }
export const QUIZ: Quiz[] = [
  { q: "Where was our first date?", options: ["Wagner Cove", "The Binc", "Dumbo"], answer: 1, after: "You pulled your chair next to mine." },
  { q: "What can Jackie already do, before she's even 1?", options: ["Sleep through the night", "Share her snacks", "Clap and blow kisses"], answer: 2, after: "Our smart cookie." },
  { q: "Where did we first say I love you?", options: ["Paris", "Usaquén", "Brickell, waiting for an Uber"], answer: 2, after: "The most romantic sidewalk in Miami." },
  { q: "What does Noah say when he eats?", options: ["Yum yum", "Nom-a-nom", "More please"], answer: 1, after: "Nom-a-NOM." },
  { q: "Would I ask you all over again?", options: ["Yes", "Sí", "Every single day"], answer: -1, after: "All three. Always." },
];
export const QUIZ_END = { title: "You know us by heart.", line: "And I'd choose you again on every question." };

// L page. Our jokes, shown as a message thread. One per line: the first sits on the left,
// the next on the right, and so on.
export const JOKES: string[] = [
  "Nom-a-NOM!",
  "Chino vs. every scooter in New York",
  "🤰🍼🍼🍼🍼",
  "Haha whaaaaat",
  "LOL",
];

// Y page. The greeting, one string per paragraph, then the sign-off (one string per line).
export const LETTER_OPEN = "Dear Angie,";
export const LETTER: string[] = [
  "Thank you for being the best thing that's ever happened to me. I don't ever want to leave your side and I will work as hard as I can to make sure you want the same.",
  "God brought us together. Then you brought me to God, and he appointed me to take care of you, and our family. And I will not let him down.",
  "We already have beautiful times and a beautiful family. I know our love will only grow stronger.",
  "I love you honey. Te amo, te amo, te amo mi amor",
];
export const LETTER_SIGN: string[] = ["Love,", "Your Tuvia"];

// V page. Each person gets a short looping clip (4 to 5 s, muted) and a still shown
// while it loads. Put the files in public/media/ and reference them as "media/name.mp4".
// Leave both empty to show the letter avatar.
export const CALL = {
  her: { name: "Angie", place: "Colombia", video: "media/call-angie.mp4", poster: "media/call-angie-3.jpg" },
  him: { name: "Justin", place: "New York", video: "media/call-justin.mp4", poster: "media/call-justin-3.jpg" },
  // What she sees when she taps "turn camera around". Remove this line to hide the button.
  kids: { name: "Noah & Jackie", video: "media/call-kids.mp4", poster: "media/call-kids.jpg" },
};

// O page. sound: crunch and "nom-a-nom" on every bite.
// nomClip: a recording to play for "nom-a-nom" (for example the baby saying it), as
// "media/nom.m4a" in public/media/. Empty uses the phone's own voice, pitched up.
export const OBLEAS = { sound: true, nomClip: "" };

export type Mark = "ink" | "ruby" | "emerald" | "gold" | "rose" | "kingdom";

export interface Bg {
  image?: string;     // photo url, or a file in public/media/
  video?: string;     // short muted loop; use on two or three pages at most
  poster?: string;    // still shown before the clip plays
  position?: string;  // which part of the photo to keep in frame, e.g. "center 30%"
  credit?: string;
  creditUrl?: string;
  todo?: string;      // a background still to find; shows as a draft note
  text?: "top";       // put the letter and words at the top of the picture (over sky) instead of the bottom
  stamp?: [string, string]; // a small postmark in the corner: [place, date]
}

export interface PageData {
  l: string;
  word: string;
  mark: Mark;                 // the letter's ink on paper pages
  caption?: string;            // wrap letters in *stars* to make them stand out, like "the *B*inc"
  note?: string;              // a longer personal note, shown under the caption. "" means none, on purpose.
  also?: [string, string];
  feature?: "gem-emerald" | "gem-ruby" | "kingdom" | "cross" | "three" | "obleas" | "songs" | "call" | "map" | "jokes" | "letter" | "zero" | "thanks" | "question";
  bg?: Bg;
  // A picture at the top of a paper page. position picks which part stays in frame.
  // whole: show the entire picture instead of cropping it to fill the space.
  // nudge: slide the picture sideways, as a share of its width ("-11%" moves it left).
  art?: { image: string; alt: string; position?: string; whole?: boolean; nudge?: string; tuck?: string; height?: string; video?: string; bee?: boolean };
  // video: a short looping clip of the same picture. The image shows first and for anyone with motion turned off.
  // height: make the picture taller than usual, e.g. "60dvh" (60% of the screen). The sides get cropped to fit.
  // tuck: how far the letter steps up into the picture ("-1rem" is a little, "-3.4rem" is the usual).
}

export const PAGES: PageData[] = [
  {
    l: "A", word: "Angie", mark: "ruby", caption: "It all starts with you.",
    note: "Angelica Maria. You have been the best gift of my entire life. Thank you for being such a special wife, mother to our children, and best friend.",
    art: { image: "media/selfie-date-night.jpg", video: "media/selfie-loop.mp4", alt: "A cartoon of Angie and Justin taking a date-night selfie, Angie smiling and Justin kissing her cheek while she shows off her ruby ring", position: "center" },
  },
  {
    l: "B", word: "Brooklyn", mark: "ink", caption: "From the *B*inc, to our family home",
    note: "Little did I know, when I was an Upper East Side boy, dating a Brooklyn girl, that we would soon end up married and starting our family here. From Dumbo dates to Chino walks, this city will always be special to us.",
    bg: { image: "media/place-brooklyn.jpg", video: "media/place-brooklyn.mp4", position: "center", text: "top" },
  },
  {
    l: "C", word: "Cappuccino", mark: "gold", caption: "Our first baby",
    note: "Thank you for bringing this sweet boy into our family. Cappuccino was with you before any of us. This honey loves pup cups and hates skateboards, and we love him!",
    art: { image: "media/cappuccino-pupcup.jpg", video: "media/cappuccino-pupcup.mp4", alt: "Cappuccino the cream mini goldendoodle blissfully licking a pup cup, whipped cream on his nose, tail wagging", position: "center" },
  },
  { l: "D", word: "Dios", mark: "gold", feature: "cross", note: "" },
  {
    l: "E", word: "Emeralds", mark: "emerald", feature: "gem-emerald",
    note: "The gem of your birth country. We looked at some on our honeymoon, and now you're getting real, beautiful emeralds for Christmas. They're going to be so beautiful on you!",
  },
  {
    l: "F", word: "Flamingo Point", mark: "rose",
    note: "A month spent together in bliss, with iced coffees, play rooms, and swimming lessons. I can't wait to come back to this city… maybe just in another building.",
    // TEST of a livelier place page: an illustration of us there, gently moving, with the words up in the sky.
    // The earlier photo version: image "https://upload.wikimedia.org/wikipedia/commons/2/2e/Flamingo_South_Beach_apartments.jpg"
    bg: { image: "media/flamingo-point.jpg", video: "media/flamingo-point.mp4", position: "center", text: "top", stamp: ["Miami Beach", "2026"] },
  },
  { l: "G", word: "Gracias", mark: "emerald", caption: "For all of it. Every day.", note: "", feature: "thanks" },
  {
    l: "H", word: "Honey", mark: "gold", caption: "What we always call each other.",
    note: "Honeyboy, honeygirl, or just plain honey",
    // The grumpy bee waiter is his own cut-out (media/honey-bee.webp) so he can fly about. See BEE below.
    art: { image: "media/honey-bears-2.webp", alt: "Two bears on a candlelit date, noses touching, stuck together with honey, while a grumpy bee waiter hovers with the bill", position: "center 12%", bee: true },
  },
  {
    l: "I", word: "I do", mark: "ruby", caption: "And I choose you every day",
    note: "The best day of my life. God was truly with us that day. He even brought us our baby boy!",
    art: { image: "media/wedding-2.jpg", video: "media/wedding-loop.mp4", alt: "A cartoon of Angie and Justin on their wedding day at the hacienda, holding hands and laughing as Justin is about to break the glass, with the pastor smiling behind them", position: "center", tuck: "-0.9rem", height: "60dvh" },
  },
  {
    l: "J", word: "Jackie", mark: "rose",
    note: "Our princess. Just as sweet and adorable as her mommy. Clapping and blowing kisses already and not even 1. She's a smart cookie!",
    art: { image: "media/jackie-2.jpg", alt: "A cartoon of baby Jackie in a pink outfit with a little ponytail and bow, sitting on the rug clapping and laughing", position: "center", height: "67dvh" },
  },
  { l: "K", word: "Kingdom", mark: "kingdom", feature: "kingdom", caption: "Everything I build carries this name, and all of it is for you and the kids.", note: "" },
  { l: "L", word: "Laughter", mark: "rose", caption: "Nobody makes me laugh like you do.", feature: "jokes" },
  {
    l: "M", word: "Miami Beach", mark: "rose", caption: "Where we first said I love you, and home soon.", note: "",
    bg: { image: "media/place-miami.jpg", video: "media/place-miami.mp4", position: "center", text: "top" },
  },
  {
    l: "N", word: "Noah", mark: "emerald",
    note: "Our loving boy who lights up every room he enters. We may have to chase him around all the time, but we couldn't be luckier to have our bus loving boy.",
    art: { image: "media/noah-3.jpg", alt: "A cartoon of Noah, a curly-haired toddler in a fire truck shirt, sprinting through the living room with his arms out and a huge smile while Mama and Papa chase him", position: "center", height: "67dvh" },
  },
  { l: "O", word: "Obleas", mark: "gold", feature: "obleas", caption: "The most delicious dessert you introduced me to", note: "" },
  {
    l: "P", word: "Paris", mark: "ink", caption: "A *P*romise, in writing",
    note: "I can't wait to finally go with you on our birthday next year to the most romantic city on Earth.",
    bg: { image: "media/place-paris.jpg", video: "media/place-paris.mp4", position: "center", text: "top" },
  },
  { l: "Q", word: "Questions", mark: "ruby", caption: "How well do you know us?", note: "", feature: "question" },
  {
    l: "R", word: "Ruby", mark: "ruby", feature: "gem-ruby",
    note: "Your birthstone. I asked you to marry me with this gem in my hand. It's still the most beautiful ring I've ever seen, for the most beautiful girl.",
  },
  { l: "S", word: "Songs", mark: "emerald", caption: "Our first dance, and the ones we keep coming back to.", note: "", feature: "songs" },
  { l: "T", word: "Three Little Words", mark: "rose", caption: "The show that is always on in our house", note: "", feature: "three" },
  {
    l: "U", word: "Usaquén", mark: "emerald",
    note: "I loved our lunch dates and alone time together. It was my favorite part of every day. The restaurants were so good, and the company was even better.",
    bg: { image: "media/place-usaquen.jpg", video: "media/place-usaquen-2.mp4", position: "center", text: "top" },
  },
  { l: "V", word: "Video calls", mark: "rose", note: "", feature: "call" },
  {
    l: "W", word: "Wagner Cove", mark: "emerald",
    note: "The most beautiful spot in Central Park. Now we have a whole family of little Wagners!",
    bg: { image: "media/place-wagner-2.jpg", video: "media/place-wagner-2.mp4", position: "32% center", text: "top" },
  },
  { l: "X", word: "X marks the spot", mark: "ink", caption: "Every place that's ours.", note: "", feature: "map" },
  { l: "Y", word: "You", mark: "ruby", feature: "letter" },
  { l: "Z", word: "Zero", mark: "gold", caption: "The kilometers between us, soon.", note: "", feature: "zero" },
];

// H page. What the grumpy bee waiter says, one line each time he pipes up (or gets tapped).
export const BEE: string[] = [
  "Ahem. The bill.",
  "We closed an hour ago.",
  "Get a hive, you two.",
  "Bzz. Still kissing?",
  "No tip?! Unbelievable.",
  "I don't get paid enough for this.",
  "Honey this, honey that…",
];
