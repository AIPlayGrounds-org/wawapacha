# WawaPacha story

The home page answers one question: how worried should the coast be about this
Niño. It opens on what the press said, then answers in short beats. Each beat
opens with the question a reader would ask and answers it in the heading. The
evidence follows, one piece per screen: a chart, a television clip or a scanned
newspaper page. Television and the press tell what happened; the measurements
say how much. The page does not show everything the project knows. Sources, chart method and limits belong
to `/metodologia`, "Cómo lo sabemos".

## How a beat is built

A beat has three parts, in this order:

1. The question, in the reader's words.
2. The answer, as a sentence built from the data at build time.
3. The evidence, one idea per screen. A sentence shares a screen with a chart, a
   clip or a page only when it says what the reader is looking at: who speaks,
   where and when.

A screen that needs a second idea is two screens.

Answers fall back to a neutral sentence when their dataset is empty. Copy taken
from an ENFEN communiqué is keyed to that communiqué's number and year in
`web/app/messages.ts`. A newer communiqué without a summary shows a fallback
sentence that points to the official link. The site never presents an older
communiqué's forecast as the current one.

## The score

Three conditions frame the story: the sea passes 26 °C, it does so in summer,
and it meets a country that is not ready. A row of three marks, `ScoreRow`,
carries them:

- The frame, in the beat on why Lima stays dry, with no state.
- Today, at the end of the readiness beat, built from the data. The sea mark
  fills above 26 °C. The summer mark waits, dashed, until a week from December
  to March passes 26 °C, and turns empty in April if none did. The third mark is
  half, [apoyo-2026-readiness](../evidence/claims.toml).
- Each region, against its own rows: the sea anomaly above 2 °C, the river above
  its lowest official threshold, and the rain above normal. A region with no
  threshold to cite gets "?" and says why.

Each mark is also said in words, so the row reads without its drawing.

## Voice

The page reads as reporting, not as a script. These patterns read as generated,
so the copy avoids them:

- The "X measures A. It does not measure B." antithesis and other "no X, sino Y"
  hinges. Say the fact that makes the point: the lowest of the three peaks,
  2017's, left 159 dead.
- Sentences that announce or tease: "aquí miramos…", "la vemos más abajo", "hubo
  una razón más…". Show the next thing instead.
- Rhetorical questions inside the prose. The beat's question is the only one.
- Lists of three for rhythm ("a un río, a una calle, a un techo").
- A sentence that repeats what the card or claim right below it says.

Names, places and dates beat abstractions: "una vecina de Trujillo", not "una de
las voces". The opening says when the data was last updated, so the reader knows
how fresh the story is.

## Threads and hand-offs

Five threads run through the page, so the beats read as one story: «Nadie lo
esperaba», the river against the wall, the drain that never comes, «Envíen
motobombas» and «Otra vez». A thread is marked on a clip card, as its glyph and
name, the first time it appears in a block. `marked()` in
`web/app/utils/clips.ts` attaches each mark; printed pages carry none.

The drain thread collects instead, because the opening wall already plays its
clips. In the readiness beat its words of 1983, 1997, 2017 and 2026 stack into a
column. Each row is the wall square of the broadcast, the year of a drain card
and words lifted verbatim from that card's lift.

The wall itself is the other thing that carries through. Its rows return at the
start of each history step, with the years that step talks about, and whole at
the close, with the empty squares of 2026 outlined.

A beat ends on its evidence, not on a sentence that announces the next one: the
next question opens itself. Only the history steps keep a hand-off, because they
carry the years between events ("Quince años después…"). Punch lines are facts
with a number or a name, not aphorisms.

## Opening: ¿Qué tanto hay que preocuparse?

The page opens on a wall of television, 72 squares with one row per year from
1983 to 2026. The last squares are empty, because this season is still to be
filmed. It is a one-minute interactive video that plays by itself. It goes in to
seven clips, one after another, that argue about one thing, the water that has
nowhere to go: the sewers that failed in 1983,
[tv-1983-film-alcantarillado](../evidence/claims.toml); Belaúnde's walls,
[tv-1984-belaunde-muros](../evidence/claims.toml); Fujimori's working drains,
[tv-ap-1997-fujimori-drenaje](../evidence/claims.toml), and the ones Latina
found blocked, [tv-latina-1997-drenes](../evidence/claims.toml); the second
bridge in four days, [tv-america-1998-03-16-bolognesi](../evidence/claims.toml);
the coast without drainage in 2017,
[tv-tvperu-2017-2400](../evidence/claims.toml); and the same works in 2026,
[tv-bdp-2026-sin-drenaje](../evidence/claims.toml). It ends on the whole wall
and this week's sea temperature. `web/app/utils/tvWall.ts` holds the stops,
their lines and every video the squares come from.

Under the wall the text names a Panamericana headline,
[panamericana-2026-09-16-devastador](../evidence/claims.toml), the APOYO
trajectory, [apoyo-2026-trajectory](../evidence/claims.toml), and the Tumbes
river past its orange threshold,
[infobae-2026-11-17-tumbes](../evidence/claims.toml), each linked. The text
names the channel as the author of the headline, not ENFEN: no 2026 ENFEN
communiqué says "devastador". The page heading is the question, and under it a
line says the date of the newest data and communiqué behind the story. The beat
has no chart.

## ¿Qué tan caliente está el mar?

The answer is the gap between the latest Niño 1+2 week and its weekly normal,
such as "5,7 °C más que lo normal". The lead gives that week's temperature and
normal, then the same week a year earlier. A second line compares today with the
warmest month of a normal year, so the reader can judge the size of the gap.

The chart puts each season on a July–June axis: the normal as a thick muted
line, last season as a thin line and this season as the accent line that ends in
its value. A bracket shows the gap. A hand-drawn arrow points to the normal peak
when today is already warmer. The beat hands off to the map: one line, measured
in one place, cannot say how far the heat reaches.

## ¿Dónde está ese calor?

The answer says how far along the coast the heat reaches. It reads the sea cell
nearest each of nine coast points, from Ecuador to Ilo, and takes the run from
the first point above +2 °C to the first point below it, so a cold stretch ends
the run. It names the southernmost place of the run that the map labels, or "el
sur del Perú" when the run reaches Ilo. With one point it says "solo frente a"
that place; with none, that the coast stays under +2 °C.

The lead gives the warmest anomaly without naming a place, because the warmest
cell moves. Then it gives the same cell on the same day a year earlier: above,
below, or normal when it rounds to zero. The two maps show both days. The beat
hands off to rain: a warm sea does no harm by itself.

## ¿Por qué no llueve en Lima si está junto al mar?

The answer is that the sea is cold. The lead quotes an IGP physicist:
[igp-woodman-2014-stable](../evidence/claims.toml),
[igp-woodman-2014-threshold](../evidence/claims.toml) and
[igp-woodman-2014-season](../evidence/claims.toml). The season chart returns
with the 26 °C line, and the normal brightens only where it reaches the line.
Its summary names the months a normal year passes 26 °C and the month this
season did. A magazine page of 1925 shows that the press already blamed the Niño
current, [ciudadycampo-1925-corriente](../evidence/claims.toml). The beat ends
on the three conditions, their unscored marks, and the punch line: in the summer
of 1983 all three came together.

## ¿Es como 1983, 1998 o 2017?

The timeline draws the index from 1950 to today with its three past peaks. Four
chapters follow: 1982-83, 1997-98, 2017 and the latest month. A chapter opens on
its year, its rows of the wall and the peak of the index. Then television and the
press show what the index cannot: what happened on land.

1982-83 opens with the forecast that failed,
[tv-1983-film-pronostico](../evidence/claims.toml), and the front page that
counts its dead, [eltiempo-1983-02-06-desbordes](../evidence/claims.toml). It
draws the rain of 1983 in Piura beside a normal year on one scale, 2 400 mm
against 60, [igp-woodman-2014-piura-1983](../evidence/claims.toml), and goes to
the flooded city, [tv-piura-1983-prever](../evidence/claims.toml). It then asks
how many died and answers with two counts, one dot per person: 512 by the
government in July 1983,
[elperuano-2023-1983-cronica](../evidence/claims.toml), and 380 by a preliminary
PAHO table, [impact-1983-paho-deaths](../evidence/claims.toml), drawn muted. The
two counts stay side by side; the page does not pick one.

1997-98 opens in Tumbes, where the pumps do not come,
[tv-latina-1997-drenes](../evidence/claims.toml). In July 1997 the IGP wrote that
the event was «lejos» of 1983,
[igp-woodman-1997-lejos](../evidence/claims.toml). Under those words 1997-98 is
drawn over 1982-83 month by month, with a pin on July 1997, so the reader sees
how soon the forecast was overtaken. The Piura river takes its bridge,
[tv-america-1998-03-12-historia](../evidence/claims.toml), and farmers who lost
their crops fish on the lake the rain left in the desert,
[tv-ap-1998-quebro](../evidence/claims.toml).

2017 is drawn over 1982-83 the same way, with its share: 2017's peak was under a
third of 1983's. The page says "menos de un tercio" only while the data makes it
true. Then comes the damage: the woman who walked out of the mud,
[tv-dw-2017-lodo](../evidence/claims.toml), the front page of 16 March,
[elcomercio-2017-03-16-desborda](../evidence/claims.toml), the pumps without
fuel, [tv-latina-2017-combustible](../evidence/claims.toml), and the bill for not
preventing, [elcomercio-2017-03-26-factura](../evidence/claims.toml). The chapter
ends on the number the reader should keep: the lowest of the three peaks, 2017's,
left 159 dead, [impact-2017-people](../evidence/claims.toml).

Today opens on the Tumbes river past its red threshold in February and goes to a
house the Zarumilla river flooded in November,
[tv-ap-2026-tumbes-lluvias](../evidence/claims.toml).

## Si los Niños se pronostican, ¿por qué siempre nos sorprenden?

The answer is "La palabra y el agua". The weekly Niño 1+2 temperature of 2017
stays on screen while its steps scroll past, and the line is drawn only up to
the step in view. Each step sets on the chart the word a card printed that day,
above the line, or a death count at its cut date, below it:

1. January: ENFEN gives a coastal Niño a 1%,
   [enfen-co01-2017-probabilities](../evidence/claims.toml).
2. February: ENFEN says "débil",
   [enfen-co03-2017-debil](../evidence/claims.toml).
3. March: El Comercio still prints "débil" with 26 dead,
   [elcomercio-2017-03-04-debil](../evidence/claims.toml).
4. Mid-March: ENFEN says "moderada" the week the sea peaks, and a chalk ring
   circles that week, [enfen-co06-2017-moderada](../evidence/claims.toml).
5. May and June: the dead reach 143 and 159,
   [impact-2017-paho-sinpad-may](../evidence/claims.toml) and
   [impact-2017-people](../evidence/claims.toml).

Each step leads with the sea and its normal that week. The beat then says that
in ENFEN's scale débil and moderada describe how warm the sea gets, and lands
the punch line: the word came after the water. The ranking,
[impact-2017-plain](../evidence/claims.toml), sits under it.

A second chart runs January to September 2026, and its first step says the turn:
the words came before the water. ENFEN's words climb from débil to fuerte and
extraordinaria, from one claim with three cards,
[enfen-2026-coast-magnitude-wording](../evidence/claims.toml). Between them the
Tumbes river reaches its red threshold,
[andina-2026-02-19-tumbes-rojo](../evidence/claims.toml). The last steps pair the
Panamericana headline,
[panamericana-2026-09-16-devastador](../evidence/claims.toml), with what ENFEN
wrote the same fortnight,
[enfen-it17-ai-model-e-index](../evidence/claims.toml).

## ¿Va a llover donde vivo?

The answer is the title of the current communiqué's forecast. The lead quotes
it; for N°22-2026 that is
[enfen-co22-coast-extraordinaria-mar2027](../evidence/claims.toml). One line
names the official status and links the communiqué. A stale communiqué adds when
the next one was due. The front page of the same day says where the government
sees the most risk, [elcomercio-2026-12-15-lima](../evidence/claims.toml).

## ¿Se arregló lo que se rompió en 2017?

This beat answers the third condition. The answer is that more than one work in
four was not finished. A grid of 100 squares shows the 73 % of the
Reconstrucción con Cambios works finished when it closed in 2023,
[elbuho-2024-reconstruction](../evidence/claims.toml).

The drain column ties its thread to Piura's drainage works, near zero in 2026,
[apoyo-2026-piura-works](../evidence/claims.toml). The people in charge follow,
each on one screen: six years for a study of the Tumbes drains,
[tv-tvperu-2026-estudio](../evidence/claims.toml); the emergency of March 2023,
[elcomercio-2023-03-11-emergencia](../evidence/claims.toml), and the solution no
government gave, [tv-panorama-2023-solucion](../evidence/claims.toml); and the
minister in Piura on 10 December 2026, when the rain passed what the pumps could
take, [tv-elcomercio-2026-succion](../evidence/claims.toml).

APOYO's review of the Piura river's early warning comes next as a checklist: the
radar works; the sirens, the activation thresholds and the evacuation plans are
missing, [apoyo-2026-sat](../evidence/claims.toml). The beat ends on today's
score.

## ¿Y en mi región?

The answer names the coastal regions where the last month's rain passed its
normal. A picker on the next screen narrows the beat to one region; without
JavaScript every region shows. Each panel opens on the region's score and gives
the data behind its three marks:

- The sea: the latest OISST anomaly at the sea cell nearest a point on its
  coast.
- The rivers: what the current communiqué says of them, worded from
  [enfen-co22-rivers](../evidence/claims.toml) for N°22-2026. Tumbes also draws
  its two cited flows against its three official thresholds, from
  [infobae-2026-11-17-tumbes](../evidence/claims.toml) and
  [andina-2026-02-19-tumbes-rojo](../evidence/claims.toml). Other regions say
  that no official threshold can be cited.
- The rain: the last six CHIRPS pentads summed for the whole department, against
  the same pentads' 1991–2020 normal. It counts as above or below normal at a
  gap of 5 mm and half the normal, so a dry month's few millimetres do not read
  as a change.

Callao is left out: its CHIRPS area would repeat Lima's sea and add no rain of
its own. Modelled GloFAS flows stay off the beat: they have no threshold to
cite.

## ¿Qué aprendimos?

The answer is that somebody draws a lesson after every Niño. In 1925 a magazine
asked for the disaster to serve as one,
[ciudadycampo-1925-leccion](../evidence/claims.toml); in 2023 El Comercio says
that we never learn,
[tv-elcomercio-2023-lima-drenaje](../evidence/claims.toml). Then the neighbours
of Chosica, flooded in 1983, rehearse three whistles to warn that the river is
overflowing, [tv-latina-2026-silbato](../evidence/claims.toml). The wall returns
whole, with this season's empty squares, and the beat ends on something the
reader can do: ask their municipality for its plan.

## Television

Below the wall, television speaks only where it adds something the wall did not
show. A clip card is a dark frame with the footage, a chyron with the outlet, the
date and the transcript line, and a link to the cited second on YouTube. A
sentence above the card says who, where and when if the clip does not.

`web/app/utils/clips.ts` holds every clip in page order and
`web/app/utils/films.ts` the footage of each. A clip without footage fails the
build.

## Newspapers

A newspaper or magazine shows as a scan of its page, with its date and headline
in text beside it and a link to where the scan comes from. The page quotes the
press as text only on the chart steps, where the word matters more than the page.
`web/app/utils/prints.ts` holds every page.

## ¿Qué hago ahora?

The lead quotes the current communiqué's recommendation; for N°22-2026 that is
[enfen-co22-recommendation](../evidence/claims.toml). One line says that no
chart on the page gives local rainfall. Two links go to ENFEN communiqués and
SENAMHI warnings.

## Cómo lo sabemos

`/metodologia` lists the sources the home page shows, with their update dates.
It says how each chart is built, using
[icen-definition](../evidence/claims.toml) for the timeline. It names what each
data type means and what the site does not do.

The site has no other pages. The old routes `/historico`, `/aprende`,
`/territorio` and `/rios` redirect to the home chapter that took their place.
