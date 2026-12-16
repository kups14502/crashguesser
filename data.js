// CrashGuessr round data.
//
// Each round needs a real-world location (lat/lng) and a clip source.
// Clip source options (pick ONE per round):
//   youtubeId: "VIDEO_ID"          -> embeds https://www.youtube.com/embed/VIDEO_ID
//   file: "clips/whatever.mp4"     -> local/self-hosted video file (put files in a clips/ folder)
//   text: "flavor description"    -> no video, just descriptive text (demo/placeholder mode)
//
// Optional per-round framing/trim fields (all optional):
//   start:  seconds to start at   -> skips studio intros, anchor read, station stings
//   end:    seconds to loop at    -> cuts before the clip leaves dashcam POV
//   aspect: source aspect ratio   -> defaults to 16/9; needed for portrait (9/16) uploads
//   zoom:   scale over contain-fit -> >1 pushes chyrons/station bugs outside the pane
//   shiftY: fraction of clip height to nudge down (+) or up (-) before clipping
//   captions: true                -> ACKNOWLEDGED LEAK, this clip publishes a
//             caption track. See the captions note below. The e2e suite fails
//             on any clip that shows captions without this flag set, so it is
//             an admission that a round is known-risky, never an approval.
//
// Why trim/zoom exist: several of these incidents only exist on news uploads.
// A news upload leaks the answer two ways (an anchor reading the city name, and
// a lower-third chyron / station bug that names it on every frame), so those
// rounds are trimmed to the raw dashcam segment and cropped so no station
// graphics are on screen.
//
// News uploads are a last-resort source, not a preferred one: even with
// trim/crop, they've leaked in testing (captions the uploader left on, the
// on-scene chyron flashing for a frame when a cut lands right at `end`).
// A standalone dashcam-channel upload with no studio segment and no
// chyron needs none of this and can't leak the same way. Prefer that for
// future rounds; only reach for a news re-upload when no clean dashcam-only
// upload of the incident exists, and budget extra margin on `start`/`end`
// (not just enough to trim the studio segment, since the trim watch polls
// on an interval and a tight cut can still let a frame through).
//
// CAPTIONS ARE THE UNFIXABLE ONE. Three of the five clips below publish a
// caption track, and a news clip's captions transcribe the anchor saying the
// city name. Measured over repeated trials (.test/probe-captions.js), no
// combination of player calls reliably suppresses them for a viewer whose
// YouTube account asks for captions, and there is no caption event to hook,
// only a poll we frequently lose. app.js does what it can, and the crop helps
// because captions render low in the frame, but neither is a guarantee.
//
// The only real fix is sourcing: a clip that publishes no caption track cannot
// leak this way. The two clips below without a `captions` flag (Vaughan,
// Oelwein) are both plain dashcam-channel uploads, which is not a coincidence.
// Replacing the three flagged rounds with caption-free uploads is the open
// work item here.
//
// ---------------------------------------------------------------------------
// ADDING A CLIP
//
// The pool is the binding constraint on the whole game: app.js serves
// ROUNDS_PER_DAY rounds and deals from this list without repeating, so a day of
// play costs that many clips. Five clips is under two days of non-repeating
// play. Tooling to grow it lives in .test/:
//
//   node find-clips.js search "<query>"   scrapes real YouTube listings, so an
//   node find-clips.js channel <@handle>  id it prints provably exists. It
//                                         down-ranks compilations and broadcast
//                                         channels.
//   node vet-clips.js <id> [id...]        confirms the id IS the video you
//                                         think (reads title/channel off the
//                                         player), that it embeds from the
//                                         production origin, whether it has
//                                         caption tracks, and writes
//                                         screenshots across the clip.
//
// What the tools CANNOT decide, and what actually gates a clip:
//   1. A real location. Every round needs a lat/lng, so the title, description
//      or a news report has to pin the spot down. "10th Street and 9th Avenue"
//      exists in dozens of towns: if the city is not certain, the clip is not
//      usable, because a confidently wrong answer is worse than no round.
//   2. Trim points. Watch it and find when the crash happens, then set
//      start/end around it with margin (see the trim notes above).
//   3. Burned-in graphics. Screenshots show these; station bugs and chyrons are
//      part of the video's pixels and can only be cropped, never turned off.
//
// Prefer, in order: personal dashcam channels, dashcam-hardware channels
// (BlackVue, Thinkware, VIOFO customer submissions), print outlets. Avoid TV
// stations: every caption-bearing clip here came from one.
//
// Rejected candidates worth remembering, so they don't get re-found:
//   NewYorkDashCam (whole channel) - burns "NEWYORK DASHCAM" into the bottom of
//     every frame. The crop would probably clear it, but "probably" is not a
//     standard to hold for the one thing this game must never reveal.
//   Clips titled only "... in Michigan" or similar - a state is too coarse to
//     place a pin honestly.
//   "the intersection of 10th Street and 9th Avenue" (8eh57sxBfvU) - clean,
//     short, embeddable, and genuinely unusable: that intersection exists in
//     dozens of US towns and nothing in frame settles which one.
//
// These are REAL incidents, each confirmed by a news report naming the exact
// intersection, paired with a standalone (non-compilation) YouTube upload of the
// dashcam footage. lat/lng for Vaughan and DTLA come from a geocoded street address;
// the other three are best-effort estimates of the named intersection (news coverage
// didn't include a geocode), so treat those as approximate, not survey-grade.
//
// Sources:
//   1. Vaughan: https://www.youtube.com/watch?v=BCzCJ2B-rr8 (Global News, Weston & Rutherford)
//   2. DTLA: https://www.youtube.com/watch?v=e9ugQlVnYdo (KTLA, 7th & Hope, Feb 25 2026)
//   3. Goldsboro: https://www.youtube.com/watch?v=0-t-LOCVNeU (US-70 & N Oak Forest Rd, May 9 2026)
//   4. Fort Oglethorpe: https://www.youtube.com/shorts/r6FZXi43GEk (Battlefield Pkwy/GA-2 & Dietz Rd, Jan 2026)
//   5. Oelwein: https://www.youtube.com/watch?v=wVrZoCPfCFw (Hwy 3 & W Ave, Fayette Co, Jul 27 2026)

const ROUNDS = [
  {
    // Raw dashcam start to finish (no studio segment). Impact lands ~16s.
    youtubeId: "BCzCJ2B-rr8",
    lat: 43.8262, lng: -79.5562,
    answer: "Vaughan, Ontario, Canada (Weston Rd & Rutherford Rd)"
  },
  {
    // Dashcam POV runs 0-10.2s, then cuts to on-scene footage with a
    // "DOWNTOWN LA" chyron. Zoom crops the KTLA bug and the news ticker
    // (which names LA-area cities) out of frame. end was 10 (only a 0.2s
    // margin before the chyron), which the trim watch's poll interval could
    // miss and flash the chyron before seeking back; 9 gives real headroom.
    //
    // shiftY was 0.10 to crop the bottom ticker, but shifting down also drags
    // the visible window UP the frame, which left only 6.7% of the top cropped
    // and put YouTube's own title bar on screen: this round was rendering
    // "KTLA 5" over a clip whose answer is Los Angeles. layoutClip() now
    // guarantees the top crop on every round, so this no longer needs to fight
    // for it.
    //
    // The zoom is this aggressive because KTLA's station bug is burned into
    // the video pixels in the bottom-right corner, so unlike the YouTube
    // overlays it cannot be turned off, only cropped away. The small positive
    // shiftY sends the extra crop to the bottom where the bug and the ticker
    // are, while layoutClip()'s floor keeps the top covered. This is the most
    // compromised clip in the set (burned-in bug, chyron, AND captions) and is
    // the first one that should be replaced.
    youtubeId: "e9ugQlVnYdo",
    end: 9, zoom: 1.8, shiftY: 0.06,
    captions: true,
    lat: 34.0489, lng: -118.2590,
    answer: "Downtown Los Angeles, USA (7th St & S Hope St)"
  },
  {
    // First 19s is an anchor at the desk; dashcam starts at 20s. The red
    // chyron ("CRASH IN GOLDSBORO...") sits on every frame, so crop it out.
    // shiftY reduced from 0.08 for the same reason as the DTLA round: a
    // positive shift eats into the top crop that hides YouTube's title bar.
    youtubeId: "0-t-LOCVNeU",
    start: 20, zoom: 1.6, shiftY: 0.03,
    captions: true,
    lat: 35.365, lng: -78.010,
    answer: "Goldsboro, North Carolina, USA (US-70 & N Oak Forest Rd, approx.)"
  },
  {
    // Vertical Shorts upload, dashcam only. Impact ~8-11s.
    youtubeId: "r6FZXi43GEk",
    start: 4, end: 18, aspect: 9 / 16,
    captions: true,
    lat: 34.925, lng: -85.245,
    answer: "Fort Oglethorpe, Georgia, USA (Battlefield Pkwy/GA-2 & Dietz Rd, approx.)"
  },
  {
    // Raw dashcam, 10s, impact ~5s.
    youtubeId: "wVrZoCPfCFw",
    aspect: 22 / 15,
    lat: 42.680, lng: -91.955,
    answer: "Near Oelwein, Iowa, USA (Highway 3 & W Ave, Fayette Co., approx.)"
  },
  {
    // Thinkware customer submission, 46s total, but only the middle is footage:
    // it opens on a "The following footage is submitted by a Thinkware F750
    // user" title card (through ~8s) and closes on a THINKWARE logo card (up by
    // 41s). Both trimmed off. Impact is at ~34s, so this window is the approach
    // plus the crash and a couple of seconds of aftermath.
    // Burned-in OSD along the bottom is camera model, voltage and date, no
    // location, and the crop clears that band anyway.
    // Coordinates are the New Orleans city centroid (geocoded), since the title
    // gives the city but not the intersection. Fine at this scoring curve: a
    // couple of km costs almost nothing.
    youtubeId: "52BXL8ZFZgk",
    start: 24, end: 36,
    lat: 29.9561, lng: -90.0734,
    answer: "New Orleans, Louisiana, USA (approx.)"
  },
  {
    // Personal dashcam upload, 41s, no title card: footage from the first
    // frame. Still driving normally at 3s, debris across the intersection by
    // 24s, so the impact is somewhere between. The window is deliberately wide
    // around that rather than tight, since the exact moment has not been
    // pinned down; worth narrowing once someone watches it.
    // "FlubbinEpic" channel watermark sits top-left and the VIOFO OSD bottom
    // -right, neither naming a place, and both fall outside the crop.
    // Geocoded to the St. Petersburg centroid; the title names the city only.
    youtubeId: "My_--AivOJ0",
    start: 5, end: 30,
    lat: 27.7712, lng: -82.6340,
    answer: "St. Petersburg, Florida, USA (approx.)"
  },
  {
    // Added after review on 2026-11-19. ViralHog upload:
    // https://www.youtube.com/watch?v=1gvoPdBDwTM. Place from the description: "Occurred on June
    // 13, 2020 / Sheffield, England, UK". The uploader's licensing line names the city; the pin is
    // the city's center as the geocoder puts it.
    youtubeId: "1gvoPdBDwTM",
    start: 1.08, end: 12.42,
    lat: 53.3807, lng: -1.4702,
    answer: "Sheffield, England, UK (approx.)"
  },
  {
    // Added after review on 2026-11-20. ViralHog upload:
    // https://www.youtube.com/watch?v=1dJSfo8qKi4. Place from the description: "Occurred on April
    // 11, 2020 / Deptford, New Jersey, USA". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "1dJSfo8qKi4",
    start: 4, end: 46,
    lat: 39.8272, lng: -75.1236,
    answer: "Deptford, New Jersey, USA (approx.)"
  },
  {
    // Added after review on 2026-11-20. ViralHog upload:
    // https://www.youtube.com/watch?v=FD1sacdeW8E. Place from the description: "Occurred on
    // October 6, 2021 / Hardeeville, South Carolina, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "FD1sacdeW8E",
    start: 3.09, end: 35.51,
    lat: 32.2803, lng: -81.0726,
    answer: "Hardeeville, South Carolina, USA (approx.)"
  },
  {
    // Added after review on 2026-11-20. ViralHog upload:
    // https://www.youtube.com/watch?v=dO9wThKbc_c. Place from the description: "Occurred on March
    // 18, 2021 / Charlotte, North Carolina, USA". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "dO9wThKbc_c",
    start: 3.65, end: 41.95,
    lat: 35.2272, lng: -80.8431,
    answer: "Charlotte, North Carolina, USA (approx.)"
  },
  {
    // Added after review on 2026-11-21. ViralHog upload:
    // https://www.youtube.com/watch?v=E-E9ZBHaNVc. Place from the description: "Occurred on
    // October 8, 2021 / Memphis, Tennessee, USA". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "E-E9ZBHaNVc",
    start: 0.98, end: 11.22,
    lat: 35.146, lng: -90.0518,
    answer: "Memphis, Tennessee, USA (approx.)"
  },
  {
    // Added after review on 2026-11-21. ViralHog upload:
    // https://www.youtube.com/watch?v=ZVMD2bydo70. Place from the description: "Occurred on May
    // 12, 2017 / Orlando, Florida, USA". The uploader's licensing line names the city; the pin is
    // the city's center as the geocoder puts it.
    youtubeId: "ZVMD2bydo70",
    start: 1.31, end: 15.09,
    lat: 28.5421, lng: -81.379,
    answer: "Orlando, Florida, USA (approx.)"
  },
  {
    // Added after review on 2026-11-21. ViralHog upload:
    // https://www.youtube.com/watch?v=eWhfqoGXdOI. Place from the description: "Occurred on
    // November 30, 2020 / Randolph, Massachusetts, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "eWhfqoGXdOI",
    start: 0.91, end: 10.49,
    lat: 42.1626, lng: -71.0413,
    answer: "Randolph, Massachusetts, USA (approx.)"
  },
  {
    // Added after review on 2026-11-22. ViralHog upload:
    // https://www.youtube.com/watch?v=caygl-akn_A. Place from the description: "Occurred on July
    // 2, 2019 / Bakersfield, California, USA". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "caygl-akn_A",
    start: 0.84, end: 9.66,
    lat: 35.3739, lng: -119.0195,
    answer: "Bakersfield, California, USA (approx.)"
  },
  {
    // Added after review on 2026-11-22. ViralHog upload:
    // https://www.youtube.com/watch?v=GnBeyVPhfig. Place from the description: "Occurred on June
    // 24, 2021 / Los Angeles, California, USA". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "GnBeyVPhfig",
    start: 2.16, end: 24.84,
    lat: 34.0537, lng: -118.2428,
    answer: "Los Angeles, California, USA (approx.)"
  },
  {
    // Added after review on 2026-11-22. ViralHog upload:
    // https://www.youtube.com/watch?v=NcY79qNl_HI. Place from the description: "Occurred on March
    // 21, 2022 / Oshkosh, Wisconsin, USA". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "NcY79qNl_HI",
    start: 0.7, end: 8.1,
    lat: 44.0207, lng: -88.5409,
    answer: "Oshkosh, Wisconsin, USA (approx.)"
  },
  {
    // Added after review on 2026-11-23. ViralHog upload:
    // https://www.youtube.com/watch?v=Iwy_dTK2A6I. Place from the description: "Occurred on May 4,
    // 2017 / Amersham, UK". The uploader's licensing line names the city; the pin is the city's
    // center as the geocoder puts it.
    youtubeId: "Iwy_dTK2A6I",
    start: 4.38, end: 50.32,
    lat: 51.6767, lng: -0.6077,
    answer: "Amersham, UK (approx.)"
  },
  {
    // Added after review on 2026-11-23. ViralHog upload:
    // https://www.youtube.com/watch?v=h8yPEFVu38g. Place from the description: "Occurred on
    // November 3, 2018 / Cape Coral, Florida, USA". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "h8yPEFVu38g",
    start: 4.65, end: 53.45,
    lat: 26.5626, lng: -81.9439,
    answer: "Cape Coral, Florida, USA (approx.)"
  },
  {
    // Added after review on 2026-11-23. ViralHog upload:
    // https://www.youtube.com/watch?v=VH5CUsWaud0. Place from the description: "Occurred on
    // February 12, 2022 / Denver, Colorado, USA". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "VH5CUsWaud0",
    start: 1.12, end: 12.88,
    lat: 39.7392, lng: -104.9849,
    answer: "Denver, Colorado, USA (approx.)"
  },
  {
    // Added after review on 2026-11-24. ViralHog upload:
    // https://www.youtube.com/watch?v=Gx9KnebHBuU. Place from the description: "Occurred on May
    // 29, 2024 / Concord, California, USA". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "Gx9KnebHBuU",
    start: 1.75, end: 20.15,
    lat: 37.9769, lng: -122.0336,
    answer: "Concord, California, USA (approx.)"
  },
  {
    // Added after review on 2026-11-24. ViralHog upload:
    // https://www.youtube.com/watch?v=MbVB0D6SujA. Place from the description: "Johansen
    // Expressway, Fairbanks, Alaska". Continuous raw dashcam clip of a snowy multi-vehicle skid,
    // description names the exact road and city, overlay is only date/time/speed.
    youtubeId: "MbVB0D6SujA",
    lat: 64.853, lng: -147.722,
    answer: "Fairbanks, Alaska, USA (Johansen Expressway, approx.)"
  },
  {
    // Added after review on 2026-11-24. ViralHog upload:
    // https://www.youtube.com/watch?v=9goDsNCVRSY. Place from the description: "Volzhsky, Russia".
    // Single continuous collision-and-rollover event, overlay is just a device brand/model and
    // timestamp, description names the city.
    youtubeId: "9goDsNCVRSY",
    lat: 48.8126, lng: 44.7707,
    answer: "Volzhsky, Russia (approx.)"
  },
  {
    // Added after review on 2026-11-25. ViralHog upload:
    // https://www.youtube.com/watch?v=Bp9HflfnRLo. Place from the description: "Acton, California,
    // USA". Short truck-cam clip of a single u-turn crash, only a date/time stamp on screen,
    // description names the city.
    youtubeId: "Bp9HflfnRLo",
    lat: 34.497, lng: -118.1709,
    answer: "Acton, California, USA (approx.)"
  },
  {
    // Added after review on 2026-11-25. ViralHog upload:
    // https://www.youtube.com/watch?v=gy5CQHXG-ZI. Place from the description: "Duke Street,
    // Durham (NC)". Description names an exact street and city, frames show no overlay text at
    // all.
    youtubeId: "gy5CQHXG-ZI",
    lat: 35.996, lng: -78.8997,
    answer: "Durham, North Carolina, USA (Duke Street, approx.)"
  },
  {
    // Added after review on 2026-11-25. ViralHog upload:
    // https://www.youtube.com/watch?v=dwDtdlcmi24. Place from the description: "San Jose,
    // California, USA". Single continuous residential-street crash, only a date/time stamp on
    // screen, description names the city.
    youtubeId: "dwDtdlcmi24",
    lat: 37.3382, lng: -121.8863,
    answer: "San Jose, California, USA (approx.)"
  },
  {
    // Added after review on 2026-11-26. ViralHog upload:
    // https://www.youtube.com/watch?v=3MWY2-7fq3c. Place from the description: "Occurred on July
    // 7, 2021 / Itapolis, Sao Paulo, Brazil". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "3MWY2-7fq3c",
    start: 4.58, end: 52.72,
    lat: -21.5958, lng: -48.8123,
    answer: "Itapolis, Sao Paulo, Brazil (approx.)"
  },
  {
    // Added after review on 2026-11-26. ViralHog upload:
    // https://www.youtube.com/watch?v=MbdzF4GdZv0. Place from the description: "Occurred on April
    // 26, 2025 / Langley, British Columbia, Canada". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "MbdzF4GdZv0",
    start: 2, end: 23,
    lat: 49.1039, lng: -122.657,
    answer: "Langley, British Columbia, Canada (approx.)"
  },
  {
    // Added after review on 2026-11-26. ViralHog upload:
    // https://www.youtube.com/watch?v=l3n7OdHHOGs. Place from the description: "Occurred on August
    // 10, 2018 / Jasper, Alberta, Canada". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "l3n7OdHHOGs",
    start: 4.8, end: 55.2,
    lat: 52.8752, lng: -118.0824,
    answer: "Jasper, Alberta, Canada (approx.)"
  },
  {
    // Added after review on 2026-11-27. ViralHog upload:
    // https://www.youtube.com/watch?v=qc8xWhPBa4Y. Place from the description: "Occurred on
    // November 11, 2019 / Apple Valley, California, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "qc8xWhPBa4Y",
    start: 2.35, end: 27.05,
    lat: 34.5008, lng: -117.1859,
    answer: "Apple Valley, California, USA (approx.)"
  },
  {
    // Added after review on 2026-11-27. ViralHog upload:
    // https://www.youtube.com/watch?v=dZmZhB3isxE. Place from the description: "Occurred on
    // November 4, 2022 / Lakewood, Colorado, USA". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "dZmZhB3isxE",
    start: 3.66, end: 42.14,
    lat: 39.7086, lng: -105.0847,
    answer: "Lakewood, Colorado, USA (approx.)"
  },
  {
    // Added after review on 2026-11-27. ViralHog upload:
    // https://www.youtube.com/watch?v=kRhDxaDrkLs. Place from the description: "Occurred on
    // September 1, 2020 / Dallas, Texas, USA". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "kRhDxaDrkLs",
    start: 2.78, end: 32.02,
    lat: 32.7763, lng: -96.7969,
    answer: "Dallas, Texas, USA (approx.)"
  },
  {
    // Added after review on 2026-11-28. Newsflare upload:
    // https://www.youtube.com/watch?v=HycC1cy3hqw. Place from the description: "Occurred on August
    // 7, 2025 / Fort Collins, Colorado, USA". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "HycC1cy3hqw",
    start: 1.55, end: 17.85,
    lat: 40.5872, lng: -105.077,
    answer: "Fort Collins, Colorado, USA (approx.)"
  },
  {
    // Added after review on 2026-11-28. ViralHog upload:
    // https://www.youtube.com/watch?v=ubQyezKtxbo. Place from the description: "Occurred on May
    // 10, 2023 / Cumming, Georgia, USA". The uploader's licensing line names the city; the pin is
    // the city's center as the geocoder puts it.
    youtubeId: "ubQyezKtxbo",
    start: 2.14, end: 24.66,
    lat: 34.2073, lng: -84.1402,
    answer: "Cumming, Georgia, USA (approx.)"
  },
  {
    // Added after review on 2026-11-28. ViralHog upload:
    // https://www.youtube.com/watch?v=ZtWTO9nKgi8. Place from the description: "Occurred on
    // September 21, 2017 / La Habra, California, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "ZtWTO9nKgi8",
    start: 4.32, end: 49.68,
    lat: 33.9316, lng: -117.9455,
    answer: "La Habra, California, USA (approx.)"
  },
  {
    // Added after review on 2026-11-29. ViralHog upload:
    // https://www.youtube.com/watch?v=6Y8rUoqU4_s. Place from the description: "Occurred on
    // February 13, 2018 / Lysterfield, Victoria, Australia". The uploader's licensing line names
    // the city; the pin is the city's center as the geocoder puts it.
    youtubeId: "6Y8rUoqU4_s",
    start: 2.41, end: 27.69,
    lat: -37.9349, lng: 145.3018,
    answer: "Lysterfield, Victoria, Australia (approx.)"
  },
  {
    // Added after review on 2026-11-29. ViralHog upload:
    // https://www.youtube.com/watch?v=xvHRBaFrSV4. Place from the description: "Occurred on July
    // 30, 2024 / Subang Jaya, Malaysia". The uploader's licensing line names the city; the pin is
    // the city's center as the geocoder puts it.
    youtubeId: "xvHRBaFrSV4",
    start: 0.88, end: 10.12,
    lat: 3.0515, lng: 101.5823,
    answer: "Subang Jaya, Malaysia (approx.)"
  },
  {
    // Added after review on 2026-11-29. ViralHog upload:
    // https://www.youtube.com/watch?v=4dt_8jyU_Cc. Place from the description: "Occurred on
    // February 23, 2018 / Eau Claire, Wisconsin, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "4dt_8jyU_Cc",
    start: 1.28, end: 14.72,
    lat: 44.8113, lng: -91.4985,
    answer: "Eau Claire, Wisconsin, USA (approx.)"
  },
  {
    // Added after review on 2026-11-30. ViralHog upload:
    // https://www.youtube.com/watch?v=yfvX9rTz6d8. Place from the description: "Occurred on
    // January 1, 2020 / Phoenix, Arizona, USA". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "yfvX9rTz6d8",
    start: 2.56, end: 29.44,
    lat: 33.4484, lng: -112.0741,
    answer: "Phoenix, Arizona, USA (approx.)"
  },
  {
    // Added after review on 2026-11-30. Vinay Goel upload:
    // https://www.youtube.com/watch?v=PLb-XNCJvZA. Place from the title: "Houston Texas USA".
    // Night highway dashcam clip with only a date/time stamp on screen; title/description plainly
    // name Houston, Texas, with no chyrons, logos, or legible signs in any frame.
    youtubeId: "PLb-XNCJvZA",
    lat: 29.7604, lng: -95.3698,
    answer: "Houston, Texas, USA (approx.)"
  },
  {
    // Added after review on 2026-11-30. Newsflare upload:
    // https://www.youtube.com/watch?v=gPVdxyv-3ak. Place from the title: "Orillia, Ontario,
    // Canada". Newsflare licensing upload names Orillia, ON directly; frames show only a
    // translucent 'newsflare' watermark over a plain intersection, no street names or station
    // graphics.
    youtubeId: "gPVdxyv-3ak",
    end: 45,
    lat: 44.6085, lng: -79.4197,
    answer: "Orillia, Ontario, Canada (approx.)"
  },
  {
    // Added after review on 2026-12-01. ViralHog upload:
    // https://www.youtube.com/watch?v=7cxfmGsnTWg. Place from the description: "Ladner, British
    // Columbia, Canada". ViralHog's standard licensing line names Ladner, BC exactly; all six
    // frames show a quiet suburban intersection with no signage, logos, or text naming a place.
    youtubeId: "7cxfmGsnTWg",
    lat: 49.0847, lng: -123.0765,
    answer: "Ladner, British Columbia, Canada (approx.)"
  },
  {
    // Added after review on 2026-12-01. ViralHog upload:
    // https://www.youtube.com/watch?v=sT1dgB2-tLA. Place from the description: "Route 67 near
    // Milton, New York. The crossing street at that traffic light is Middle Line Road.". The truck
    // driver's own account in the description pins the exact intersection (Route 67 & Middle Line
    // Road) near Milton, NY; on-screen text is only a GARMIN brand mark and a date/time stamp.
    youtubeId: "sT1dgB2-tLA",
    lat: 43.0023, lng: -73.8512,
    answer: "Milton, New York, USA (Route 67 & Middle Line Road, approx.)"
  },
  {
    // Added after review on 2026-12-01. ViralHog upload:
    // https://www.youtube.com/watch?v=t5zy-Pf-pkc. Place from the description: "Syracuse, New
    // York, USA". ViralHog description names Syracuse, NY directly; frames show only a stopped
    // truck, a traffic signal, and a parking lot with no legible signage.
    youtubeId: "t5zy-Pf-pkc",
    lat: 43.0481, lng: -76.1474,
    answer: "Syracuse, New York, USA (approx.)"
  },
  {
    // Added after review on 2026-12-02. ViralHog upload:
    // https://www.youtube.com/watch?v=r5iBLRDareE. Place from the description: "Philadelphia,
    // Pennsylvania, USA". ViralHog description names Philadelphia, PA directly; frames show a
    // generic multi-lane intersection with no legible storefront or street signage.
    youtubeId: "r5iBLRDareE",
    lat: 39.9526, lng: -75.1652,
    answer: "Philadelphia, Pennsylvania, USA (approx.)"
  },
  {
    // Added after review on 2026-12-02. ViralHog upload:
    // https://www.youtube.com/watch?v=ToICIbV5ZZ0. Place from the description: "Occurred on May 8,
    // 2018 / Melbourne, Victoria, Australia". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "ToICIbV5ZZ0",
    start: 2.86, end: 32.84,
    lat: -37.8142, lng: 144.9632,
    answer: "Melbourne, Victoria, Australia (approx.)"
  },
  {
    // Added after review on 2026-12-02. ViralHog upload:
    // https://www.youtube.com/watch?v=1yevIzlTjzU. Place from the description: "Occurred on
    // September 21, 2024 / Santa Monica, California, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "1yevIzlTjzU",
    start: 2.64, end: 30.36,
    lat: 34.0195, lng: -118.4912,
    answer: "Santa Monica, California, USA (approx.)"
  },
  {
    // Added after review on 2026-12-03. ViralHog upload:
    // https://www.youtube.com/watch?v=-DazKOqoYeY. Place from the description: "Occurred on April
    // 3, 2024 / Seattle, Washington, USA". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "-DazKOqoYeY",
    start: 8.02, end: 92.18,
    lat: 47.6038, lng: -122.3301,
    answer: "Seattle, Washington, USA (approx.)"
  },
  {
    // Added after review on 2026-12-03. ViralHog upload:
    // https://www.youtube.com/watch?v=q21ca4_G4I8. Place from the description: "Occurred on May 3,
    // 2021 / Charlotte, North Carolina, USA". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "q21ca4_G4I8",
    start: 2.18, end: 25.02,
    lat: 35.2272, lng: -80.8431,
    answer: "Charlotte, North Carolina, USA (approx.)"
  },
  {
    // Added after review on 2026-12-03. ViralHog upload:
    // https://www.youtube.com/watch?v=N4qGtP_JDxE. Place from the description: "Occurred on May
    // 21, 2022 / Tucson, Arizona, USA". The uploader's licensing line names the city; the pin is
    // the city's center as the geocoder puts it.
    youtubeId: "N4qGtP_JDxE",
    start: 2.72, end: 31.28,
    lat: 32.2229, lng: -110.9748,
    answer: "Tucson, Arizona, USA (approx.)"
  },
  {
    // Added after review on 2026-12-04. ViralHog upload:
    // https://www.youtube.com/watch?v=sTslJQMeelY. Place from the description: "Occurred on
    // December 6, 2017 / Corpus Christi, Texas, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "sTslJQMeelY",
    start: 4.78, end: 55.02,
    lat: 27.7635, lng: -97.4033,
    answer: "Corpus Christi, Texas, USA (approx.)"
  },
  {
    // Added after review on 2026-12-04. ViralHog upload:
    // https://www.youtube.com/watch?v=GUBQ3vOmjGQ. Place from the description: "Occurred on
    // September 28, 2023 / Montebello, California, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "GUBQ3vOmjGQ",
    start: 2.63, end: 30.27,
    lat: 34.0159, lng: -118.112,
    answer: "Montebello, California, USA (approx.)"
  },
  {
    // Added after review on 2026-12-04. ViralHog upload:
    // https://www.youtube.com/watch?v=MTJYD5eHEng. Place from the description: "Occurred on
    // October 23, 2020 / Budapest, Hungary". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "MTJYD5eHEng",
    start: 8.69, end: 99.91,
    lat: 47.4979, lng: 19.0402,
    answer: "Budapest, Hungary (approx.)"
  },
  {
    // Added after review on 2026-12-05. ViralHog upload:
    // https://www.youtube.com/watch?v=kpfSpyD6PY0. Place from the description: "Occurred on July
    // 30, 2021 / Kanata, Ontario, Canada". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "kpfSpyD6PY0",
    start: 2.15, end: 24.75,
    lat: 45.3128, lng: -75.8941,
    answer: "Kanata, Ontario, Canada (approx.)"
  },
  {
    // Added after review on 2026-12-05. ViralHog upload:
    // https://www.youtube.com/watch?v=0nOhAHugqSQ. Place from the description: "Occurred on
    // September 28, 2025 / Wheaton, Illinois, USA". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "0nOhAHugqSQ",
    start: 1.3, end: 14.9,
    lat: 41.8647, lng: -88.1102,
    answer: "Wheaton, Illinois, USA (approx.)"
  },
  {
    // Added after review on 2026-12-05. ViralHog upload:
    // https://www.youtube.com/watch?v=8Pg_odPdEHE. Place from the description: "Occurred on
    // January 20, 2018 / Riverview, Queensland, Australia". The uploader's licensing line names
    // the city; the pin is the city's center as the geocoder puts it.
    youtubeId: "8Pg_odPdEHE",
    start: 3.27, end: 37.63,
    lat: -27.5955, lng: 152.8459,
    answer: "Riverview, Queensland, Australia (approx.)"
  },
  {
    // Added after review on 2026-12-06. ViralHog upload:
    // https://www.youtube.com/watch?v=3nvNWTDTwq4. Place from the description: "Occurred on
    // October 17, 2021 / Indianapolis, Indiana, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "3nvNWTDTwq4",
    start: 2.4, end: 27.6,
    lat: 39.7683, lng: -86.1584,
    answer: "Indianapolis, Indiana, USA (approx.)"
  },
  {
    // Added after review on 2026-12-06. ViralHog upload:
    // https://www.youtube.com/watch?v=i0N8l-t1XnU. Place from the description: "Occurred on
    // September 3, 2023 / Sydney, New South Wales, Australia". The uploader's licensing line names
    // the city; the pin is the city's center as the geocoder puts it.
    youtubeId: "i0N8l-t1XnU",
    start: 4.82, end: 55.48,
    lat: -33.8698, lng: 151.2083,
    answer: "Sydney, New South Wales, Australia (approx.)"
  },
  {
    // Added after review on 2026-12-06. ViralHog upload:
    // https://www.youtube.com/watch?v=dsJdP6nIVhQ. Place from the description: "Occurred on August
    // 9, 2019 / Aventura, Florida, USA". The uploader's licensing line names the city; the pin is
    // the city's center as the geocoder puts it.
    youtubeId: "dsJdP6nIVhQ",
    start: 2.21, end: 25.39,
    lat: 25.9565, lng: -80.1392,
    answer: "Aventura, Florida, USA (approx.)"
  },
  {
    // Added after review on 2026-12-07. Newsflare upload:
    // https://www.youtube.com/watch?v=WKLGBiQ8CAk. Place from the description: "Parrish, Florida".
    // Standalone Newsflare dashcam upload, only a Garmin date/time/speed stamp on screen, no
    // chyron, and the description names the town plainly.
    youtubeId: "WKLGBiQ8CAk",
    lat: 27.582, lng: -82.4302,
    answer: "Parrish, Florida, USA (approx.)"
  },
  {
    // Added after review on 2026-12-07. WooGlobe upload:
    // https://www.youtube.com/watch?v=z83OI67DMiY. Place from the description: "the city of
    // Naberezhnye Chelny on Prospekt Mira near the stop of Kampi". WooGlobe dashcam clip with no
    // on-screen location text, and the description names the city and street precisely.
    youtubeId: "z83OI67DMiY",
    end: 29,
    lat: 55.722, lng: 52.402,
    answer: "Naberezhnye Chelny, Tatarstan, Russia (Prospekt Mira, approx.)"
  },
  {
    // Added after review on 2026-12-07. David La upload:
    // https://www.youtube.com/watch?v=9A9ob5Mv3Yc. Place from the description: "Stockton,
    // California Hammer Lane @ Don/Meadow". Clean windshield dashcam footage of the crash with no
    // overlays beyond normal player UI, and the description gives an exact intersection.
    youtubeId: "9A9ob5Mv3Yc",
    lat: 37.9975, lng: -121.3055,
    answer: "Stockton, California, USA (Hammer Lane & Don/Meadow, approx.)"
  },
  {
    // Added after review on 2026-12-08. WooGlobe upload:
    // https://www.youtube.com/watch?v=h-Ln6srLRLk. Place from the description: "caught on camera
    // in Kaluga, 65 Let Pobedy street, Kaluga, Russia". WooGlobe upload with no captions or
    // chyron, and the description names the exact street and city.
    youtubeId: "h-Ln6srLRLk",
    end: 68,
    lat: 54.5049, lng: 36.2708,
    answer: "Kaluga, Kaluga Oblast, Russia (65 Let Pobedy St, approx.)"
  },
  {
    // Added after review on 2026-12-08. ViralHog upload:
    // https://www.youtube.com/watch?v=2wKjMMYwwrs. Place from the description: "Farmingdale, New
    // York, USA". ViralHog clip in the standard 'Occurred on / City, State, Country' format, clean
    // dashcam POV, only a small timestamp on screen.
    youtubeId: "2wKjMMYwwrs",
    lat: 40.7323, lng: -73.4457,
    answer: "Farmingdale, New York, USA (approx.)"
  },
  {
    // Added after review on 2026-12-08. ViralHog upload:
    // https://www.youtube.com/watch?v=CVjW-QUqAEk. Place from the description: "Denver, Colorado,
    // USA". ViralHog clip naming the city with no overlays beyond a timestamp/brand watermark, one
    // continuous scene on a bridge.
    youtubeId: "CVjW-QUqAEk",
    lat: 39.7392, lng: -104.9903,
    answer: "Denver, Colorado, USA (approx.)"
  },
  {
    // Added after review on 2026-12-09. ViralHog upload:
    // https://www.youtube.com/watch?v=NPJGTGyPC00. Place from the description: "Occurred on April
    // 18, 2023 / Scarborough, Ontario, Canada". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "NPJGTGyPC00",
    start: 1.99, end: 22.91,
    lat: 43.773, lng: -79.2576,
    answer: "Scarborough, Ontario, Canada (approx.)"
  },
  {
    // Added after review on 2026-12-09. ViralHog upload:
    // https://www.youtube.com/watch?v=RS2R6UdLJqw. Place from the description: "Occurred on
    // February 21, 2019 / Burnsville, Minnesota, USA". The uploader's licensing line names the
    // city; the pin is the city's center as the geocoder puts it.
    youtubeId: "RS2R6UdLJqw",
    start: 0.94, end: 10.76,
    lat: 44.7671, lng: -93.2774,
    answer: "Burnsville, Minnesota, USA (approx.)"
  },
  {
    // Added after review on 2026-12-09. ViralHog upload:
    // https://www.youtube.com/watch?v=SjnN9c7dfXo. Place from the description: "Occurred on June
    // 2, 2020 / San Diego, California, USA". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "SjnN9c7dfXo",
    start: 2.64, end: 30.36,
    lat: 32.7157, lng: -117.1638,
    answer: "San Diego, California, USA (approx.)"
  },
  {
    // Added after review on 2026-12-10. ViralHog upload:
    // https://www.youtube.com/watch?v=iZ3JPlE8v-w. Place from the description: "Occurred on
    // February 19, 2026 / Araraquara, Brazil". The uploader's licensing line names the city; the
    // pin is the city's center as the geocoder puts it.
    youtubeId: "iZ3JPlE8v-w",
    start: 2.11, end: 24.29,
    lat: -21.7887, lng: -48.1773,
    answer: "Araraquara, Brazil (approx.)"
  },
  {
    // Added after review on 2026-12-10. ViralHog upload:
    // https://www.youtube.com/watch?v=ge0aHjAug-w. Place from the description: "Occurred on April
    // 6, 2021 / Montgomery, Alabama, USA". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "ge0aHjAug-w",
    start: 3.92, end: 45.08,
    lat: 32.3777, lng: -86.3091,
    answer: "Montgomery, Alabama, USA (approx.)"
  },
  {
    // Added after review on 2026-12-10. ViralHog upload:
    // https://www.youtube.com/watch?v=4Knan5NRv9M. Place from the description: "Occurred on May
    // 2022 / Sheffield, England, UK". The uploader's licensing line names the city; the pin is the
    // city's center as the geocoder puts it.
    youtubeId: "4Knan5NRv9M",
    start: 3.33, end: 38.27,
    lat: 53.3807, lng: -1.4702,
    answer: "Sheffield, England, UK (approx.)"
  },
  {
    // Added after review on 2026-12-11. ViralHog upload:
    // https://www.youtube.com/watch?v=73W_KxPQU9I. Place from the description: "Occurred on June
    // 4, 2025 / Houston, Texas, USA". The uploader's licensing line names the city; the pin is the
    // city's center as the geocoder puts it.
    youtubeId: "73W_KxPQU9I",
    start: 1.93, end: 22.17,
    lat: 29.7589, lng: -95.3677,
    answer: "Houston, Texas, USA (approx.)"
  },
  {
    // Added after review on 2026-12-11. ViralHog upload:
    // https://www.youtube.com/watch?v=2zf59RoxDX4. Place from the description: "Occurred on May
    // 25, 2018 / Tingalpa, QLD, Australia". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "2zf59RoxDX4",
    start: 2.24, end: 25.76,
    lat: -27.4736, lng: 153.1251,
    answer: "Tingalpa, Queensland, Australia (approx.)"
  },
  {
    // Added after review on 2026-12-13. ViralHog upload:
    // https://www.youtube.com/watch?v=2eDc08ZWceU. Place from the description: "Occurred on March
    // 30, 2020 / Bloomington, Indiana, USA". The uploader's licensing line names the city; the pin
    // is the city's center as the geocoder puts it.
    youtubeId: "2eDc08ZWceU",
    start: 1.68, end: 19.32,
    lat: 39.167, lng: -86.5343,
    answer: "Bloomington, Indiana, USA (approx.)"
  },
  {
    // Added after review on 2026-12-13. ViralHog upload:
    // https://www.youtube.com/watch?v=wP-t3rpdLjg. Place from the description: "Modbury, South
    // Australia, Australia". A single dashcam collision at a precisely named roundabout, with no
    // visible place-revealing text.
    youtubeId: "wP-t3rpdLjg",
    lat: -34.8327, lng: 138.6876,
    answer: "Modbury, South Australia, Australia (Smart Road & Reservoir Road)"
  },
  {
    // Added after review on 2026-12-13. ViralHog upload:
    // https://www.youtube.com/watch?v=fpQKMjuq9tA. Place from the description: "Newark, England".
    // A single continuous dashcam incident at the named Brownhills Roundabout, without visible
    // location text.
    youtubeId: "fpQKMjuq9tA",
    lat: 53.0924, lng: -0.7878,
    answer: "Newark-on-Trent, England, UK (Brownhills Roundabout, approx.)"
  },
  {
    // Added after review on 2026-12-15. ViralHog upload:
    // https://www.youtube.com/watch?v=mv0N1hikXK4. Place from the description: "Occurred on
    // February 28, 2019 / Doswell, Virginia, USA". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "mv0N1hikXK4",
    start: 2.64, end: 30.36,
    lat: 37.8601, lng: -77.4641,
    answer: "Doswell, Virginia, USA (approx.)"
  },
  {
    // Added after review on 2026-12-16. ViralHog upload:
    // https://www.youtube.com/watch?v=kTXpfTXH1mk. Place from the description: "Occurred on
    // February 24, 2018 / Paranaque, Philippines". The uploader's licensing line names the city;
    // the pin is the city's center as the geocoder puts it.
    youtubeId: "kTXpfTXH1mk",
    start: 2.46, end: 28.24,
    lat: 14.5008, lng: 120.9915,
    answer: "Paranaque, Philippines (approx.)"
  },
  {
    // Added after review on 2026-12-16. ViralHog upload:
    // https://www.youtube.com/watch?v=XNdEW2NKgi4. Place from the description: "Occurred on
    // September 15, 2023 / Lillington, North Carolina, USA". The uploader's licensing line names
    // the city; the pin is the city's center as the geocoder puts it.
    youtubeId: "XNdEW2NKgi4",
    start: 1.78, end: 20.42,
    lat: 35.3991, lng: -78.8156,
    answer: "Lillington, North Carolina, USA (approx.)"
  }
];
