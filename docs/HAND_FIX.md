# Hand-fix to-do list (data)

Manual data fixes for the maintainer. These need human judgment; nothing here gets automated.

**When:** after the data consolidation PR (F3), so each fix only touches `src/data/songs_metadata.json` (until then, every fix has to be made in `keyed_songs_metadata.json` too). Log each change in `src/data/log_of_manual_edits.txt`.

**How to merge two entries:** keep the entry with real metadata (composer/key/rhythm), move the other entry's `found` locations into it, delete the other entry. Leave `scanned_title` as-is (PDF links use the real file in the page folder; see the folder-lookup decision in `AUDIT.md`).

## Likely duplicates: same title once articles/punctuation are ignored (4)
- [ ] **Blue Room, The** (Richard Rodgers; ed.6 p.53) ↔ **BLUE ROOM** (No Metadata; ed.5 p.55)
- [ ] **Inch Worm, The** (Frank Loesser; ed.6 p.212) ↔ **INCHWORM** (No Metadata; ed.5 p.224)
- [ ] **Intrepid Fox, The** (Freddie Hubbard; ed.6 p.216) ↔ **INTREPID FOX** (No Metadata; ed.5 p.231)
- [ ] **GREEN MOUNTAINS** (No Metadata; ed.5 p.180) ↔ **THE GREEN MOUNTAINS** (No Metadata; ed.6 p.165)

## Likely duplicates: same title once a parenthetical subtitle is removed (6)
- [ ] **A Foggy Day** (George Gershwin; ed.5 p.6) ↔ **A FOGGY DAY (IN LONDON TOWN)** (No Metadata; ed.4 p.135)
- [ ] **Chega De Saudade (No More Blues)** (Antonio-Carlos Jobim; ed.6 p.74) ↔ **CHEGA DE SAUDADE** (No Metadata; ed.5 p.74)
- [ ] **Cherokee** (Ray Noble; ed.5 p.78) ↔ **CHEROKEE (INDIAN LOVE SONG)** (No Metadata; ed.6 p.77)
- [ ] **It Don't Mean A Thing** (Duke Ellington; ed.5 p.241) ↔ **IT DON'T MEAN A THING (IF IT AIN'T GOT THAT SWING)** (No Metadata; ed.6 p.224)
- [ ] **Well You Needn't** (Thelonious Monk; ed.5 p.454) ↔ **WELL YOU NEEDNT (ITS OVER NOW)** (No Metadata; ed.6 p.435)
- [ ] **RESOLUTION(PART II)** (No Metadata; ed.4 p.357) ↔ **RESOLUTION** (No Metadata; ed.5 p.363)

## Possible duplicates: titles 1–2 letters apart (32)

Many of these are different songs (e.g. Blue Monk vs Blue Moon, Yesterday vs Yesterdays). Check off only real duplicates; strike through the rest.

- [ ] **Blue Moon** (Richard Rodgers; ed.2 p.31) ↔ **Blue Room, The** (Richard Rodgers; ed.6 p.53) · same composer
- [ ] **I Found A New Baby** (Palmer-Williams; ed.2 p.178) ↔ **I've Found A New Baby** (Palmer-Williams; ed.2 p.178) · same composer
- [ ] **Blue Monk** (Thelonious Monk; ed.5 p.54, ed.6 p.52) ↔ **Blue Moon** (Richard Rodgers; ed.2 p.31)
- [ ] **Blue Moon** (Richard Rodgers; ed.2 p.31) ↔ **BLUE ROOM** (No Metadata; ed.5 p.55)
- [ ] **Broadway** (William-Henri-Woode; ed.6 p.61) ↔ **On Broadway** (Mann-Weil-Stoller-Leiber; ed.4 p.320)
- [ ] **Dexterity** (Charlie Parker; ed.5 p.117, ed.6 p.112) ↔ **DEXTIVITY** (No Metadata; ed.4 p.107)
- [ ] **Dolores** (Wayne Shorter; ed.6 p.118) ↔ **DELORES** (No Metadata; ed.5 p.109)
- [ ] **I Love You** (Cole Porter; ed.5 p.215, ed.6 p.190) ↔ **P.S. I Love You** (Gordon Jenkins; ed.6 p.333)
- [ ] **I Love You** (Cole Porter; ed.5 p.215, ed.6 p.190) ↔ **DO I LOVE YOU** (No Metadata; ed.4 p.111)
- [ ] **Lady Bird** (Tadd Dameron; ed.5 p.256, ed.6 p.235) ↔ **Lazy Bird** (John Coltrane; ed.5 p.259, ed.6 p.241)
- [ ] **Lament** (J.J. Johnson; ed.5 p.257, ed.6 p.239) ↔ **JAMENTO** (No Metadata; ed.4 p.227)
- [ ] **Mahjong** (Wayne Shorter; ed.6 p.260) ↔ **MAJOONG** (No Metadata; ed.5 p.286)
- [ ] **Milano** (John Lewis; ed.5 p.294, ed.6 p.272) ↔ **Miyako** (Wayne Shorter; ed.5 p.297, ed.6 p.278)
- [ ] **Morning** (Clare Fischer; ed.2 p.248) ↔ **Moanin'** (No Metadata; ed.2 p.240)
- [ ] **P.S. I Love You** (Gordon Jenkins; ed.6 p.333) ↔ **DO I LOVE YOU** (No Metadata; ed.4 p.111)
- [ ] **Soul Eyes** (Mal Waldron; ed.2 p.333) ↔ **Cool Eyes** (No Metadata; ed.3 p.56)
- [ ] **Triste** (Antonio-Carlos Jobim; ed.5 p.436, ed.6 p.417) ↔ **Twisted** (Wardell Gray; ed.2 p.361)
- [ ] **Tune Up** (Miles Davis; ed.5 p.437, ed.6 p.418) ↔ **Tune 88** (No Metadata; ed.3 p.326)
- [ ] **Walkin'** (Miles Davis; ed.5 p.446) ↔ **WALTZIN'** (No Metadata; ed.5 p.451)
- [ ] **Wild Flower** (Wayne Shorter; ed.5 p.464, ed.6 p.444) ↔ **WALLFLOWER** (No Metadata; ed.4 p.478)
- [ ] **Yesterday** (Paul McCartney; ed.5 p.472, ed.6 p.453) ↔ **Yesterdays** (Jerome Kern; ed.5 p.473, ed.6 p.454)
- [ ] **Weekend Blues** (No Metadata; ed.2 p.389) ↔ **WEST END BLUES** (No Metadata; ed.4 p.480)
- [ ] **Mandala** (No Metadata; ed.3 p.188) ↔ **MANANA** (No Metadata; ed.4 p.278)
- [ ] **Mandala** (No Metadata; ed.3 p.188) ↔ **MANILA** (No Metadata; ed.4 p.280)
- [ ] **BLACK BYRD** (No Metadata; ed.4 p.46) ↔ **BLACKBIRD** (No Metadata; ed.4 p.47)
- [ ] **MANANA** (No Metadata; ed.4 p.278) ↔ **MANILA** (No Metadata; ed.4 p.280)
- [ ] **EXERCISE #3** (No Metadata; ed.5 p.142) ↔ **EXERCISE #6** (No Metadata; ed.5 p.143)
- [ ] **MY LITTLE BOAT** (No Metadata; ed.5 p.309) ↔ **LITTLE BOAT** (No Metadata; ed.6 p.245)
- [ ] **MYSTERIOUS TRAVELER** (No Metadata; ed.5 p.312) ↔ **MYSTERIOUS TRAVELLER** (No Metadata; ed.6 p.294)
- [ ] **PITHYCANTHROPUS ERECTUS** (No Metadata; ed.5 p.350) ↔ **PITHECANTHROPUS ERECTUS** (No Metadata; ed.6 p.329)
- [ ] **SPACE CIRCUS PART 1** (No Metadata; ed.5 p.400) ↔ **SPACE CIRCUS PART 2** (No Metadata; ed.5 p.402)
- [ ] **UNQUITY ROAD** (No Metadata; ed.5 p.439) ↔ **UNIQUITY ROAD** (No Metadata; ed.6 p.421)

## Other data items
- [x] *(Fixed 2026-12-16: split into `434/WE'LL_BE_TOGETHER_AGAIN.pdf`.)* **We'll Be Together Again** (ed. 6 p.434) has no folder; it's merged into `jrb-6-ed/435/WE'LL_BE_TOGETHER_AGAIN_WELL_YOU_NEEDNT.pdf`. Point the data row at page 435 (or split the PDF). This is the one PDF link the folder-lookup scheme can't fix.

_Candidates generated 2026-12-10 from songs_metadata.json (normalized-title match, parenthetical-subtitle match, edit distance ≤ 2 on titles of 6+ characters). Not exhaustive: aliases with different wording won't show up._
