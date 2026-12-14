/* v3.10 optional "Go deeper" YouTube links on lesson scrolls.
   Never shown on First Americans (s1, s2). Optional, no stars, does not gate progress.
   Videos play in an in-game modal (youtube-nocookie.com IFrame API) at 1.25x.
   A small "Open on YouTube" link (https://www.youtube.com/watch?v=<id>, rel=noopener) is the fallback.
   v4.3.0: adds C.goDeeperNotes with primary-source verbatim quotes, exact dates, named sources,
   and a clear separation of contemporary records vs. later folklore. */
(function (C) {
  "use strict";
  function v(id, title, source, note) { return { yt: id, title: title, source: source, note: note || "" }; }
  function p(title, date, source, quote, recorded, folklore) {
    return { title: title, date: date, source: source, quote: quote, recorded: recorded, folklore: folklore };
  }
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

  C.goDeeperNotes = {
    s5: {
      pilgrims: [
        p(
          "The Mayflower Compact",
          "November 11, 1620 (Old Style; November 21, 1620 New Style)",
          "William Bradford, Of Plymouth Plantation (written 1630–1651), and Mourt's Relation (1622)",
          "covenant and combine ourselves together into a civil body politic, for our better ordering and preservation... enact, constitute, and frame, such just and equal laws, ordinances, acts, constitutions, and offices, from time to time, as shall be thought most meet and convenient for the general good of the colony; unto which we promise all due submission and obedience.",
          "Signed aboard the Mayflower in Cape Cod Harbor by 41 adult male passengers because they had landed north of their Virginia Company patent and needed a binding agreement to keep order.",
          "The title \"Mayflower Compact\" was coined later (Bradford called it a \"combination\"). The story of Pilgrims stepping onto \"Plymouth Rock\" was first recorded in 1741 by Elder Thomas Faunce, over 120 years later—neither Bradford nor Edward Winslow mentioned a rock."
        )
      ],
      selfgov5: [
        p(
          "Private Plots & Industry at Plymouth",
          "Spring 1623",
          "William Bradford, Of Plymouth Plantation",
          "This had very good success, for it made all hands very industrious, so as much more corn was planted than otherwise would have been by any means the Governor or any other could use",
          "Bradford recorded that after two years of shared-store farming produced shortages, assigning each family its own parcel of land in 1623 led to far more corn planted and harvested.",
          "Later retellings sometimes treat Plymouth's 1623 shift as a modern political debate rather than what Bradford described: a practical local change after near-starvation."
        )
      ]
    },
    s6: {
      newengland: [
        p(
          "The Fundamental Orders of Connecticut",
          "January 14, 1639 (Old Style; January 24, 1639 New Style)",
          "Quote: Thomas Hooker's sermon at Hartford, May 31, 1638, from the notes of Henry Wolcott Jr. (Collections of the Connecticut Historical Society, 1860). Also: Fundamental Orders of Connecticut (1639)",
          "the foundation of authority is laid, firstly, in the free consent of the people.",
          "Towns along the Connecticut River (Hartford, Windsor, and Wethersfield) adopted a written frame of government in January 1639 without citing a king, establishing elected magistrates and a General Court.",
          "Often called the world's first written constitution, though earlier charters and church covenants existed; its lasting significance is placing authority explicitly in the consent of the governed."
        )
      ]
    },
    s9: {
      lexington: [
        p(
          "Two Lanterns & the Midnight Ride",
          "April 18–19, 1775 (Revere's account written 1798; deposition 1775)",
          "Paul Revere, Letter to Jeremy Belknap (1798), Massachusetts Historical Society",
          "I agreed with a Col. Conant, and some other Gentlemen, that if the British went out by Water, we would shew two Lanthorns in the North Church Steeple; and if by Land, one, as a Signal",
          "Revere arranged the two lanterns himself to warn Charlestown that British troops were crossing the Charles River by boat; he was captured by a British patrol between Lexington and Concord, while William Dawes escaped and Dr. Samuel Prescott reached Concord.",
          "Henry Wadsworth Longfellow's 1861 poem \"Paul Revere's Ride\" popularized \"One if by land, and two if by sea\" and pictured Revere waiting for a signal and riding alone all the way to Concord."
        )
      ],
      decision: [
        p(
          "The Virginia Declaration of Rights",
          "June 12, 1776",
          "Virginia Declaration of Rights, drafted primarily by George Mason, adopted by the Fifth Virginia Convention (published in the Virginia Gazette, June 15, 1776)",
          "That all men are by nature equally free and independent, and have certain inherent rights, of which, when they enter into a state of society, they cannot, by any compact, deprive or divest their posterity; namely, the enjoyment of life and liberty, with the means of acquiring and possessing property, and pursuing and obtaining happiness and safety.",
          "Adopted unanimously in Williamsburg three weeks before July 4 and reprinted in Philadelphia newspapers while the Continental Congress met; Thomas Jefferson drew directly on Mason's June 12 text.",
          "Popular memory often credits Jefferson alone with inventing the phrasing of natural rights in July 1776, overlooking Mason's earlier Virginia declaration."
        )
      ],
      declaration: [
        p(
          "Drafting (July 2 & July 4) vs. the August 2 Signing",
          "July 2, July 4, July 19, and August 2, 1776",
          "Journals of the Continental Congress (1776), John Dunlap's July 4 broadside, and John Adams to Abigail Adams (July 3, 1776)",
          "Resolved, That the Declaration passed on the 4th, be fairly engrossed on parchment, with the title and stile of 'The unanimous declaration of the thirteen United States of America,' and that the same, when engrossed, be signed by every member of Congress.",
          "Congress voted for independence on July 2 (which Adams wrote on July 3 \"will be the most memorable Epocha, in the History of America\"), approved the edited text on July 4 (printed that night by John Dunlap with only John Hancock's and Charles Thomson's names), ordered the parchment copy on July 19, and most delegates signed on August 2, 1776.",
          "Later paintings—such as John Trumbull's 1818 Declaration of Independence (which actually shows the Committee of Five presenting the draft on June 28)—and folklore led many people to picture all 56 delegates signing the parchment together on July 4."
        )
      ],
      src9b: [
        p(
          "The Declaration of Independence (Dunlap Broadside)",
          "July 4, 1776",
          "In Congress, July 4, 1776: A Declaration by the Representatives of the United States of America (printed by John Dunlap, Philadelphia)",
          "We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness.",
          "Printed overnight on July 4–5, 1776 and sent to assemblies, committees, and General Washington's army to be read aloud; the surviving broadsides carry only John Hancock's and Charles Thomson's printed names.",
          "People often assume the famous handwritten parchment at the National Archives was signed on July 4; in fact that engrossed parchment was ordered on July 19 and signed by most delegates on August 2, 1776."
        )
      ]
    }
  };
})(window.GAME_CONTENT);
