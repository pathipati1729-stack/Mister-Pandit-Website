/** Everything about the site that is a decision rather than code. */
export default {
  origin: "https://misterpandit.com",
  name: "Mister Pandit",
  /** For search engines: the day the site opened, and the last day on which its texts were changed. */
  published: "2026-12-26",
  updated: "2026-12-26",
  /** Bing, Yandex and others read this key at /<key>.txt when we tell them about new pages (tools/tell-search-engines.mjs). */
  indexNowKey: "6f1c0a7d2be94f3f9a5d8c417e30b962",
  defaultLocale: "en",
  /** Languages that are finished enough to publish. */
  locales: ["en"],
  /** Shown first in the Panchangam before the visitor picks a place. */
  defaultPlace: { name: "Hyderabad", region: "Telangana", country: "IN", lat: 17.384, lon: 78.456, tz: "Asia/Kolkata" },
  /** Years in the festival list. The middle one is shown first. */
  festivalYears: [2026, 2027, 2028],
  /** Years that have a printed Telugu calendar with a page for every month. */
  calendarYears: [2027],
  /** Filled in only when they really exist. Empty values are never shown. */
  contact: { email: "", whatsapp: "" },
  social: { instagram: "", youtube: "", facebook: "" },
  stores: { android: "", ios: "", partnerAndroid: "" },
};
