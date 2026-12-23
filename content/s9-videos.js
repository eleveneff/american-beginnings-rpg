/* Level 9 lesson videos. Same format as s8-videos.js. Scrolls 1–4 (Lexington, Concord, the Second Congress, Bunker Hill) have files in
   assets/video/<key>.mp4 with sidecar .srt/.vtt captions, and so does scroll 5 (Common Sense, v3.11.1). Scrolls 6–7 (Lee's resolution, the Declaration) joined
   in v4.4.0. cueTimes come from the build plan; narration starts 0.5 s after each cue. */
(function () {
  var V = GAME_CONTENT.videos;
  V["s9-lexington"] = {
    title: "The Midnight Ride and Lexington Green",
    cueTimes: [0, 11.65, 20.57, 30.52, 38.12, 48.59], // narration starts 0.5 s after each cue
    cues: [
      "On **April 18, 1775**, General **Thomas Gage** sends troops to seize militia stores at **Concord**. Two lanterns in the **Old North Church** warn they are crossing by water.",
      "**Paul Revere** and **William Dawes** ride by different roads to spread the alarm. Dr. **Samuel Prescott** joins them on the road to Concord.",
      "A British patrol stops them. **Revere is captured**. **William Dawes** gets away, but does not reach Concord. **Samuel Prescott** jumps a stone wall and gets through.",
      "At dawn on **April 19**, about **70** men of the militia, under Captain **John Parker**, stand on **Lexington Green**.",
      "Major **John Pitcairn**'s regulars order them to disperse. A single shot rings out. No one knows who fired first. Then the regulars fire a volley, and charge.",
      "**Eight** Lexington men are killed, and ten are wounded. The regulars march on toward Concord. The war has begun."
    ],
    facts: [
      "Gage's written order told Lieutenant Colonel **Francis Smith** to seize and destroy stores, and not to plunder the inhabitants.",
      "The ride was a **team**, not one man. Prescott, not Revere, raised the alarm in Concord.",
      "Captain Parker's men were told not to fire unless fired upon.",
      "The first shot on the Green is still uncertain."
    ],
    check: [
      { q: "Who actually reached Concord and raised the alarm there?",
        choices: ["Dr. Samuel Prescott", "Paul Revere alone", "General Gage", "John Hancock"],
        explain: "Revere was captured; Dawes did not reach Concord." },
      { q: "How many Lexington militiamen were killed on the Green?",
        choices: ["Eight", "Seventy", "None", "About a thousand"],
        explain: "Ten more were wounded." }
    ],
    checkPool: [{"q": "What did General Gage's written order tell Lieutenant Colonel Francis Smith to do?", "choices": ["Seize and destroy military stores, and not plunder the inhabitants", "Burn every house from Boston to Albany", "Negotiate a peace treaty with France", "Arrest Benjamin Franklin in Philadelphia"], "explain": "Gage ordered Smith to destroy hidden supplies without looting townspeople."}, {"q": "What order did Captain Parker give his Lexington militiamen?", "choices": ["Not to fire unless fired upon", "To charge the British lines immediately", "To surrender their muskets at Boston Harbor", "To retreat south to New York City"], "explain": "Parker's men stood their ground under orders not to shoot first; who fired the first shot remains uncertain."}]
  };
  V["s9-concord"] = {
    title: "The North Bridge",
    cueTimes: [0, 8.23, 16.1, 24.0, 31.58, 40.65], // narration starts 0.5 s after each cue
    cues: [
      "At **Concord**, militia gather on a ridge above the **North Bridge**. British soldiers search the town, but most of the stores are already hidden.",
      "Smoke from burning gun carriages makes the militia fear the town is on fire. They march down toward the bridge.",
      "The British fire, killing two militiamen. The militia fire back. Emerson later called it the **shot heard round the world**.",
      "The regulars turn back toward **Boston**. Militia fire from stone walls, trees, and houses all along the road.",
      "By nightfall, the British have lost about **73** killed, plus many wounded and missing. The colonists have lost about **49** killed.",
      "Thousands of militiamen from many towns surround Boston. The **siege of Boston** has begun."
    ],
    facts: [
      "Most of the stores at Concord had already been **hidden**. The British found little.",
      "Colonial leaders at the bridge included Colonel **James Barrett** and Major **John Buttrick**.",
      "The running fight passed back through Lexington and **Menotomy** (today Arlington).",
      "The siege of Boston began in the days after April 19."
    ],
    check: [
      { q: "Where did colonial militia fire on British regulars in Concord?",
        choices: ["The North Bridge", "Faneuil Hall", "Breed's Hill", "Carpenters' Hall"],
        explain: "That fight began the British retreat to Boston." },
      { q: "About how many British soldiers were killed on April 19, 1775?",
        choices: ["About 73 killed (plus many wounded and missing)", "Eight", "None", "About 1,000"],
        explain: "Colonial losses were about 49 killed and 39 wounded." }
    ],
    checkPool: [{"q": "Why did British regulars find very few military supplies when they searched Concord?", "choices": ["Most of the stores had already been hidden", "Local merchants had sold them to Spain", "A fire had destroyed the town the night before", "The militia had never gathered supplies there"], "explain": "Advance warning let townspeople hide most powder, shot, and provisions before troops arrived."}, {"q": "What major military phase began in the days immediately after April 19, 1775?", "choices": ["The siege of Boston", "The siege of Detroit", "The battle of Quebec", "The Constitutional Convention"], "explain": "Thousands of New England militiamen surrounded British-held Boston, starting a long siege."}]
  };
  V["s9-second-congress"] = {
    title: "The Second Continental Congress",
    cueTimes: [0, 12.98, 22.26, 30.69, 41.59, 49.81], // narration starts 0.5 s after each cue
    cues: [
      "On **May 10, 1775**, the **Second Continental Congress** opens in the **Pennsylvania State House** in Philadelphia, now called **Independence Hall**. Its bell will not be called the **Liberty Bell** until the eighteen thirties.",
      "The First Congress had met at **Carpenters' Hall** in **1774**, and agreed to meet again in May. Now the shooting has started.",
      "Many delegates still hope for peace. But **Massachusetts** is already at war, and Congress must decide what to do about it.",
      "On **June 15**, Congress chooses **George Washington** of Virginia to command a new **Continental Army**. A Virginian leading a New England army shows this is a cause for all the colonies.",
      "Washington takes command at **Cambridge** on **July 3**. He finds plenty of courage, but short enlistments, and very little powder.",
      "Congress sends the **Olive Branch Petition**. It is a last appeal to the king for peace. King **George the Third** will not receive it, and declares the colonies in **rebellion**. Independence is still a year away."
    ],
    facts: [
      "The king declared the colonies in **rebellion** after rejecting the Olive Branch.",
      "Congress was not yet ready, in 1775, to vote for independence.",
      "Choosing Washington was a political act of **union** as well as a military choice.",
      "The State House, not Carpenters' Hall, was the meeting place of the Second Congress."
    ],
    check: [
      { q: "Where did the Second Continental Congress meet?",
        choices: ["The Pennsylvania State House in Philadelphia (Independence Hall)", "Carpenters' Hall", "Faneuil Hall", "The Old South Meeting House"],
        explain: "The First Congress had met at Carpenters' Hall in 1774." },
      { q: "Whom did Congress choose as commander of the Continental Army?",
        choices: ["George Washington", "Thomas Gage", "Thomas Paine", "John Hancock"],
        explain: "He took command in Cambridge on July 3, 1775." }
    ],
    checkPool: [{"q": "How did King George III respond to the Olive Branch Petition?", "choices": ["He rejected it and declared the colonies in rebellion", "He immediately signed the Declaration of Independence", "He repealed the Navigation Acts forever", "He invited George Washington to Parliament"], "explain": "The king's rejection pushed reluctant colonists closer to full separation."}, {"q": "Why was choosing George Washington as commander a political act of union too?", "choices": ["It brought a Virginian leader to command a mostly New England army", "It ended the boycott against British tea", "It moved the Congress from Philadelphia to Boston", "It dissolved every colonial assembly"], "explain": "Picking a respected Virginian showed the struggle belonged to all the colonies, North and South."}]
  };
  V["s9-bunker-hill"] = {
    title: "The Battle of Bunker Hill (Breed's Hill)",
    cueTimes: [0, 10.81, 18.54, 26.43, 35.73, 44.9], // narration starts 0.5 s after each cue
    cues: [
      "On the night of **June 16, 1775**, colonial troops are told to fortify **Bunker Hill**. Instead, they dig an earthen fort on **Breed's Hill**, closer to Boston.",
      "At dawn, British warships open fire. General **William Howe** lands more than **2,000** regulars on the peninsula.",
      "**Charlestown** is set ablaze. The regulars climb the hill in the summer heat, through long grass, in heavy packs and wool coats.",
      "Tradition says the order was, don't fire until you see the whites of their eyes. It may have been **Prescott** or **Putnam**. The point was to save scarce powder.",
      "Close, deadly volleys throw back the first two assaults, but the defenders' powder is nearly gone. On the third attack, the British take the fort with the bayonet.",
      "It is a British victory, at a terrible cost: about **1,000** British killed or wounded, and over **400** colonists, including Dr. **Joseph Warren**."
    ],
    facts: [
      "The battle is still called Bunker Hill, but it was fought on **Breed's Hill**.",
      "The famous order is traditional; it is given to Colonel **William Prescott** or General **Israel Putnam**.",
      "The British could not easily afford another such \"victory.\"",
      "The battle did not end the **siege of Boston**. The war went on."
    ],
    check: [
      { q: "Where was the Battle of Bunker Hill actually fought?",
        choices: ["On Breed's Hill, closer to Boston than Bunker Hill", "On Bunker Hill, exactly as planned", "On Lexington Green", "At the North Bridge"],
        explain: "The troops were told to fortify Bunker Hill but dug in on Breed's Hill." },
      { q: "Why did the British take the hill on the third assault?",
        choices: ["The colonial defenders ran out of powder", "The militia ran away at the first shot", "Washington ordered a retreat", "A storm flooded the redoubt"],
        explain: "It was a costly British victory: about 1,000 British killed or wounded." }
    ],
    checkPool: [{"q": "Which two colonial leaders are traditionally linked with the famous order to hold fire until seeing the whites of the enemy's eyes?", "choices": ["Colonel William Prescott or General Israel Putnam", "Richard Henry Lee or Thomas Paine", "James Barrett or John Buttrick", "Benjamin Franklin or John Adams"], "explain": "To save scarce gunpowder, the defenders waited until British troops were very close."}, {"q": "What strategic effect did the Battle of Bunker Hill have on the siege of Boston?", "choices": ["It did not end the siege—the war went on, and Britain could not afford many such costly 'victories'", "It ended the Revolutionary War immediately", "It forced the Continental Congress to disband", "It drove the British out of North America in one day"], "explain": "Though Britain took the hill on the third try, its heavy losses proved colonists would fight hard."}]
  };
  V["s9-common-sense"] = {
    title: "Common Sense",
    cueTimes: [0, 10.08, 19.7, 29.95, 39.73, 47.96], // narration starts 0.5 s after each cue
    cues: [
      "On **January 10, 1776**, a Philadelphia printer, **Robert Bell**, publishes a short pamphlet. Its title is **Common Sense**, and it carries no author's name.",
      "Its author is **Thomas Paine**, an English immigrant who reached Philadelphia only in 1774, with a letter of introduction from **Benjamin Franklin**.",
      "Paine writes in plain words that ordinary people can follow. A king who rules by birth, he says, is absurd. And a small island should not rule a whole continent.",
      "He argues that it is time to break with Britain and form an independent **republic**, a government with no king. He calls the British king the **royal brute of Britain**.",
      "**Common Sense** sells about **100,000** copies in its first three months, and is read aloud in taverns, camps, and homes.",
      "**Loyalists** call Paine a dangerous radical. But Common Sense has changed the question. It is no longer how to win English rights, but whether to remain under the king at all."
    ],
    facts: [
      "Paine was not a delegate in Congress; his pamphlet moved **public opinion**.",
      "A **republic** is a government without a king, based on law and the people.",
      "Many colonists were still hoping for peace when the pamphlet appeared.",
      "In 1775 Paine had already written an essay against **slavery** and the slave trade."
    ],
    check: [
      { q: "Who wrote Common Sense?",
        choices: ["Thomas Paine, an English immigrant", "Thomas Jefferson", "John Adams", "Benjamin Franklin"],
        explain: "It appeared in January 1776." },
      { q: "What did Common Sense argue the colonies should do?",
        choices: ["Become an independent republic and break with the king", "Send another Olive Branch Petition", "Pay the Stamp Tax", "Let only Massachusetts fight"],
        explain: "Paine said an island should not rule a continent." }
    ],
    checkPool: [{"q": "What is a republic, the form of government Thomas Paine championed?", "choices": ["A government without a king, based on law and the people", "A colony ruled directly by a royal governor", "An empire inherited by one royal family", "A system with no written laws or courts"], "explain": "Paine argued that Americans should govern themselves as a republic rather than obey a king."}, {"q": "What other important essay had Thomas Paine written in 1775 before Common Sense?", "choices": ["An essay against slavery and the slave trade", "A guide to growing rice in South Carolina", "A plan to divide lands with Portugal", "A speech supporting the Stamp Act"], "explain": "Before moving public opinion toward independence, Paine spoke out against slavery in 1775."}]
  };
  // v4.4.0: real narrated files (Gemini Bot, fact-checked). The audio was trimmed where the narration was wrong or unsourced, and the
  // cueTimes below match the trimmed files (see accuracy-log.md, v4.4.0). Narration starts about 0.5 s after each cue.
  V["s9-decision"] = {
    title: "Lee's Resolution and the Committee of Five",
    cueTimes: [0, 25.8, 51.87, 64.44, 89.47, 115.95],
    cues: [
      "By **June 1776**, American colonists had already fought for over a year, yet they still had not formally declared independence. On **June 7**, **Richard Henry Lee** of Virginia stood before Congress in Philadelphia and offered a historic resolution: that these United Colonies \"are, and of right ought to be, **free and independent States**.\"",
      "Some delegates from the middle colonies needed time to consult their assemblies back home, so Congress postponed the final vote for three weeks. Meanwhile, it appointed a **Committee of Five** to draft a formal declaration explaining their cause to a watching world: **Thomas Jefferson**, **John Adams**, **Benjamin Franklin**, **Roger Sherman**, and **Robert Livingston**.",
      "The committee asked **33-year-old Thomas Jefferson** of Virginia to write the first draft. Jefferson argued that freedom is not a gift from any king, but a birthright from the **Creator**.",
      "**John Adams** and **Benjamin Franklin** reviewed Jefferson's draft, tightening its prose and sharpening its argument. Choosing a Virginian to pen the document was also an act of statesmanship: it bound the southern colonies to New England's struggle, proving that thirteen distinct peoples were becoming **one nation** under shared moral principles.",
      "On **July 2, 1776**, Congress took the decisive step and **voted for independence**. Twelve colonies voted yes, while **New York** abstained pending new instructions, joining the unanimous cause days later. For the first time in modern history, a people grounded a new nation not on conquest or bloodline, but on **principle**.",
      "**John Adams** wrote to his wife **Abigail** that the second day of July would be celebrated forever as a day of deliverance, with solemn acts of devotion to **Almighty God**, bells, bonfires, and illuminations. He was off by two days, because Americans chose **July 4**, the day Congress adopted the Declaration itself."
    ],
    facts: [
      "The vote of **July 2** made the United States; **July 4** is the day the Declaration was adopted.",
      "Adams's famous letter to Abigail is dated **July 3, 1776**. He wrote that July 2 should be remembered \"by solemn Acts of Devotion to God Almighty,\" with bells, bonfires and illuminations.",
      "Lee's resolution was the formal claim to nationhood; New York joined the unanimous vote days later.",
      "Adams wanted a Virginian to draft the paper so the cause united North and South."
    ],
    check: [
      { q: "Who offered the June 7, 1776, resolution for independence?",
        choices: ["Richard Henry Lee of Virginia", "Thomas Paine", "John Hancock", "Paul Revere"],
        explain: "Congress then named the Committee of Five to draft a declaration." },
      { q: "On which date did Congress vote for independence?",
        choices: ["July 2, 1776", "July 4, 1776", "June 7, 1776", "April 19, 1775"],
        explain: "July 4 is when Congress adopted the Declaration that explained the vote." }
    ],
    checkPool: [{"q": "In his July 3, 1776, letter to Abigail Adams, which date did John Adams think would be celebrated as the birth of the nation?", "choices": ["July 2, the day Congress voted for independence", "July 4, the day the wording was adopted", "August 2, when most delegates signed", "June 7, when Lee made his motion"], "explain": "Adams believed July 2—with bells, bonfires, and solemn devotion—would be remembered forever."}, {"q": "Why did John Adams want a Virginian to draft the Declaration of Independence?", "choices": ["So the cause would unite North and South", "Because no New Englander could write in English", "Because Virginia refused to send delegates otherwise", "To avoid mentioning liberty or equality"], "explain": "Choosing Thomas Jefferson of Virginia helped bind North and South to the same cause."}]
  };
  V["s9-declaration"] = {
    title: "The Declaration of Independence",
    cueTimes: [0, 18.63, 32.54, 53.76, 71.61, 93.65, 115.19, 133.84, 154.58],
    cues: [
      "On **July 4, 1776**, Congress formally adopted the **Declaration of Independence**. President **John Hancock** signed the working copy first in a bold hand, while printer **John Dunlap** worked through the night to set **broadsides** for every town and camp.",
      "The Declaration opens with a profound appeal to the **Laws of Nature and of Nature's God**. The Founders anchored their cause in a higher moral order, above any earthly king or parliament.",
      "Then came words that reshaped human history: all men are **created equal**, **endowed by their Creator** with **unalienable Rights**, including **Life, Liberty, and the pursuit of Happiness**. Rooted in **Judeo-Christian** conviction, this meant human dignity is a gift from **God**.",
      "Unlike Old World monarchies, the Declaration taught that governments are instituted among Men, deriving their just powers from the **consent of the governed**. When a ruler tramples God-given rights, the people have a duty to build a just **republic**.",
      "In Part Two of the Declaration, Congress listed **27 specific grievances** against King **George III**. He had dissolved elected colonial assemblies, obstructed local courts, cut off colonial trade, quartered armed soldiers in peaceful towns, and waged open war against his own subjects.",
      "The Founders also faced a painful contradiction: roughly **one in five** people in the colonies was enslaved, and Congress **struck** Jefferson's clause condemning the **slave trade** to keep southern delegates united. Yet the Creator's standard of equality forged the moral weapon that later **ended slavery**.",
      "Turning to the final declaration, Congress appealed directly to God, calling upon the **Supreme Judge of the world** for the rectitude of their intentions. By the authority of the good people, they proclaimed the colonies **Free and Independent States**.",
      "Most of the **56 delegates** signed the formal engrossed parchment on **August 2**, knowing the personal risk. If the Revolution failed, every signer faced hanging as a traitor. Together they mutually pledged their **Lives, their Fortunes, and their sacred Honor**.",
      "Closing with a firm reliance on the protection of **divine Providence**, the Declaration launched an extraordinary experiment in **ordered liberty**. For the first time, a nation was born around a shared moral idea: that free people, accountable to **God** and law, can govern themselves."
    ],
    facts: [
      "Most delegates signed the formal copy on **August 2**, not on July 4.",
      "**56** men signed. The Declaration appeals to \"the **Supreme Judge of the world**\" and closes with \"a firm reliance on the protection of **divine Providence**.\"",
      "Hard truth: **Jefferson himself enslaved people**, even as he wrote that all men are created equal.",
      "About **one in five** people in the colonies was enslaved in 1776.",
      "The promise of equality is the nation's standard, and 1776 did not yet live up to it."
    ],
    check: [
      { q: "According to the Declaration, governments derive their just powers from what?",
        choices: ["The consent of the governed", "The king's divine right", "The richest landowners", "The British Parliament"],
        explain: "The Declaration says governments are instituted to secure rights given by the Creator, deriving their just powers from the consent of the governed." },
      { q: "What happened to Jefferson's clause blaming the king for the slave trade?",
        choices: ["Congress struck it out", "It became the first amendment", "George III agreed to it", "It opened the preamble"],
        explain: "South Carolina, Georgia, and some New England merchants would not accept it." }
    ],
    checkPool: [{"q": "On what date did most of the 56 delegates sign the formal engrossed copy of the Declaration?", "choices": ["August 2, 1776", "July 2, 1776", "July 4, 1776", "April 19, 1775"], "explain": "Congress adopted the text on July 4, while most delegates signed the parchment copy on August 2."}, {"q": "What hard truth does the video highlight about 1776 alongside the Declaration's promise of equality?", "choices": ["About one in five people in the colonies was enslaved, and Jefferson himself enslaved people", "Every single person in 1776 already had equal voting rights", "No colony allowed slavery after 1774", "The Declaration was written in secret and never published"], "explain": "The Declaration set the nation's enduring standard of equality, even though 1776 did not yet live up to it."}]
  };
  var A = { lexington: "s9-lexington", concord: "s9-concord", congress2: "s9-second-congress", bunker: "s9-bunker-hill", sense: "s9-common-sense", decision: "s9-decision", declaration: "s9-declaration" };
  GAME_CONTENT.videoAttach.s9 = A;
  GAME_CONTENT.sections.forEach(function (s) {
    if (s.id !== "s9") return;
    s.lessons.forEach(function (l) {
      var key = A[l.topic], v = key && V[key]; if (!v) return;
      l.videoKey = key; v.section = s.id; v.topic = l.topic;
      v.check.forEach(function (c, i) {
        c.id = key + "-q" + (i + 1); c.topic = l.topic; c.type = "mc"; c.fromVideo = key;
        if (!s.questions.some(function (q) { return q.id === c.id; })) s.questions.push(c);
      });
      if (v.checkPool) v.checkPool.forEach(function (c, i) {
        c.id = key + "-p" + (i + 1); c.topic = l.topic; c.type = "mc"; c.fromVideo = key;
      });
    });
  });
})();
