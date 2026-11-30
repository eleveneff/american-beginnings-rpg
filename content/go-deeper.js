/* v3.10 optional "Go deeper" YouTube links on lesson scrolls.
   Never shown on First Americans (s1, s2). Optional, no stars, does not gate progress.
   Videos play in an in-game modal (youtube-nocookie.com IFrame API) at 1.25x.
   A small "Open on YouTube" link (https://www.youtube.com/watch?v=<id>, rel=noopener) is the fallback. */
(function (C) {
  "use strict";
  function v(id, title, source, note) { return { yt: id, title: title, source: source, note: note || "" }; }
  C.goDeeper = {
    // Exploration (s3)
    s3: {
      columbus: [v("ux54IJ06uHg", "Columbus", "PragerU Kids")],
      afterColumbus: [v("ROKlajKmJTA", "Europeans Colonize the Americas", "Heimler")]
    },
    // English Colonies (s5, s6)
    s5: {
      plymouth: [v("a33Fuz8wKDA", "The First Thanksgiving", "PragerU")]
    },
    s6: {
      government: [v("WYGLv_prbFM", "The Governor's Palace", "Colonial Williamsburg")],
      dailylife: [v("_Ary51tmXgM", "Colonial Culture", "BRI")]
    },
    // French and Indian War (s7)
    s7: {
      rivalry: [v("qH7KRuW7E3o", "The French and Indian War", "Heimler")],
      war: [v("DTaZQC5oKYE", "The French and Indian War (animated map)", "American Battlefield Trust")],
      results: [
        v("0Ht2HpQRkns", "The Proclamation Line of 1763", "George Washington's Mount Vernon"),
        v("mnMb3q8sFfI", "The Road to Liberty", "PragerU")
      ]
    },
    // Road to Revolution (s8, s9)
    s8: {
      tea: [v("tHEF7_tmB9k", "The Boston Tea Party", "PragerU")],
      congress: [v("q8VMrSspbpA", "Patrick Henry", "Colonial Williamsburg")]
    },
    s9: {
      lexington: [
        v("itV7bU66F6A", "Lexington and Concord", "PragerU"),
        v("anW1Ta3rAeY", "The Gunpowder Incident", "Colonial Williamsburg")
      ],
      bunker: [
        v("0JLvRJzvOic", "The Revolutionary War (animated map)", "American Battlefield Trust"),
        v("iw_kwE5inEI", "We Fight to Be Free", "George Washington's Mount Vernon", "This film includes battle scenes.")
      ],
      sense: [v("oWpGe47SWNU", "Allen C. Guelzo on the American Founding", "PragerU")],
      declaration: [v("btHtBi02cKs", "The Declaration of Independence", "PragerU")]
    }
  };
})(window.GAME_CONTENT);
