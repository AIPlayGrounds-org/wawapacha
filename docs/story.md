# WawaPacha story

The home page asks one question: does this year look like 1983, 1998 or 2017? It
answers on one chart. Each line is a year of sea temperature off Ecuador and
northern Peru, from July to June. The reader follows three past lines day by day
and sees what happened on land on each date. Then this year's line is drawn up
to its latest week.

The page has three parts: the story, the coast region by region, and the credits
of the opening's footage. Sources, chart method and limits are on
`/metodologia`, "Cómo lo sabemos".

## How a beat is built

A beat is one state of the chart and the words that go with it. All of them are
in [`beats.ts`](../web/src/story/beats.ts), in page order. A beat has:

- a short title, which states a fact, a number or a quoted phrase;
- one to three short sentences that place it: who, where and when;
- the day each line is drawn up to, the season in focus, whether the 26 °C line
  shows, and whether the river shows under the sea;
- at most one piece of evidence, a clip or a scanned page, or a link to the
  document the text comes from.

A beat that needs a second idea is two beats. A sentence that depends on the
data is built from the data, so the page stays true when the pipeline publishes
a new week.

## Voice

The page reads as reporting, not as a script. These patterns read as generated,
so the copy avoids them:

- The "X measures A. It does not measure B." antithesis and other "no X, sino Y"
  hinges. Say the fact that makes the point.
- Sentences that announce or tease: "aquí miramos…", "la vemos más abajo", "hubo
  una razón más…". Show the next thing instead.
- Rhetorical questions inside the prose. The page's title is the only question.
- Lists of three for rhythm ("a un río, a una calle, a un techo").
- A sentence that repeats what the card right below it says.

Names, places and dates beat abstractions: "una vecina de Trujillo", not "una de
las voces".

## Opening

A wall of television footage, 1983 to 2026, plays without sound under the
question. When the reader moves on, each square flies to the line of its year
and becomes a point on it. [`design.md`](design.md#the-wall) describes the
motion.

`mar` then says what a line is, and `umbral` adds the mark at 26 °C, above which
heavy rain becomes likely,
[igp-woodman-2014-threshold](../evidence/claims.toml).

## 1982–83

The line starts with good news. The river comes back to Piura at Christmas after
some ten dry years, and the local paper celebrates it. A month later it rains 13
hours in a row. The line then passes the houses the sea knocks down in Colán,
[tv-colan-1983-olas](../evidence/claims.toml), the front page that counts 14
dead, [eltiempo-1983-02-06-desbordes](../evidence/claims.toml), and the flooded
city of May, [tv-piura-1983-prever](../evidence/claims.toml).

It ends on three totals. Piura gets forty normal years of rain in one,
[tv-1983-film-pronostico](../evidence/claims.toml). Sugar is sold as tablets on
a bridge, [tv-piura-1983-azucar](../evidence/claims.toml). The dead are 512 for
the government and 380 for PAHO. The page gives both counts and does not pick
one.

## 1997–98

In July 1997 the sea is already 4 °C above normal. The same neighbourhood digs
trenches because the drains do not work,
[tv-latina-1997-drenes](../evidence/claims.toml), and Ignacio Merino wakes up
under water, [tv-udep-1998-merino](../evidence/claims.toml). Two bridges fall in
four days, [tv-america-1998-03-12-historia](../evidence/claims.toml). After the
203 dead, the line ends on the lake the rain leaves in the desert, where farmers
fish, [tv-ap-1998-quebro](../evidence/claims.toml).

## 2016–17

The third line starts almost normal. In February ENFEN calls the event weak,
[enfen-co03-2017-debil](../evidence/claims.toml), while the sea climbs. Ignacio
Merino floods again, with three pumps and no fuel,
[tv-latina-2017-combustible](../evidence/claims.toml). The river enters the
centre of Piura, [tv-latina-2017-centro](../evidence/claims.toml), and the line
ends on 159 dead.

## This year

`hoy` draws this year's line up to its latest week, says which week that is, and
gives the same week of 1982. It says that no week since 1981 was warmer only
while the data makes it true. When an earlier week of this year holds the
record, it gives that week instead.

The Tumbes river then appears under the sea. `rio-1983` shows its highest day
since 1981. `rio-hoy` shows this year's readings over the red threshold, from
[larepublica-2026-11-27-tumbes](../evidence/claims.toml) and
[elpuerto-2026-12-05-tumbes](../evidence/claims.toml), against the earliest day
over it in the daily record. A new reading of the season goes in the `readings`
list of [`river.ts`](../web/src/story/river.ts) with its claim.

`verano` ends the story on the summer that has not come yet, with streets of
Piura already under water, [tv-latina-2026-diciembre](../evidence/claims.toml).

## The coast region by region

A table lists the ten coastal regions from north to south. Each row draws two
measures: the sea in front of the region against its normal, and the last thirty
days of rain against the normal of the same days. Its title names the regions
where it rained more than normal. Opening a row gives both in words, and what
ENFEN expects of its rivers, from [enfen-co22-rivers](../evidence/claims.toml).
Tumbes also carries its two measured flows,
[infobae-2026-11-17-tumbes](../evidence/claims.toml) and
[andina-2026-02-19-tumbes-rojo](../evidence/claims.toml).

[`rivers.ts`](../web/src/story/rivers.ts) summarises one communiqué and names
it. When ENFEN publishes a newer one, the page links to it and keeps the summary
under its own number. A person then writes the new summary.

Callao is left out, because its CHIRPS area would repeat Lima's sea and add no
rain of its own.

## Footage and scans

A clip or a scan always carries its outlet, its date and a link to the original.
A clip's words are the transcript of what is said in it. No image shows a body,
a person falling or a grieving relative, and no footage is altered beyond its
length and size. To take one down, see
[`design.md`](design.md#taking-footage-down).
