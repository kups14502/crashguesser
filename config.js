// CrashGuessr site config: ad, affiliate and sponsor slots.
//
// EVERYTHING HERE IS OFF. Nothing loads, renders or calls out to a third party
// until `enabled` is true at the top AND the section's own `enabled` is true AND
// its required IDs are filled in. monetize.js reads this object and ignores any
// value that does not validate (wrong ID format, non-https URL).
//
// AdSense setup:
//   1. Run .tools/set-adsense-id.sh ca-pub-XXXXXXXXXXXXXXXX. It fills in
//      adsenseClient below, the google-adsense-account verification meta tag on
//      every page, and /ads.txt. Ads stay off; the meta tag is what AdSense's
//      site review checks.
//   2. Consent: AdSense's Privacy & messaging (a Google-certified CMP) shows the
//      EEA/UK/CH consent message and the US-states opt-out. It rides on the
//      adsbygoogle.js tag below, so it only appears once ads are switched on.
//   3. After approval: create the ad units, fill in slots, set both enabled
//      flags to true. privacy.html already covers AdSense.
//
// Affiliate links render with rel="sponsored" and a disclosure line under them
// (FTC rule). Sponsor links render with rel="sponsored" too.
window.CG_CONFIG = {
  monetization: {
    enabled: false,

    ads: {
      enabled: false,
      adsenseClient: '',   // e.g. 'ca-pub-0000000000000000'
      slots: {
        banner: '',        // page-bottom banner during play (320x50 on phones, 728x90 on desktop)
        final: '',         // responsive unit on the end-of-day score card
      },
    },

    affiliates: {
      enabled: false,
      heading: 'Dashcams we like',
      disclosure: 'Some links are affiliate links. We may earn a commission at no cost to you.',
      // { label: 'Camera name', url: 'https://...', note: 'one short line' }
      links: [],
    },

    sponsor: {
      enabled: false,
      name: '',            // shown as "Presented by <name>"
      url: '',             // https only
      tagline: '',         // one short line on the score card
      logo: '',            // optional https image URL, about 120x32
    },
  },
};
