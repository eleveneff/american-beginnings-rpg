/* v2: every lesson video is one entry here. Each entry has:
   - cueTimes (optional): start second for each cue in the narrated clip (or in the
     narration track for a placeholder fact tour).
   - audio (optional): narration track for a placeholder fact tour.
   - cues: 2-5 timed fact captions shown as a lower third while the video plays.
     They are spread evenly over the real video length, or play as a timed
     "fact tour" when the file is still a placeholder.
   - facts: the Key Facts card shown below the video.
   - check: 1-2 "What did you see?" questions, asked after the video. They pay
     stars and are also added to the section's trial pool, so they count toward
     mastery.
   - The file is always assets/video/<key>.mp4. Until a verified file is
     there, a placeholder runs the captions as a fact tour.
   attach maps a section and lesson topic to a key. Lessons that already have a
   videoKey (Section 5) are matched directly. Facts are written truth first. */
GAME_CONTENT.videos = {
  "s1-beringia": {
    title: "Crossing Beringia",
    cueTimes: [0, 5.53, 10.7, 17.84, 22.44, 28.33], // narration starts 0.5 s after each cue
    cues: [
      "Ice Age: glaciers held so much water that the sea dropped hundreds of feet.",
      "A land bridge, **Beringia**, joined **Siberia (Asia)** and **Alaska**.",
      "Many scientists think people crossed it more than **15,000 years ago**, hunting **mammoths** and other big game.",
      "Some may also have traveled **by boat along the Pacific coast**.",
      "As the ice melted, the sea rose and covered the bridge again, about **11,000 years ago**.",
      "Why it matters: these hardy pioneers became the **first peoples of the Americas**."
    ],
    facts: [
      "About **21,000 years ago**, the sea was about **400 feet (120 m)** lower than today.",
      "**Beringia** was a tundra land bridge between Siberia and Alaska, over **1,000 miles** wide from north to south.",
      "Many scientists think the first Americans arrived **more than 15,000 years ago**, on foot across Beringia, by boat along the coast, or both.",
      "They followed herds of **woolly mammoths, mastodons, and bison**.",
      "About **11,000 years ago** rising seas covered the bridge; today the **Bering Strait** is about **51 miles (82 km)** wide.",
      "Many Native nations also have their own origin stories that teach they have always lived in their homelands."
    ],
    check: [
      { q: "In the video, which two places did Beringia connect?",
        choices: ["Siberia (Asia) and Alaska (North America)", "Spain and Florida", "England and Virginia", "Africa and Brazil"],
        explain: "Beringia joined Asia and North America when sea levels were low." },
      { q: "What were the Ice Age hunters following across Beringia?",
        choices: ["Herds of big game such as woolly mammoths", "Spanish treasure ships", "Herds of cattle and sheep", "Trade caravans with camels"],
        explain: "Mammoths, mastodons, and bison were key food sources." }
    ],
    checkPool: [{"q": "About how much lower was the sea level 21,000 years ago during the Ice Age?", "choices": ["About 400 feet (120 m) lower", "About 40 feet (12 m) lower", "About 4,000 feet (1,200 m) lower", "About the same as today"], "explain": "Glaciers locked up so much water that seas dropped about 400 feet, exposing Beringia."}, {"q": "About how wide is the Bering Strait today where Beringia once stood?", "choices": ["About 51 miles (82 km)", "About 500 miles (800 km)", "About 5 miles (8 km)", "About 1,200 miles (1,900 km)"], "explain": "Rising seas covered the bridge about 11,000 years ago, leaving the 51-mile Bering Strait."}]
  },
  "s1-clovis-points": {
    title: "Clovis Points: Ice Age Ingenuity",
    cueTimes: [0, 6.35, 12.23, 18.25, 23.39], // narration starts 0.5 s after each cue
    cues: [
      "**Clovis points** are named for finds at **Blackwater Draw**, near **Clovis, New Mexico**, in the early **1930s**.",
      "Most scientists date them to about **13,000 years ago**, near the end of the Ice Age.",
      "Leaf-shaped, chipped from stone such as **chert**, with sharp edges and no notches.",
      "A groove at the base, the **flute**, let the point be tied to a **spear shaft**.",
      "Clovis points have been found with **mammoth bones**, so these hunters took **giant game**."
    ],
    facts: [
      "**Clovis points** are named for **Blackwater Draw**, near **Clovis, New Mexico**, found in 1929 and dug in **1932–1933**.",
      "They date to about **13,000 years ago**, near the end of the Ice Age.",
      "They are **leaf-shaped** and were **chipped from stone** such as **chert, jasper, or obsidian**.",
      "A groove at the base, the **flute**, let them be **tied to a spear shaft**.",
      "Clovis points have been found with **mammoth bones**, so hunters took large Ice Age animals.",
      "Why it matters: they show the **skill and ingenuity** of some of the earliest people in America."
    ],
    check: [
      { q: "What was the groove (flute) at the base of a Clovis point for?",
        choices: ["Tying the point to a spear shaft", "Holding a feather for decoration", "Pouring water", "Marking who owned it"],
        explain: "The flute helped hunters lash the stone point firmly to a wooden shaft." },
      { q: "Which animals did Clovis hunters use these points on?",
        choices: ["Large Ice Age animals such as mammoths and bison", "Horses and cattle brought by the Spanish", "Whales from canoes", "Chickens and pigs"],
        explain: "Clovis points have been found with mammoth and bison bones." }
    ],
    checkPool: [{"q": "Where were the first Clovis points discovered in 1929?", "choices": ["Blackwater Draw near Clovis, New Mexico", "Plymouth Harbor in Massachusetts", "Mesa Verde in Colorado", "Cahokia near St. Louis"], "explain": "The points take their name from Blackwater Draw, near Clovis, New Mexico."}, {"q": "Roughly how old are Clovis points?", "choices": ["About 13,000 years old", "About 1,300 years old", "About 500 years old", "About 100,000 years old"], "explain": "Clovis points date to about 13,000 years ago, near the end of the Ice Age."}]
  },
  "s1-paleo-indians": {
    title: "The Paleo-Indians: America's First Pioneers",
    cueTimes: [0, 9.83, 15.91, 23.36, 32.67], // narration starts 0.5 s after each cue
    cues: [
      "The first Americans are called **Paleo-Indians**. *Paleo* means **ancient**. They were **nomads**, moving from camp to camp.",
      "They hunted **woolly mammoths, mastodons, and bison**, and gathered **nuts, berries, and roots**.",
      "We learn about them from **archaeologists**, scientists who study **artifacts**: tools, beads, and other objects people made.",
      "At **Monte Verde**, in southern **Chile**, archaeologists found a camp about **14,500 years old**: older than Clovis.",
      "At **White Sands, New Mexico**, ancient footprints may be **21,000–23,000 years old**. Scientists are still testing the evidence."
    ],
    facts: [
      "The first Americans are called **Paleo-Indians**; *paleo* means **ancient**.",
      "They were **nomads** who followed herds and moved from camp to camp.",
      "They hunted **mammoths, mastodons, and bison** and gathered **nuts, berries, and roots**.",
      "**Archaeologists** study **artifacts** (objects people made) to learn about the past.",
      "**Monte Verde, Chile**: a camp about **14,500 years old**, widely accepted as **older than Clovis**.",
      "**White Sands, New Mexico**: footprints that may be **21,000–23,000 years old**; scientists are still testing that date.",
      "Why it matters: bold, resourceful pioneers spread across **two whole continents**."
    ],
    check: [
      { q: "Why is the Monte Verde site in southern Chile important?",
        choices: ["It is a camp about 14,500 years old, older than Clovis", "It is where the Aztec built Tenochtitlán", "It is the oldest Inca city", "It is where Columbus first landed"],
        explain: "Monte Verde shows that people had reached far into South America very early, before the Clovis culture." },
      { q: "What does an archaeologist study?",
        choices: ["Artifacts: tools, beads, and other objects people made", "Only living animals", "Stars and planets", "Modern laws and courts"],
        explain: "Archaeologists study artifacts to learn how people lived long ago." }
    ],
    checkPool: [{"q": "What does the word 'paleo' in Paleo-Indians mean?", "choices": ["Ancient", "Northern", "Farmer", "Seafarer"], "explain": "Paleo means ancient, referring to the earliest peoples of the Americas."}, {"q": "Why are footprints at White Sands, New Mexico, being closely studied by scientists?", "choices": ["They may be 21,000 to 23,000 years old", "They were left by Spanish explorers in 1540", "They prove pyramids were built in New Mexico", "They show horses lived in towns before 1000 CE"], "explain": "Scientists are still testing dates suggesting White Sands footprints could be 21,000–23,000 years old."}]
  },
  "s1-olmec-maya-aztec": {
    title: "Olmec, Maya, and Aztec",
    cueTimes: [0, 9.56, 16.48, 24.03, 33.02], // narration starts 0.5 s after each cue
    cues: [
      "About **3,000 years ago**, the **Olmec** of Mexico's Gulf Coast carved **giant stone heads**: the \"mother culture\" of Mesoamerica.",
      "The **Maya** built **stone pyramids** and great cities, such as **Tikal**, in southern Mexico and Central America.",
      "Maya scholars created **glyph writing**, a very accurate **calendar**, and used **zero** in math.",
      "In **1325**, the **Aztec** founded **Tenochtitlán** on an island in **Lake Texcoco**, where Mexico City stands today.",
      "Aztec farmers grew crops on **chinampas**, \"floating gardens.\" Their empire collected **tribute** from conquered peoples."
    ],
    facts: [
      "The **Olmec** (Gulf Coast of Mexico, about **3,000 years ago**) carved **giant stone heads** and are called the **\"mother culture\"** of Mesoamerica.",
      "The **Maya** built **stone pyramids** and cities such as **Tikal** (Classic Age, about **250–900 CE**).",
      "The Maya had **glyph writing**, a very accurate **calendar**, and the idea of **zero**.",
      "The **Aztec** founded **Tenochtitlán** in **1325** on an island in **Lake Texcoco** (today's **Mexico City**).",
      "**Chinampas** were \"floating gardens\" built up from the lake bed.",
      "The Aztec Empire collected **tribute** (payments) from conquered peoples.",
      "The page of glyphs shown is from the real **Dresden Codex**, one of the few Maya books that survive."
    ],
    check: [
      { q: "Which group is often called the \"mother culture\" of Mesoamerica?",
        choices: ["The Olmec", "The Aztec", "The Inca", "The Hohokam"],
        explain: "The Olmec came first, about 3,000 years ago, and later peoples borrowed their ideas." },
      { q: "What were chinampas?",
        choices: ["\"Floating gardens\" built up from a lake bed", "Rope bridges over canyons", "Knotted cords for keeping records", "Stone heads carved by the Olmec"],
        explain: "Aztec farmers built chinampas in Lake Texcoco to grow crops." }
    ],
    checkPool: [{"q": "Which mathematical concept did the Maya develop alongside glyph writing and an accurate calendar?", "choices": ["The idea of zero", "Roman numerals", "The metric system", "Arabic paper currency"], "explain": "The Classic Maya mastered glyph writing, accurate calendars, and the concept of zero."}, {"q": "Where did the Aztec found their capital city of Tenochtitlán in 1325?", "choices": ["On an island in Lake Texcoco", "High in the Andes Mountains", "Along the Gulf Coast rainforest", "On the bank of the Mississippi River"], "explain": "Tenochtitlán was built on an island in Lake Texcoco, where Mexico City stands today."}]
  },
  "s1-inca-empire": {
    title: "The Inca: Empire of the Andes",
    cueTimes: [0, 7.04, 17.57, 24.39, 32.87], // narration starts 0.5 s after each cue
    cues: [
      "The **Inca** built the **largest empire in the Americas**, along the **Andes Mountains**. Their capital was **Cusco**.",
      "In the **1400s**, the emperor **Pachacuti** expanded the empire. Inca roads stretched more than **20,000 miles**, with **rope bridges**.",
      "Inca engineers carved **terraces** into steep mountainsides to farm, and built **Machu Picchu**.",
      "No written alphabet: relay runners called **chasquis** carried messages and **quipus**, knotted, colored cords.",
      "Instead of paying taxes in money, people paid a **labor tax**, the **mit'a**, working on roads, farms, and buildings."
    ],
    facts: [
      "The **Inca** built the **largest empire in the Americas** along the **Andes Mountains** of South America.",
      "Their capital was **Cusco**.",
      "Emperor **Pachacuti** greatly expanded the empire in the **1400s**.",
      "Inca roads ran more than **20,000 miles**, with **rope bridges** over deep canyons.",
      "**Terraces** (flat steps) turned steep mountainsides into farmland; **Machu Picchu** still stands today.",
      "With no written alphabet, the Inca kept records on **quipus** (knotted, colored cords), carried by relay runners called **chasquis**.",
      "The **mit'a** was a **labor tax**: people worked on roads, farms, and buildings."
    ],
    check: [
      { q: "How did the Inca keep records without a written alphabet?",
        choices: ["With quipus, sets of knotted, colored cords", "With glyphs carved on pyramids", "With printed books", "With clay tablets"],
        explain: "Quipus used knots and colors to record numbers and information; chasquis carried them along Inca roads." },
      { q: "What was the Inca mit'a?",
        choices: ["A labor tax: work on roads, farms, and buildings", "A floating garden", "A type of rope bridge", "The Inca capital city"],
        explain: "Instead of paying money, people paid the government with their work." }
    ],
    checkPool: [{"q": "What was the capital city of the Inca Empire in the Andes?", "choices": ["Cusco", "Tenochtitlán", "Tikal", "Cahokia"], "explain": "Cusco was the capital of the vast Inca Empire along the Andes Mountains."}, {"q": "Who carried knotted-cord quipus along the Inca road system?", "choices": ["Relay runners called chasquis", "Mounted Spanish couriers", "Riverboat traders from the Amazon", "Pilgrim scribes from Cusco"], "explain": "Chasquis were relay runners who raced along more than 20,000 miles of Inca roads."}]
  },
  "s1-mound-builders": {
    title: "Mound Builders and Ancestral Puebloans",
    cueTimes: [0, 8.82, 19.94, 26.47, 34.71], // narration starts 0.5 s after each cue
    cues: [
      "In the **Ohio and Mississippi River valleys**, the **Adena**, **Hopewell**, and later **Mississippians** built huge earthen **mounds**.",
      "Around **1100**, **Cahokia**, near present-day St. Louis, may have held **10,000–20,000 people**. **Monks Mound** is the largest earthen mound in North America.",
      "In the **Arizona** desert, the **Hohokam** dug long **irrigation canals** to bring river water to their crops.",
      "In the **Four Corners**, **Ancestral Puebloans** built many-story stone **pueblos**, such as **Pueblo Bonito** at **Chaco Canyon**.",
      "Later they built **cliff dwellings** at **Mesa Verde**. Their descendants, the **Pueblo peoples**, live in the Southwest today."
    ],
    facts: [
      "The **Mound Builders** (**Adena**, **Hopewell**, and later **Mississippians**) built earthen mounds for burials and ceremonies.",
      "**Cahokia**, near present-day **St. Louis**, may have held **10,000–20,000 people** around **1100**.",
      "**Monks Mound** at Cahokia is the **largest earthen mound in North America** (about 100 feet tall).",
      "The **Hohokam** of **Arizona** dug long **irrigation canals** to water their crops.",
      "The **Ancestral Puebloans** of the **Four Corners** built **pueblos** such as **Pueblo Bonito** at **Chaco Canyon**, with hundreds of rooms.",
      "They later built **cliff dwellings** at **Mesa Verde**, such as **Cliff Palace** (1200s, about 150 rooms).",
      "Their descendants, the **Pueblo peoples**, still live in the Southwest today."
    ],
    check: [
      { q: "Which Mississippian city near present-day St. Louis may have held 10,000–20,000 people around 1100?",
        choices: ["Cahokia", "Tenochtitlán", "Cusco", "Tikal"],
        explain: "Cahokia's Monks Mound is the largest earthen mound in North America." },
      { q: "How did the Hohokam farm in the dry Arizona desert?",
        choices: ["They dug long irrigation canals to bring river water", "They built chinampas in a lake", "They waited for monsoon floods only", "They traded for all their food"],
        explain: "Hohokam canals carried river water to fields of corn, beans, squash, and cotton." }
    ],
    checkPool: [{"q": "What is the largest earthen mound in North America, located at Cahokia?", "choices": ["Monks Mound", "Cliff Palace", "Pueblo Bonito", "Mount Vernon"], "explain": "Monks Mound rises about 100 feet tall and is the largest earthen mound in North America."}, {"q": "What kind of homes did Ancestral Puebloans build at Mesa Verde in the 1200s?", "choices": ["Cliff dwellings such as Cliff Palace", "Wooden plank houses along the coast", "Snow houses for winter hunting", "Floating island gardens"], "explain": "Cliff Palace at Mesa Verde had about 150 rooms built into a cliff face."}]
  },
  "s2-culture-regions": {
    title: "Land Shapes Life: Culture Regions",
    cueTimes: [0, 6.58, 15.64, 22.69, 29.13], // narration starts 0.5 s after each cue
    cues: [
      "By the **1400s**, **millions** of Native Americans lived in North America, speaking **hundreds of languages**.",
      "Historians group them into **culture regions**. The land, climate, plants, and animals shaped food, homes, and clothing.",
      "In the far north **Arctic**, the **Inuit** hunted seals, whales, and caribou, using light skin boats called **kayaks**.",
      "In winter, Inuit hunters built **snow houses (igloos)** for shelter while they hunted on the ice.",
      "In the dry **Great Basin**, the **Shoshone** and **Ute** moved often, gathering seeds, nuts, and roots."
    ],
    facts: [
      "By the **1400s**, millions of Native Americans lived in North America, speaking **hundreds of languages**.",
      "A **culture region** is an area where groups shared similar ways of life because of their environment.",
      "The **Inuit** of the **Arctic** hunted seals, whales, and caribou and traveled in **kayaks**.",
      "Inuit hunters built **snow houses (igloos)** for shelter while hunting in winter.",
      "In the **Great Basin**, the **Shoshone** and **Ute** gathered seeds, nuts, and roots and hunted small animals."
    ],
    check: [
      { q: "What do historians call an area where groups shared similar ways of life because of their environment?",
        choices: ["A culture region", "A colony", "A confederacy", "A city-state"],
        explain: "Land, climate, plants, and animals shaped each culture region's food, homes, and clothing." },
      { q: "How did Inuit hunters travel on the Arctic waters?",
        choices: ["In light skin boats called kayaks", "In birchbark canoes with sails", "On horseback along the shore", "In large wooden ships"],
        explain: "Kayaks were light boats of skin stretched over a frame of wood or bone." }
    ],
    checkPool: [{"q": "What winter shelter did Inuit hunters build while hunting in the Arctic?", "choices": ["Snow houses (igloos)", "Adobe pueblos", "Bark-covered longhouses", "Cedar plank houses"], "explain": "Inuit hunters built snow houses (igloos) for shelter during winter hunting trips."}, {"q": "Which peoples of the Great Basin gathered seeds, nuts, and roots and hunted small animals?", "choices": ["The Shoshone and Ute", "The Haida and Tlingit", "The Cherokee and Choctaw", "The Mohawk and Seneca"], "explain": "In the dry Great Basin, groups such as the Shoshone and Ute adapted by gathering and small-game hunting."}]
  },
  "s2-pacific-northwest": {
    title: "The Pacific Northwest: People of the Cedar and Salmon",
    cueTimes: [0, 9.11, 14.97, 20.55, 29.54], // narration starts 0.5 s after each cue
    cues: [
      "Along the rainy **Pacific Northwest** coast, the **Kwakwaka'wakw**, **Haida**, and **Tlingit** found plenty of food: **salmon**, shellfish, whales, and berries.",
      "Giant **cedar** trees gave them wood for large **plank houses**, shared by related families.",
      "From a **single cedar log**, they carved **canoes** big enough to travel the ocean coast.",
      "They carved cedar **house posts** showing **family crests**. The very tall **totem poles** came later, mostly in the **1800s**.",
      "At a **potlatch**, a family held a great feast and **gave away gifts** to show its wealth and status."
    ],
    facts: [
      "Pacific Northwest peoples such as the **Kwakwaka'wakw (Kwakiutl)**, **Haida**, and **Tlingit** lived on salmon, shellfish, whales, and berries.",
      "Giant **cedar** trees gave wood for **plank houses** and ocean-going **canoes** carved from one log.",
      "Carved cedar **house posts** showed **family crests**; very tall freestanding **totem poles** came mostly in the **1800s**.",
      "At a **potlatch**, the host family held a feast and **gave gifts away** to show its wealth and status."
    ],
    check: [
      { q: "What happened at a potlatch?",
        choices: ["A family held a feast and gave gifts away", "Leaders voted on a new constitution", "Hunters raced horses", "Farmers planted the Three Sisters"],
        explain: "Giving gifts away at a potlatch showed a family's wealth and status." },
      { q: "Which tree gave Pacific Northwest peoples wood for plank houses and canoes?",
        choices: ["Cedar", "Palm", "Saguaro cactus", "Birch only"],
        explain: "Giant western red cedars grow in the rainy Northwest forests." }
    ],
    checkPool: [{"q": "What did the carved cedar house posts of Pacific Northwest homes display?", "choices": ["Family crests", "Harvest calendars for corn", "Routes across the Great Plains", "Names of Spanish governors"], "explain": "Carved cedar house posts displayed family crests; taller freestanding totem poles grew common mostly in the 1800s."}, {"q": "Which Pacific Northwest foods were central to peoples like the Haida and Tlingit?", "choices": ["Salmon, shellfish, whales, and berries", "Buffalo, wild rice, and maple sugar", "Corn, beans, and squash grown in deserts", "Wheat, cattle, and sheep"], "explain": "Rich coastal waters and forests supplied salmon, shellfish, whales, and berries."}]
  },
  "s2-great-plains": {
    title: "The Great Plains: People of the Buffalo",
    cueTimes: [0, 8.84, 17.29, 23.8, 32.0], // narration starts 0.5 s after each cue
    cues: [
      "On the wide grasslands of the **Great Plains**, the **Lakota**, **Cheyenne**, and **Comanche** depended on the **buffalo (bison)**.",
      "For centuries, Plains hunters had **no horses**. They hunted buffalo **on foot**, sometimes creeping close under wolf skins.",
      "They used nearly **every part**: meat for food, hides for clothing and shelters, and bones for tools.",
      "Many lived in **tepees**, cone-shaped homes of poles and hides. **Dogs** pulled loads on frames called **travois**.",
      "Then **horses, brought by the Spanish**, spread north in the **1600s and 1700s**, making hunting and travel much faster."
    ],
    facts: [
      "Plains peoples such as the **Lakota (Sioux)**, **Cheyenne**, and **Comanche** depended on the **buffalo (bison)**.",
      "**Before horses**, Plains hunters hunted buffalo **on foot**, and **dogs** pulled **travois** loads.",
      "They used nearly every part of the buffalo: meat, hides, and bones.",
      "**Tepees** of poles and hides could be packed up and moved quickly.",
      "**Horses brought by the Spanish** spread north in the **1600s–1700s** and changed Plains life."
    ],
    check: [
      { q: "Where did the Plains peoples' horses come from?",
        choices: ["The Spanish brought them; they spread north in the 1600s and 1700s", "They had always lived wild on the Plains", "The Inuit traded them south", "The English brought them to Plymouth"],
        explain: "Before the Spanish arrived, Plains hunters went on foot and used dogs to pull travois." },
      { q: "Why were tepees a good home for Plains peoples?",
        choices: ["They could be packed up and moved quickly", "They were built of stone to last forever", "They floated on rivers", "They were made of snow blocks"],
        explain: "Tepees of poles and buffalo hides moved with the people as they followed the herds." }
    ],
    checkPool: [{"q": "How did Plains hunters move heavy loads before horses reached the Plains?", "choices": ["Dogs pulled travois loads", "Boats carried goods up paved canals", "Donkeys pulled wheeled wagons", "Llamas carried packs over mountains"], "explain": "Before horses spread north in the 1600s–1700s, dogs pulled A-frame travois sleds."}, {"q": "Which three nations are named as Plains peoples who depended on the buffalo?", "choices": ["Lakota (Sioux), Cheyenne, and Comanche", "Hopi, Zuni, and Pueblo", "Haida, Tlingit, and Kwakiutl", "Cherokee, Creek, and Choctaw"], "explain": "The Lakota, Cheyenne, and Comanche used nearly every part of the buffalo for food, hides, and tools."}]
  },
  "s2-southwest": {
    title: "The Southwest: Pueblos, Kivas, and Corn",
    cueTimes: [0, 8.6, 14.55, 21.14, 27.62], // narration starts 0.5 s after each cue
    cues: [
      "In the dry **Southwest**, the **Hopi**, **Zuni**, and other **Pueblo peoples** farmed corn, beans, and squash, using careful methods to **save water**.",
      "They built homes of stone and **adobe**, sun-dried clay, and women plastered the walls smooth.",
      "Buildings shared by many families, several stories tall and reached by ladders, are called **pueblos**.",
      "A **kiva** is a round room, often underground, used for **religious ceremonies and meetings**.",
      "Later arrivals, the **Navajo (Diné)** and **Apache**, became skilled hunters and traders. After the Spanish came, the Navajo raised **sheep** and wove **wool**."
    ],
    facts: [
      "The **Hopi**, **Zuni**, and other **Pueblo peoples** farmed corn, beans, and squash with water-saving methods.",
      "They built with stone and **adobe** (sun-dried clay); many-family buildings are called **pueblos**.",
      "A **kiva** is a round, often underground room for ceremonies and meetings.",
      "The **Navajo (Diné)** and **Apache** arrived later; after the Spanish came, the Navajo raised **sheep** and wove **wool**."
    ],
    check: [
      { q: "What is a kiva?",
        choices: ["A round, often underground room for ceremonies and meetings", "A cedar canoe", "A buffalo-hide tent", "A shell-bead belt"],
        explain: "Pueblo peoples still use kivas for ceremonies today." },
      { q: "What were many-family adobe buildings in the Southwest called?",
        choices: ["Pueblos", "Longhouses", "Igloos", "Plank houses"],
        explain: "Pueblos were several stories tall and were reached by ladders." }
    ],
    checkPool: [{"q": "What is adobe, used by Pueblo peoples to build homes in the Southwest?", "choices": ["Sun-dried clay", "Carved cedar planks", "Woven buffalo hide", "Stacked river ice"], "explain": "Pueblo peoples built sturdy, multi-family homes from stone and sun-dried clay called adobe."}, {"q": "What animals did the Navajo (Diné) begin raising after the Spanish arrived?", "choices": ["Sheep, using their wool for weaving", "Reindeer for pulling sleds", "Camels for desert mail routes", "Dairy cattle for butter exports"], "explain": "After the Spanish brought sheep to the Southwest, the Navajo raised them and became famed weavers."}]
  },
  "s2-iroquois": {
    title: "Eastern Woodlands: The Iroquois Confederacy",
    cueTimes: [0, 7.04, 14.07, 23.08, 29.77], // narration starts 0.5 s after each cue
    cues: [
      "In the **Eastern Woodlands**, people hunted deer, fished, and farmed the **Three Sisters**: corn, beans, and squash.",
      "The **Iroquois (Haudenosaunee)** lived in **longhouses**, long bark-covered homes shared by several related families.",
      "Five nations, the **Mohawk, Oneida, Onondaga, Cayuga, and Seneca**, formed the **Iroquois Confederacy** under the **Great Law of Peace**.",
      "Women held real power. **Clan mothers** chose the male leaders, called **sachems**, and could remove them.",
      "**Wampum**, beads made from shells, was woven into **belts** to record agreements."
    ],
    facts: [
      "Eastern Woodlands peoples hunted deer, fished, and farmed the **Three Sisters** (corn, beans, squash).",
      "The **Iroquois (Haudenosaunee)** lived in bark-covered **longhouses** shared by related families.",
      "The **Mohawk, Oneida, Onondaga, Cayuga, and Seneca** formed the **Iroquois Confederacy** under the **Great Law of Peace** (later joined by the Tuscarora).",
      "**Clan mothers** chose the **sachems** (male leaders) and could remove them.",
      "**Wampum** shell-bead belts recorded agreements and were used in ceremonies."
    ],
    check: [
      { q: "Who chose the Iroquois sachems and could remove them?",
        choices: ["The clan mothers", "The Spanish governor", "The youngest warriors", "The English king"],
        explain: "Iroquois women held real political power through the clan mothers." },
      { q: "Which group of nations formed the Iroquois Confederacy?",
        choices: ["Mohawk, Oneida, Onondaga, Cayuga, and Seneca", "Hopi, Zuni, and Navajo", "Lakota, Cheyenne, and Comanche", "Haida, Tlingit, and Kwakwaka'wakw"],
        explain: "These five nations united under the Great Law of Peace; the Tuscarora joined later." }
    ],
    checkPool: [{"q": "What was the Great Law of Peace?", "choices": ["The founding agreement uniting the Iroquois Confederacy", "A Spanish treaty dividing South America", "A trade law passed by Parliament", "A rule requiring winter snow houses"], "explain": "The Mohawk, Oneida, Onondaga, Cayuga, and Seneca united under the Great Law of Peace."}, {"q": "How were wampum shell-bead belts used by the Iroquois?", "choices": ["To record agreements and honor ceremonies", "To measure ocean latitude", "To plow fields for winter wheat", "To waterproof cedar canoes"], "explain": "Wampum belts served as lasting records of treaties, agreements, and ceremonies."}]
  },
  "s2-southeast": {
    title: "The Southeast: Farming Towns and the Green Corn Ceremony",
    cueTimes: [0, 7.49, 13.46, 19.37, 26.4], // narration starts 0.5 s after each cue
    cues: [
      "In the warm, fertile **Southeast**, the **Cherokee**, the **Creek (Muscogee)**, and the **Choctaw** lived in **farming towns** along rivers.",
      "Women farmed fields of **corn, beans, and squash**, while men hunted deer and fished.",
      "Each town had a central **plaza** and a **council house**, where leaders met to make decisions.",
      "Each summer, many Southeastern peoples held the **Green Corn Ceremony**, to give thanks for the harvest and begin a new year.",
      "Towns played **stickball**, a fast team game. The **Cherokee, Muscogee, and Choctaw nations** are still thriving today."
    ],
    facts: [
      "The **Cherokee**, **Creek (Muscogee)**, and **Choctaw** lived in farming towns in the Southeast.",
      "Women farmed **corn, beans, and squash**; men hunted deer and fished.",
      "Each town had a central **plaza** and a **council house** where leaders met.",
      "The summer **Green Corn Ceremony** gave thanks for the harvest and began a new year.",
      "These nations still thrive today."
    ],
    check: [
      { q: "What was the Green Corn Ceremony?",
        choices: ["A summer ceremony giving thanks for the harvest and beginning a new year", "A buffalo hunt on horseback", "A gift-giving feast on the Pacific coast", "A winter igloo festival"],
        explain: "Many Southeastern peoples held it each summer when the new corn ripened." },
      { q: "Where did leaders in a Southeastern town meet to make decisions?",
        choices: ["In the council house by the central plaza", "In a kiva", "On a cedar canoe", "In a snow house"],
        explain: "The council house stood at the heart of the town." }
    ],
    checkPool: [{"q": "Which three farming nations of the Southeast are highlighted in the video?", "choices": ["Cherokee, Creek (Muscogee), and Choctaw", "Inuit, Shoshone, and Ute", "Lakota, Cheyenne, and Comanche", "Mohawk, Oneida, and Seneca"], "explain": "The Cherokee, Creek, and Choctaw lived in thriving farming towns across the Southeast."}, {"q": "In Southeastern farming towns, how were farming and hunting duties usually shared?", "choices": ["Women farmed corn, beans, and squash; men hunted deer and fished", "Only elders farmed while children fished", "Everyone traveled by kayak across frozen seas", "Men farmed rice while women sailed trading ships"], "explain": "Women tended the Three Sisters crops, while men hunted deer and fished nearby rivers."}]
  },
  "s1-early-maize": {
    title: "Early Maize: The Gift of Farming",
    cueTimes: [0, 5.37, 13.7, 20.52, 26.93], // narration starts 0.5 s after each cue
    cues: [
      "As the **Ice Age** ended, about 11,700 years ago, many giant animals such as mammoths died out, and people began to **farm**.",
      "In **Mexico's Balsas River valley**, starting about **9,000 years ago**, farmers developed **maize (corn)** from a wild grass called **teosinte**.",
      "Season after season they **saved seeds** from the best plants, and tiny wild ears grew into big **cobs**.",
      "Later farmers planted the **Three Sisters** together, **corn, beans, and squash**, which helped each other grow.",
      "Why it matters: a food **surplus** led to permanent **villages**, and later to cities and **civilizations**."
    ],
    facts: [
      "Maize was developed from **teosinte**, a wild grass of southern Mexico, about **9,000 years ago**.",
      "A teosinte ear holds only **5 to 12 kernels**, each sealed in a stony case; a maize ear can hold **500 or more**.",
      "Ancient maize cobs about **6,250 years old** were found in **Guilá Naquitz** cave in Oaxaca, Mexico.",
      "**Three Sisters:** corn stalks hold up beans, beans enrich the soil, and squash leaves shade out weeds.",
      "Maize farming spread north; after about **AD 900 to 1000** it became a major crop across much of what is now the eastern United States.",
      "Farming let people settle in one place, grow a surplus, and build civilizations."
    ],
    check: [
      { q: "Which three crops are the \"Three Sisters\"?",
        choices: ["Corn, beans, and squash", "Wheat, rice, and barley", "Potatoes, tomatoes, and peppers", "Tobacco, cotton, and indigo"],
        explain: "Native farmers planted them together in the same mounds." },
      { q: "Why did farming change how people lived?",
        choices: ["It let them stay in one place and grow extra food", "It made them move every few days", "It ended all trade", "It made hunting impossible"],
        explain: "A surplus of food supported permanent villages and growing populations." }
    ],
    checkPool: [{"q": "From which wild grass of southern Mexico was maize (corn) developed?", "choices": ["Teosinte", "Bluegrass", "Papyrus", "Barley"], "explain": "Ancient farmers selectively bred teosinte, which had only 5 to 12 tiny kernels per ear."}, {"q": "How do beans help corn and squash in the Three Sisters planting method?", "choices": ["Beans enrich the soil while corn stalks hold them up", "Beans block sunlight from reaching the corn", "Beans replace water during dry winters", "Beans keep horses away from the field"], "explain": "Corn supports beans, beans enrich the soil, and squash leaves shade out weeds."}]
  },
  "s5-jamestown-settlers": {
    title: "Jamestown: The Colony That Lasted",
    cueTimes: [0, 12.12, 23.92, 33.66, 45.29, 57.44, 69.34], // narration starts 0.5 s after each cue
    cues: [
      "In **April 1606**, **King James the First** granted a charter to the **Virginia Company of London**. That December, **three small ships** sailed from London with **105 settlers** bound for America.",
      "The **Susan Constant**, **Godspeed** and **Discovery** reached **Chesapeake Bay** in late April 1607. On **May 14**, **104 men and boys** came ashore beside a river they named the **James**.",
      "Within weeks they finished **James Fort**, a **triangle** of log walls with a lookout bulwark at each corner. Jamestown became the **first permanent English settlement** in America.",
      "Hard times came fast. Bad water and sickness killed **half the settlers** by fall. **Captain John Smith** ordered, **\"He that will not work shall not eat,\"** and traded with the **Powhatan** people for corn.",
      "In the winter of 1609, the **Starving Time**, about 300 people were in the fort and **only about 60 survived**. In **June 1610**, **Lord De La Warr** arrived with supplies, and the colony held on.",
      "About **1612**, **John Rolfe** began growing a sweeter **tobacco** that sold well in England. His **1614** marriage to **Pocahontas**, daughter of **Chief Powhatan**, brought several years of peace.",
      "In **1619**, America's **first elected assembly** met at Jamestown, the birth of **self-government**. More English women came to build families, and about **20 Africans** were brought here **against their will**."
    ],
    facts: [
      "In **1606**, **King James I** chartered the **Virginia Company of London** to plant a colony in America.",
      "The **Susan Constant**, **Godspeed** and **Discovery** carried **105 settlers**; **104 men and boys** landed at Jamestown on **May 14, 1607**.",
      "Jamestown was the **first permanent English settlement** in America, protected by the triangular **James Fort**.",
      "**Captain John Smith's** rule, **\"He that will not work shall not eat,\"** and trade with the **Powhatan** helped the colony survive.",
      "In the **Starving Time** (winter **1609–1610**), only **about 60 of some 300** people in the fort survived; **Lord De La Warr's** arrival in **June 1610** saved the colony.",
      "In **1619**, the **General Assembly**, the **first elected lawmaking body** in English America, met at Jamestown; the same year the first recorded **Africans** arrived in English Virginia, **brought against their will**."
    ],
    check: [
      { q: "In what year was Jamestown founded?",
        choices: ["1607", "1620", "1492", "1776"],
        explain: "104 men and boys landed on May 14, 1607. Jamestown was England's first permanent settlement in America." },
      { q: "What crop helped Virginia make money and grow?",
        choices: ["Tobacco", "Cotton", "Rice", "Sugar cane"],
        explain: "Starting about 1612, John Rolfe's sweeter tobacco sold well in England and became Virginia's cash crop." },
      { q: "Why is the year 1619 important in Virginia's history?",
        choices: ["The first elected assembly met, and the first recorded Africans arrived", "The Mayflower landed", "The colony was founded", "Virginia became a state"],
        explain: "The General Assembly began self-government in America. The same year about 20 Africans were brought to Virginia against their will." }
    ],
    checkPool: [{"q": "Which three ships carried the 105 settlers to Jamestown in 1607?", "choices": ["Susan Constant, Godspeed, and Discovery", "Niña, Pinta, and Santa María", "Mayflower, Speedwell, and Victoria", "Half Moon, Endeavour, and Bounty"], "explain": "King James I's Virginia Company sent those three ships, landing May 14, 1607."}, {"q": "About how many of the roughly 300 colonists survived the Starving Time winter of 1609–1610?", "choices": ["About 60", "About 250", "All 300", "Only 3"], "explain": "Only about 60 survived until Lord De La Warr arrived in June 1610 with supplies."}]
  },
  "s5-virginia-founders": {
    title: "Founders of Virginia",
    cueTimes: [0, 8.90, 19.63, 27.33, 35.46, 42.98, 50.21], // narration starts 0.5 s after each cue
    cues: [
      "**Captain Christopher Newport**, a one-armed sea veteran, commanded the **1607 fleet** and sailed the **supply voyages** that kept Jamestown alive.",
      "**Bartholomew Gosnold**, who named **Cape Cod** in **1602**, rallied support for the voyage and helped choose the colony's leaders. He died in August 1607.",
      "**Captain John Smith** led the colony in **1608**, made every man work, traded for corn, and **mapped the Chesapeake Bay**.",
      "**Pocahontas**, daughter of **Chief Powhatan**, brought food to the hungry fort and later became a **bridge of peace** between two peoples.",
      "**Lord De La Warr** arrived in **June 1610** just as the settlers were leaving. He turned them back and **rebuilt the fort**.",
      "**John Rolfe** planted a sweeter **tobacco** that sold well in England, giving Virginia the **cash crop** it needed to grow.",
      "**Governor George Yeardley** brought the **Great Charter**, backed by **Sir Edwin Sandys**, and called America's **first elected assembly** in **1619**."
    ],
    facts: [
      "**Christopher Newport**, a one-armed veteran sea captain, commanded the **1607 fleet** and the supply voyages that kept Jamestown alive.",
      "**Bartholomew Gosnold**, the \"prime mover\" of the colony, had named **Cape Cod** in **1602**; he died in August 1607.",
      "**Captain John Smith** led the colony in **1608–1609**, made everyone work, traded for corn, and **mapped the Chesapeake Bay**.",
      "**Pocahontas**, daughter of **Chief Powhatan**, brought food to the fort and, by marrying **John Rolfe** in **1614**, helped bring years of peace.",
      "**Lord De La Warr** arrived in **June 1610** just as the colonists were abandoning Jamestown, turned them back, and rebuilt the fort.",
      "**John Rolfe's tobacco** (about 1612) became Virginia's **cash crop**. **Governor George Yeardley**, with reforms backed by **Sir Edwin Sandys**, called America's **first elected assembly** in **1619**."
    ],
    check: [
      { q: "Which Jamestown leader said, \"He that will not work shall not eat\"?",
        choices: ["John Smith", "John Rolfe", "Christopher Newport", "George Yeardley"],
        explain: "As colony president in 1608, Smith made every settler work to grow and gather food." },
      { q: "How did Pocahontas help Jamestown?",
        choices: ["She brought food, and her marriage to John Rolfe helped bring peace", "She was the colony's first governor", "She sailed the ships from England", "She wrote the Great Charter"],
        explain: "Pocahontas brought food to the hungry fort, and her 1614 marriage began the \"Peace of Pocahontas\"." },
      { q: "Who arrived in 1610 and stopped the settlers from abandoning Jamestown?",
        choices: ["Lord De La Warr", "Bartholomew Gosnold", "John Smith", "Edwin Sandys"],
        explain: "In June 1610, De La Warr's ships met the departing settlers on the river, and he ordered them back to rebuild." }
    ],
    checkPool: [{"q": "Who commanded the 1607 fleet and led the supply voyages that kept Jamestown alive?", "choices": ["Christopher Newport", "William Penn", "John Winthrop", "Samuel de Champlain"], "explain": "Captain Christopher Newport, a veteran sea captain, commanded the 1607 fleet and supply trips."}, {"q": "Which two leaders helped call America's first elected assembly at Jamestown in 1619?", "choices": ["Governor George Yeardley and Sir Edwin Sandys", "Captain John Smith and Bartholomew Gosnold", "Lord De La Warr and King James I", "John Carver and William Bradford"], "explain": "Reforms backed by Sir Edwin Sandys and called by Governor George Yeardley created the 1619 assembly."}]
  },
  "s5-virginia-struggles": {
    title: "Early Virginia: Struggles and Recovery",
    cueTimes: [0, 5.89, 10.35, 18.11, 24.78], // narration starts 0.5 s after each cue
    cues: [
      "Hard early years: **swampy ground, bad water, disease**, and conflict with the **Powhatan**.",
      "**John Smith's rule:** \"He that will not work shall not eat.\"",
      "**Starving Time, winter 1609–1610:** only **about 60 of some 300** colonists survived.",
      "About **1612**, **John Rolfe's** sweeter **tobacco** becomes Virginia's **cash crop** and saves the colony.",
      "**1619:** the **House of Burgesses**, the first elected representative assembly in English America. The first recorded **Africans** also arrive, as forced laborers."
    ],
    facts: [
      "Jamestown's early years were hard: **swampy ground, bad water, disease**, and conflict with the **Powhatan**.",
      "**John Smith** made a rule: **\"He that will not work shall not eat.\"**",
      "In the **Starving Time** (winter **1609–1610**), only **about 60 of some 300** colonists stayed alive.",
      "**John Rolfe's** sweeter **tobacco** (about **1612**) became Virginia's **cash crop** and saved the colony.",
      "**1619:** the **House of Burgesses** met, the **first elected representative assembly** in English America.",
      "Also in **1619**, the first recorded **Africans** arrived in Virginia as **forced laborers**."
    ],
    check: [
      { q: "What cash crop saved the Jamestown colony?",
        choices: ["Tobacco", "Cotton", "Sugar cane", "Wheat"],
        explain: "About 1612, John Rolfe's sweeter tobacco sold well in England and became Virginia's cash crop." },
      { q: "What happened in Virginia in 1619?",
        choices: ["The House of Burgesses, the first elected assembly in English America, met", "The Mayflower landed at Cape Cod", "Jamestown was abandoned forever", "Spain took over Virginia"],
        explain: "It was a seed of American self-government. That same year, the first recorded Africans arrived in Virginia as forced laborers." }
    ],
    checkPool: [{"q": "What early problems made Jamestown's first years so deadly?", "choices": ["Swampy ground, bad water, disease, and conflict with the Powhatan", "Blizzards, volcanoes, and earthquakes", "Heavy taxes from the Stamp Act", "Too much grain and nowhere to store it"], "explain": "Jamestown's swampy site, brackish water, illness, and conflict nearly ended the colony."}, {"q": "Who introduced the sweeter strain of tobacco that saved Virginia's economy around 1612?", "choices": ["John Rolfe", "John Smith", "George Washington", "Benjamin Franklin"], "explain": "John Rolfe's sweeter tobacco turned Virginia into a profitable colony."}]
  },
  "s5-pilgrim-voyage": {
    title: "The Mayflower Voyage, 1620",
    cueTimes: [0, 9.29, 16.14, 23.62, 30.43, 36.66, 48.06], // narration starts 0.5 s after each cue
    cues: [
      "**Sept 6, 1620:** the **Mayflower** sails alone from **Plymouth, England**; the leaky **Speedwell** had turned back.",
      "About **102 passengers** and **20 to 30 crew** crowd aboard the small merchant ship.",
      "**66 days** of autumn Atlantic storms; a cracked main beam is braced with a great **iron screw**.",
      "**Below deck:** **Separatist** families kept up daily **prayer and Bible reading** through the long, cramped crossing.",
      "**Nov 9, 1620:** land sighted at **Cape Cod**, far north of their Virginia grant.",
      "**Nov 11:** still aboard ship off Cape Cod, the Compact opens **\"In the name of God, Amen,\"** and **41 men sign the Mayflower Compact**, promising **\"just and equal laws\"** for the general good: a seed of **American self-government**.",
      "They anchor in today's **Provincetown Harbor**, and the first men go ashore."
    ],
    facts: [
      "The leaky **Speedwell** turned back, so the **Mayflower** crossed **alone**.",
      "About **102 passengers** sailed, with a crew of about **20 to 30**.",
      "The crossing took **66 days at sea**.",
      "Many passengers were **Separatists (the Pilgrims)** who crossed to **worship freely**; **prayer and Scripture** sustained them on the voyage.",
      "They reached **Cape Cod** in **November 1620**.",
      "The **Mayflower Compact** was an agreement to make **\"just and equal laws\"** for the general good, an early example of **self-government by consent**, a seed of American self-government.",
      "The Mayflower anchored in what is now **Provincetown Harbor**.",
      "The dates are from the **old calendar** England used then; by today's calendar the Compact was signed on **November 21**."
    ],
    check: [
      { q: "What agreement did the Pilgrims sign before going ashore?",
        choices: ["The Mayflower Compact", "Magna Carta", "The House of Burgesses charter", "The Declaration of Independence"],
        explain: "On November 11, 1620, 41 men signed the Mayflower Compact aboard ship, agreeing to make just and equal laws for the general good. It was a seed of American self-government." },
      { q: "Where did the Mayflower reach land in November 1620?",
        choices: ["Cape Cod", "Jamestown", "Florida", "Hudson Bay"],
        explain: "Cape Cod was far north of their Virginia grant, which is one reason they wrote the Compact." }
    ],
    checkPool: [{"q": "Why did the Mayflower cross the Atlantic alone without its partner ship?", "choices": ["The leaky Speedwell had to turn back", "Spanish warships captured the Speedwell", "The Speedwell sailed directly to Virginia", "Storms sank the Speedwell off Plymouth"], "explain": "After leaks forced the Speedwell back, about 102 passengers crossed on the Mayflower for 66 days."}, {"q": "What key idea did the Mayflower Compact plant in America?", "choices": ["Self-government by consent under 'just and equal laws'", "Rule by an absolute royal governor with no laws", "A ban on local churches and town meetings", "A monopoly on the fur trade"], "explain": "By pledging to make 'just and equal laws' for the general good, the Pilgrims modeled self-government by consent."}]
  },
  "s5-new-england": {
    title: "Plymouth and a New England Beginning",
    cueTimes: [0, 6.39, 14.52, 24.82, 33.52, 42.72], // narration starts 0.5 s after each cue
    cues: [
      "**The first winter at Plymouth (1620–1621):** about **half** of the settlers died of disease and hardship.",
      "**March 1621:** the Wampanoag leader **Massasoit** and Governor **John Carver** made a treaty of **peace and mutual defense**.",
      "**Tisquantum (Squanto)**, a **Patuxet** man who had learned English after being kidnapped to Europe, showed the settlers how to **plant corn with fish** to feed the soil.",
      "**Autumn 1621:** Massasoit and **about 90** of his men joined the colonists for **three days** of feasting at the harvest celebration.",
      "**1630:** **John Winthrop** brought a fleet of **Puritans** (11 ships) to found the **Massachusetts Bay Colony**: \"We shall be as a **city upon a hill**.\"",
      "New England towns governed themselves in **town meetings**. A **1647** law required larger towns to keep **schools** so children could learn to read the Bible."
    ],
    facts: [
      "The first winter at Plymouth killed **about half** of the Mayflower's **102 passengers**.",
      "On **March 22, 1621**, **Massasoit** of the **Wampanoag** and Governor **John Carver** made a treaty of **peace and mutual defense**.",
      "**Tisquantum (Squanto)**, a **Patuxet** man, taught the settlers to **plant corn with fish** as fertilizer.",
      "In autumn **1621**, Massasoit and **about 90** Wampanoag men joined the colonists for **three days** of harvest feasting.",
      "In **1630**, **John Winthrop's** fleet of **11 ships** founded the **Massachusetts Bay Colony**, which he hoped would be a **\"city upon a hill.\"**",
      "New England towns governed themselves in **town meetings** (Dorchester's is the earliest on record, **1633**).",
      "Massachusetts's **1647 school law** required towns of **50 households** to provide a teacher of reading and writing."
    ],
    check: [
      { q: "Which Wampanoag leader made a peace treaty with Plymouth in 1621?",
        choices: ["Massasoit", "Powhatan", "Pocahontas", "Metacom"],
        explain: "Massasoit's 1621 treaty of peace and mutual defense lasted for decades." },
      { q: "Who helped the Plymouth survivors after the first hard winter?",
        choices: ["Squanto and Massasoit's Wampanoag", "John Smith and the Powhatan", "Spanish soldiers from Florida", "Dutch traders from New Amsterdam"],
        explain: "Squanto taught them to plant corn, and the Wampanoag made peace with them." }
    ],
    checkPool: [{"q": "What phrase did John Winthrop use in 1630 to describe his hope for the Massachusetts Bay Colony?", "choices": ["A 'city upon a hill'", "A 'holy experiment'", "The 'breadbasket colony'", "The 'last frontier'"], "explain": "Winthrop hoped Massachusetts Bay would serve as a shining 'city upon a hill' example to the world."}, {"q": "What did Massachusetts's 1647 school law require of towns with 50 households?", "choices": ["Provide a teacher of reading and writing", "Send every child to college in England", "Build a wooden fort by the harbor", "Pay taxes in silver bullion"], "explain": "New England valued literacy so families could read the Bible and take part in self-government."}]
  },
  "s3-motives": {
    title: "Why Explore? Spices, Silk, and a Sea Route",
    cueTimes: [0, 7.34, 15.69, 27.51, 32.05], // narration starts 0.5 s after each cue
    cues: [
      "In the **1400s**, Europeans prized goods from Asia: **spices** like pepper, cinnamon, and cloves, and shining **silk**.",
      "**Marco Polo**, an Italian merchant, wrote a famous book about his travels to **China**, and Europeans grew curious about Asia.",
      "But these goods crossed long **overland routes** and passed through many **middlemen**, so prices were high. After the **Ottoman Turks** captured **Constantinople** in **1453**, trade grew even harder.",
      "So Europeans began searching for an **all-water route to Asia**.",
      "Their motives are summed up as **God, gold, and glory**: spreading Christianity, finding wealth, and winning fame. The new learning of the **Renaissance** fed their curiosity."
    ],
    facts: [
      "Europeans wanted Asian **spices** (pepper, cinnamon, cloves) and **silk**.",
      "**Marco Polo** of Venice wrote about his years in **China**, making Asia's riches famous in Europe.",
      "Overland routes passed through many **middlemen**, so prices were high.",
      "The **Ottoman Turks** captured **Constantinople** in **1453**, making trade with Asia even harder.",
      "Explorers' motives are summed up as **\"God, gold, and glory.\"**"
    ],
    check: [
      { q: "What were Europeans searching for to reach Asia more cheaply?",
        choices: ["An all-water route to Asia", "A new road across Africa", "A tunnel under the mountains", "A railroad across Russia"],
        explain: "A sea route would skip the many middlemen on the long overland routes." },
      { q: "What do \"God, gold, and glory\" stand for?",
        choices: ["Spreading Christianity, finding wealth, and winning fame", "Building churches, mining coal, and writing books", "Farming, fishing, and trading furs", "Peace, freedom, and equality"],
        explain: "These three motives drove many European explorers." }
    ],
    checkPool: [{"q": "Which event in 1453 made overland trade between Europe and Asia even harder?", "choices": ["The Ottoman Turks captured Constantinople", "The British closed Boston Harbor", "Magellan's crew finished sailing around the world", "England founded Jamestown"], "explain": "After Constantinople fell in 1453, European merchants pushed harder to find sea routes to Asia."}, {"q": "Whose book about years in China made Asia's spices and silk famous across Europe?", "choices": ["Marco Polo of Venice", "Christopher Columbus of Genoa", "John Cabot of England", "Amerigo Vespucci of Florence"], "explain": "Marco Polo's writings sparked European interest in Asian spices, silk, and direct trade."}]
  },
  "s3-navigation": {
    title: "The Science of Sailing",
    cueTimes: [0, 8.01, 16.99, 24.34, 30.0], // narration starts 0.5 s after each cue
    cues: [
      "Sailing far from land took new tools. The **magnetic compass**, first developed in **China**, showed sailors which way was **north**.",
      "The **astrolabe** measured the height of the sun or a star above the horizon. That told sailors their **latitude**, how far north or south they were.",
      "The Portuguese built the **caravel**, a small, fast ship. Its triangular **lateen sails** let it sail into the wind.",
      "**Prince Henry the Navigator** of Portugal supported sailors, mapmakers, and shipbuilders.",
      "In **1488**, **Bartolomeu Dias** sailed around Africa's **Cape of Good Hope**. Ten years later, **Vasco da Gama** reached **India** by sea."
    ],
    facts: [
      "The **magnetic compass**, first developed in China, shows which way is north.",
      "The **astrolabe** measured the sun or a star to find **latitude**.",
      "The **caravel** was a small, fast Portuguese ship with triangular **lateen sails**.",
      "**Prince Henry the Navigator** paid for Portuguese voyages down the coast of Africa.",
      "**Dias** rounded the **Cape of Good Hope** in **1488**, and **da Gama** reached **India** in **1498**."
    ],
    check: [
      { q: "What did sailors use an astrolabe to find?",
        choices: ["Their latitude, how far north or south they were", "The depth of the water", "The speed of the wind", "The time of the next storm"],
        explain: "The astrolabe measured the height of the sun or a star above the horizon." },
      { q: "Who reached India by sailing around Africa in 1498?",
        choices: ["Vasco da Gama", "Bartolomeu Dias", "Christopher Columbus", "Prince Henry"],
        explain: "Dias rounded the Cape of Good Hope in 1488; ten years later da Gama reached India." }
    ],
    checkPool: [{"q": "What features made the Portuguese caravel ideal for long ocean voyages?", "choices": ["It was small, fast, and used triangular lateen sails", "It was powered by coal-fired steam engines", "It carried 100 cannons and weighed 5,000 tons", "It was carved from a single cedar log"], "explain": "Caravels with triangular lateen sails could sail closer into the wind along unfamiliar coasts."}, {"q": "Which Portuguese explorer rounded the Cape of Good Hope in 1488?", "choices": ["Bartolomeu Dias", "Vasco da Gama", "Ferdinand Magellan", "Prince Henry the Navigator"], "explain": "Dias rounded southern Africa in 1488, paving the way for da Gama to reach India in 1498."}]
  },
  "s3-columbus": {
    title: "Columbus Crosses the Atlantic",
    cueTimes: [0, 9.65, 17.18, 27.38, 36.96], // narration starts 0.5 s after each cue
    cues: [
      "**Christopher Columbus**, a sailor from **Genoa**, believed he could reach Asia by sailing **west**. Spain's **King Ferdinand** and **Queen Isabella** agreed to pay for his voyage.",
      "In August **1492**, he set sail from **Palos** with three ships: the **Niña**, the **Pinta**, and the **Santa María**.",
      "On **October 12**, after five weeks on the open ocean, his crew reached an island in the **Bahamas**. Columbus named it **San Salvador** and met the **Taíno** people.",
      "His crossing was a bold feat of seamanship that **linked two worlds**. Columbus believed he had reached the **Indies** near Asia, so he called the people **Indians**.",
      "But Columbus and the Spanish also **enslaved** many Taíno and forced them to work. Harsh treatment and **disease** made the Taíno population fall sharply."
    ],
    facts: [
      "**Columbus**, from **Genoa**, sailed for **Spain**, paid for by **Ferdinand and Isabella**.",
      "He left **Palos** on **August 3, 1492**, with the **Niña**, **Pinta**, and **Santa María**.",
      "On **October 12, 1492**, he landed in the **Bahamas** and met the **Taíno**.",
      "His voyage linked the **Eastern and Western Hemispheres** for good.",
      "The Spanish **enslaved** many Taíno; harsh treatment and **disease** made their numbers fall sharply."
    ],
    check: [
      { q: "Which rulers paid for Columbus's 1492 voyage?",
        choices: ["King Ferdinand and Queen Isabella of Spain", "King Henry VII of England", "Prince Henry of Portugal", "The Doge of Venice"],
        explain: "Spain's monarchs agreed to fund his plan to reach Asia by sailing west." },
      { q: "What happened to the Taíno after the Spanish arrived?",
        choices: ["Many were enslaved, and harsh treatment and disease made their population fall sharply", "They sailed to Spain and became rulers there", "Nothing changed in their lives", "They moved to the Great Plains"],
        explain: "Columbus's voyage linked two worlds, but it brought great suffering to the Taíno." }
    ],
    checkPool: [{"q": "On what date did Columbus land in the Bahamas and meet the Taíno?", "choices": ["October 12, 1492", "August 3, 1492", "May 14, 1607", "July 4, 1776"], "explain": "Columbus sailed from Palos on August 3, 1492, and reached the Bahamas on October 12, 1492."}, {"q": "What lasting global change did Columbus's 1492 voyage begin?", "choices": ["It linked the Eastern and Western Hemispheres for good", "It ended all trade between Spain and Portugal", "It proved the Earth was flat", "It united North and South America under England"], "explain": "Columbus's voyage opened permanent contact between the Eastern and Western Hemispheres."}]
  },
  "s3-after-columbus": {
    title: "A New World on the Map",
    cueTimes: [0, 8.35, 17.4, 25.79, 32.9], // narration starts 0.5 s after each cue
    cues: [
      "In **1494**, Spain and Portugal signed the **Treaty of Tordesillas**, drawing a line to divide the newly found lands between them.",
      "**Amerigo Vespucci**, an Italian explorer, argued that these lands were a **New World**, not Asia. A mapmaker named them **America** after him.",
      "In **1497**, **John Cabot**, sailing for **England**, reached the coast of North America, probably **Newfoundland**, giving England a claim.",
      "In **1519**, **Ferdinand Magellan** led five Spanish ships west to find a way around **South America**.",
      "Magellan was killed in the **Philippines**, but in **1522** one ship, the **Victoria**, made it home: the **first voyage all the way around the world**."
    ],
    facts: [
      "The **Treaty of Tordesillas** (**1494**) divided newly found lands between **Spain** and **Portugal**.",
      "On a **1507** map, **Martin Waldseemüller** named the new lands **America** after **Amerigo Vespucci**.",
      "**John Cabot** reached North America for **England** in **1497**.",
      "**Magellan's** expedition (**1519–1522**) was the first to sail around the world.",
      "Only one of Magellan's five ships, the **Victoria**, made it back to Spain."
    ],
    check: [
      { q: "Who were the lands of the Americas named after?",
        choices: ["Amerigo Vespucci", "Christopher Columbus", "John Cabot", "Ferdinand Magellan"],
        explain: "Vespucci argued the lands were a New World, and a 1507 map named them America." },
      { q: "What did Magellan's expedition accomplish?",
        choices: ["The first voyage all the way around the world", "The first landing in the Bahamas", "The first sea route to India", "The founding of Jamestown"],
        explain: "Magellan died in the Philippines, but the Victoria returned to Spain in 1522." }
    ],
    checkPool: [{"q": "What did the Treaty of Tordesillas (1494) do?", "choices": ["Divided newly found lands between Spain and Portugal", "Ended the Seven Years' War between Britain and France", "Created the House of Burgesses in Virginia", "Guaranteed religious freedom in Pennsylvania"], "explain": "The 1494 Treaty of Tordesillas drew a line dividing new territories between Spain and Portugal."}, {"q": "Which single ship from Magellan's five-ship fleet made it back to Spain?", "choices": ["The Victoria", "The Santa María", "The Mayflower", "The Discovery"], "explain": "Out of five ships that departed in 1519, only the Victoria returned to Spain in 1522."}]
  },
  "s3-columbian-exchange": {
    title: "The Columbian Exchange",
    cueTimes: [0, 10.22, 19.53, 24.27, 34.55], // narration starts 0.5 s after each cue
    cues: [
      "Columbus's voyages connected the **Eastern** and **Western Hemispheres**. The movement of plants, animals, people, and diseases between them is called the **Columbian Exchange**.",
      "From the **Americas** came **corn**, **potatoes**, **tomatoes**, beans, squash, peppers, **cacao**, and tobacco. Potatoes and corn helped feed millions of people.",
      "From **Europe** came **horses**, **cattle**, pigs, sheep, **wheat**, and **sugarcane**.",
      "Sadly, Europeans also brought diseases such as **smallpox**. Native Americans had **no immunity**, and millions died, one of the greatest tragedies in history.",
      "The exchange changed what people ate around the world, from **potatoes in Ireland** to **tomatoes in Italy** and **corn in Africa and China**."
    ],
    facts: [
      "The **Columbian Exchange** was the movement of plants, animals, people, and diseases between the hemispheres.",
      "From the Americas: **corn, potatoes, tomatoes, beans, squash, peppers, cacao, and tobacco**.",
      "From Europe: **horses, cattle, pigs, sheep, wheat, and sugarcane**.",
      "**Smallpox** and other diseases killed millions of Native Americans, who had **no immunity**.",
      "The **1500s Florentine Codex** shows Aztec people suffering from smallpox."
    ],
    check: [
      { q: "Which of these came to the Americas from Europe in the Columbian Exchange?",
        choices: ["Horses", "Potatoes", "Corn", "Cacao"],
        explain: "Horses, cattle, pigs, sheep, wheat, and sugarcane came from Europe; potatoes, corn, and cacao came from the Americas." },
      { q: "Why did smallpox kill so many Native Americans?",
        choices: ["They had no immunity to diseases from Europe", "They refused all medicine", "It came from American crops", "It only affected children"],
        explain: "Native Americans had never been exposed to these diseases, so their bodies had no defenses." }
    ],
    checkPool: [{"q": "Which set of crops came FROM the Americas to the rest of the world?", "choices": ["Corn, potatoes, tomatoes, and cacao", "Wheat, sugarcane, and apples", "Horses, cattle, pigs, and sheep", "Black pepper, cinnamon, and silk"], "explain": "New World crops such as potatoes, corn, tomatoes, and cacao transformed diets worldwide."}, {"q": "What primary source from the 1500s shows Aztec people suffering from smallpox?", "choices": ["The Florentine Codex", "The Mayflower Compact", "Poor Richard's Almanack", "The Dresden Codex"], "explain": "The 1500s Florentine Codex documents the devastating smallpox outbreak among the Aztec."}]
  },
  "s4-conquest": {
    title: "Conquistadors: Conquest and Indigenous Choices",
    cueTimes: [0, 9.54, 19.92, 31.18, 40.44], // narration starts 0.5 s after each cue
    cues: [
      "In 1519, Hernan Cortes enters Mexico, seeking wealth and an empire for Spain. The Aztec capital, Tenochtitlan, stands on a lake.",
      "He does not conquer alone. Thousands of Indigenous allies oppose the Aztec Empire. An Indigenous interpreter, Doña Marina, helps him negotiate alliances.",
      "Spanish steel weapons, horses, alliances, and disease all matter. After a devastating siege, Tenochtitlan falls in 1521. Its people suffer terribly.",
      "In 1532, Francisco Pizarro captures the Inca ruler Atahualpa in Peru. Disease and civil war have already weakened the empire.",
      "Spain builds a vast empire, but conquest is not a story of a few men winning alone. Indigenous choices and resistance shape what follows."
    ],
    facts: [
      "Cortés entered Mexico in 1519; Tenochtitlán fell in 1521 after a siege.",
      "Tlaxcalans and other Indigenous allies were essential; they pursued their own political aims, not one shared Native position.",
      "Malintzin (also called Doña Marina or La Malinche) was an Indigenous interpreter and negotiator.",
      "Pizarro captured Atahualpa at Cajamarca in 1532. Conquest and Indigenous resistance continued beyond that date."
    ],
    check: [
      { q: "Which explanation best accounts for the fall of Tenochtitlán?",
        choices: ["Indigenous alliances, disease, siege, and Spanish military advantages together", "Spanish soldiers acted entirely alone", "The Aztec had no large cities", "The Inca helped defend Mexico"],
        explain: "No single advantage explains the conquest; Indigenous allies and smallpox were crucial." },
      { q: "Which pairing is correct?",
        choices: ["Cortés—Aztec Empire; Pizarro—Inca Empire", "Pizarro—Aztec Empire; Cortés—Inca Empire", "Hudson—Inca Empire; Champlain—Aztec Empire", "Coronado—Quebec; Cortés—New Amsterdam"],
        explain: "Cortés fought in Mexico; Pizarro captured the Inca ruler in Peru." }
    ],
    checkPool: [{"q": "Who was Malintzin (also called Doña Marina or La Malinche)?", "choices": ["An Indigenous interpreter and negotiator during Cortés's campaign", "The Spanish governor of St. Augustine", "A French fur trader on the St. Lawrence River", "The leader of the Pueblo Revolt of 1680"], "explain": "Malintzin translated and negotiated between Cortés and Indigenous leaders across Mexico."}, {"q": "In what year did Pizarro capture the Inca leader Atahualpa at Cajamarca?", "choices": ["1532", "1492", "1519", "1607"], "explain": "Pizarro seized Atahualpa in 1532, though Indigenous resistance continued long afterward."}]
  },
  "s4-spanish-na": {
    title: "Spain in North America",
    cueTimes: [0, 8.87, 18.03, 26.66, 37.2], // narration starts 0.5 s after each cue
    cues: [
      "Spanish explorers push into lands that are now the United States, but these are already the homelands of many different Native nations.",
      "Coronado leads an expedition from 1540 through 1542, searching the Southwest and Great Plains. He finds no cities of gold.",
      "De Soto reached the Mississippi in 1541. His expedition brings violence and disruption to Native communities across the Southeast.",
      "Spain founds Saint Augustine in Florida in 1565. It becomes the oldest continuously occupied European-founded city on the United States mainland.",
      "Santa Fe follows around 1610. Missions spread Catholicism while settlements extend Spanish power. Native peoples adapt and resist."
    ],
    facts: [
      "Coronado’s 1540–1542 expedition included many Indigenous Mexican allies and reached what is now Kansas.",
      "De Soto reached the Mississippi in 1541; his expedition inflicted violence and disruption on southeastern Native societies.",
      "St. Augustine, founded in 1565, is the oldest continuously occupied European-founded city on the United States mainland, not the oldest Indigenous settlement.",
      "Santa Fe is conventionally dated to 1610; missions advanced conversion and colonial power, often provoking resistance."
    ],
    check: [
      { q: "Which expedition sought wealthy cities in the Southwest and Great Plains?",
        choices: ["Coronado’s expedition", "Champlain’s expedition", "Hudson’s expedition", "La Salle’s expedition"],
        explain: "Coronado traveled north in 1540–1542 but found no cities of gold." },
      { q: "Which settlement and founding date match?",
        choices: ["St. Augustine—1565", "Santa Fe—1492", "Quebec—1532", "New Amsterdam—1519"],
        explain: "Spain founded St. Augustine in Florida in 1565." }
    ],
    checkPool: [{"q": "Why is St. Augustine (founded 1565) historically notable?", "choices": ["It is the oldest continuously occupied European-founded city on the U.S. mainland", "It was the first English settlement in Virginia", "It served as the capital of New France", "It was founded by Dutch fur traders"], "explain": "St. Augustine holds that distinction among European-founded cities, while Indigenous towns are far older."}, {"q": "Which river did Hernando de Soto's expedition reach in 1541?", "choices": ["The Mississippi River", "The St. Lawrence River", "The Hudson River", "The Ohio River"], "explain": "De Soto reached the Mississippi in 1541, disrupting southeastern Native societies with violence."}]
  },
  "s4-spanish-life": {
    title: "Life in New Spain: Labor, Reform, and Resistance",
    cueTimes: [0, 9.73, 19.94, 29.19, 38.95], // narration starts 0.5 s after each cue
    cues: [
      "In New Spain, Indigenous, European, and African people build a changing society. Markets connect farmers and craftspeople, but power is unequal.",
      "The encomienda gives Spaniards rights to collect Indigenous tribute and labor, supposedly in return for protection and Christian teaching. Abuse becomes widespread.",
      "The friar Las Casas condemns cruelty. In 1542, the New Laws try to limit abuse, but weak enforcement undermines reform.",
      "In New Mexico, religious repression and heavy demands help spark the Pueblo Revolt of 1680. Pueblo communities unite and drive the Spanish out.",
      "Spain later returns, but Pueblo peoples endure. Their resistance asks who holds power and whose rights are protected."
    ],
    facts: [
      "Encomienda granted claims to Indigenous tribute and, especially in early practice, labor—not ownership of the land itself. Protection and religious teaching were the stated obligations.",
      "Bartolomé de las Casas condemned colonial cruelty and advocated reform; the New Laws of 1542 did not end exploitation.",
      "Religious repression, tribute demands, and other pressures helped cause the Pueblo Revolt of 1680.",
      "Pueblo communities expelled Spanish colonists in 1680. Spanish reconquest began in 1692, and Pueblo peoples and cultures endure today."
    ],
    check: [
      { q: "What was an encomienda?",
        choices: ["A grant permitting collection of Indigenous tribute and labor under stated obligations", "An elected colonial legislature", "A Dutch trading ship", "A French canoe route"],
        explain: "Its supposed protection and Christian instruction often masked coercion and abuse." },
      { q: "Which outcome followed the Pueblo Revolt in 1680?",
        choices: ["Spanish colonists were driven out of New Mexico for a time", "All Pueblo people vanished", "New Amsterdam became New York", "Cortés conquered Tenochtitlán"],
        explain: "The Spanish returned beginning in 1692, but Pueblo peoples endured." }
    ],
    checkPool: [{"q": "Who condemned colonial cruelty in New Spain and pushed for the New Laws of 1542?", "choices": ["Bartolomé de las Casas", "Samuel de Champlain", "Henry Hudson", "William Penn"], "explain": "Bartolomé de las Casas advocated reform, though the New Laws of 1542 did not end exploitation."}, {"q": "When did Spanish forces begin the reconquest of New Mexico after the 1680 Pueblo Revolt?", "choices": ["1692", "1681", "1565", "1763"], "explain": "Pueblo communities held independence for 12 years until Spanish reconquest began in 1692."}]
  },
  "s4-france": {
    title: "New France: Rivers, Furs, and Native Partners",
    cueTimes: [0, 9.14, 19.64, 29.3, 39.45], // narration starts 0.5 s after each cue
    cues: [
      "France builds a different North American empire, centered on rivers and the fur trade. Samuel de Champlain founds Quebec in 1608.",
      "French traders depend on Native partners, including the Wendat, for furs, routes, and knowledge. Metal tools and cloth travel one way; beaver pelts travel the other.",
      "Canoes link the Great Lakes to the Saint Lawrence. Alliances bring opportunities, but also draw the French into conflicts with the Haudenosaunee, or Iroquois.",
      "Jesuit missionaries seek converts to Catholicism. Native communities make their own choices, while new diseases and warfare cause devastating losses.",
      "In 1682, La Salle claims the Mississippi basin for France, naming it Louisiana. A claim on a European map does not erase Native homelands."
    ],
    facts: [
      "Samuel de Champlain founded Quebec in 1608; it began as a small habitation, not the later walled city.",
      "French traders relied on Indigenous trading networks, guides, and alliances, including Wendat partners.",
      "Jesuits were Catholic missionaries. Indigenous communities responded in different ways; disease and warfare devastated many communities.",
      "La Salle’s 1682 claim named Louisiana for Louis XIV. A French claim did not mean effective control of all the Mississippi basin."
    ],
    check: [
      { q: "Why were Native partnerships essential to the French fur trade?",
        choices: ["They supplied furs, travel knowledge, routes, and alliances", "They made rivers unnecessary", "They ended all conflict", "They gave France complete control of North America"],
        explain: "The French depended on existing Indigenous networks and expertise." },
      { q: "Which event happened in 1682?",
        choices: ["La Salle claimed the Mississippi basin as Louisiana", "Champlain founded Quebec", "The English took New Amsterdam", "The Pueblo Revolt began"],
        explain: "Quebec was founded in 1608; Louisiana was claimed in 1682." }
    ],
    checkPool: [{"q": "Who founded Quebec in 1608 as a small trading habitation?", "choices": ["Samuel de Champlain", "La Salle", "Henry Hudson", "Francisco Coronado"], "explain": "Champlain founded Quebec in 1608 and built fur-trading partnerships with Indigenous allies."}, {"q": "What does the video note about La Salle's 1682 claim to 'Louisiana'?", "choices": ["A French claim did not mean effective control of the whole Mississippi basin", "France immediately built walled cities on every river bend", "All Native nations left the Mississippi Valley in 1682", "Britain immediately surrendered Canada to France"], "explain": "European map claims far exceeded the actual settlements or control France held."}]
  },
  "s4-dutch": {
    title: "New Netherland: Trade, Diversity, and New York",
    cueTimes: [0, 7.99, 16.57, 27.58, 36.7], // narration starts 0.5 s after each cue
    cues: [
      "In 1609, Henry Hudson explores the river later named for him, sailing for the Dutch while searching for a route to Asia.",
      "The Dutch develop New Netherland, a colony built around trade. Lenape partners exchange furs for cloth, tools, and other goods.",
      "New Amsterdam grows on Manhattan. Its harbor connects the Hudson River to Atlantic commerce. Trade brings opportunity, but disputes over land also lead to violence.",
      "The town attracts people from many backgrounds, but tolerance has limits. Enslaved Africans labor in the colony, and freedom is far from equal.",
      "In 1664, the English take New Netherland, and New Amsterdam becomes New York. Dutch communities and traditions remain part of the American story."
    ],
    facts: [
      "Henry Hudson was English, but his 1609 voyage was for the Dutch East India Company.",
      "Dutch settlement in New Netherland began in 1624; New Amsterdam grew at Manhattan’s southern tip.",
      "Lenape, Mohican, and Haudenosaunee peoples were distinct trading partners, not interchangeable cultures.",
      "Religious diversity coexisted with restrictions and slavery. The 1664 English takeover did not erase Dutch communities; Dutch rule briefly returned in 1673–1674."
    ],
    check: [
      { q: "Why did the Dutch develop New Netherland?",
        choices: ["To profit from trade, especially furs", "To search for Aztec gold in Mexico", "To build the first Spanish mission", "To establish the Inca Empire"],
        explain: "The Hudson River linked inland trade to Atlantic commerce." },
      { q: "What happened to New Amsterdam in 1664?",
        choices: ["The English took it and renamed it New York", "The French renamed it Quebec", "The Spanish renamed it Santa Fe", "It became the capital of the Aztec Empire"],
        explain: "Dutch people and traditions remained despite the English takeover." }
    ],
    checkPool: [{"q": "For which company did the English sailor Henry Hudson explore in 1609?", "choices": ["The Dutch East India Company", "The Virginia Company of London", "The Hudson's Bay Company", "The Massachusetts Bay Company"], "explain": "Though English, Hudson sailed in 1609 for the Dutch East India Company."}, {"q": "What happened to Dutch rule in New York after the 1664 English takeover?", "choices": ["Dutch communities remained, and Dutch rule briefly returned in 1673–1674", "Every Dutch settler immediately sailed back to Europe", "France captured New Amsterdam the next year", "The city was abandoned for fifty years"], "explain": "Dutch culture endured under English rule, and the Dutch briefly retook the colony in 1673–1674."}]
  },
  "s5-roanoke": {
    title: "Roanoke: The Lost Colony",
    cueTimes: [0, 9.72, 16.56, 25.98, 32.43], // narration starts 0.5 s after each cue
    cues: [
      "In 1585, England plants a first colony on Roanoke Island, off the coast of present-day North Carolina. The settlers soon abandon it and sail home.",
      "Algonquian peoples already live along these shores. Trade and conflict shape every English attempt to stay.",
      "In 1587, John White leads a new group of men, women, and children. His granddaughter, Virginia Dare, is the first English child born in America.",
      "White sails back to England for supplies. War with Spain delays his return for three years.",
      "In 1590, White finds the settlement empty. The word CROATOAN is carved on a post. The colonists' fate remains unsolved."
    ],
    facts: [
      "The 1585 Roanoke colony was abandoned; survivors returned to England with Sir Francis Drake in 1586.",
      "Coastal Algonquian communities, including Croatoan/Hatteras peoples, were neighbors and trading partners—not empty wilderness.",
      "Virginia Dare was born August 18, 1587, granddaughter of governor John White; she is the first recorded English child born in America.",
      "White left for supplies in 1587; the Anglo-Spanish war delayed his return until 1590.",
      "In 1590 White found the letters CROATOAN. No conclusive evidence explains the Lost Colony; historians debate migration, assimilation, and other possibilities without a settled answer."
    ],
    check: [
      { q: "Which year marks John White's return to find Roanoke empty?",
        choices: ["1590", "1585", "1607", "1492"],
        explain: "White returned in 1590 after wartime delays; the carving read CROATOAN." },
      { q: "What does the historical record say about the Lost Colony's fate?",
        choices: ["It remains unsolved; CROATOAN was carved, but no conclusive answer is known", "It was fully solved in 1590", "All colonists returned safely to London in 1588", "Virginia Dare governed Croatoan"],
        explain: "Honest teaching keeps the mystery open; do not invent a solved ending." }
    ],
    checkPool: [{"q": "Who was the first recorded English child born in America, at Roanoke in 1587?", "choices": ["Virginia Dare", "Pocahontas", "Abigail Adams", "Phillis Wheatley"], "explain": "Virginia Dare, granddaughter of governor John White, was born August 18, 1587."}, {"q": "What delayed governor John White's return to Roanoke until 1590?", "choices": ["The Anglo-Spanish war", "The French and Indian War", "A shortage of cedar lumber", "The Boston Tea Party"], "explain": "White left for supplies in 1587, but England's war with Spain kept him away for three years."}]
  },
  "s6-newengland": {
    title: "The New England Colonies",
    cueTimes: [0, 7.74, 15.35, 22.71, 30.9], // narration starts 0.5 s after each cue
    cues: [
      "In 1630, John Winthrop leads Puritans to Massachusetts Bay. He hopes the colony will be a city upon a hill.",
      "New England towns gather at the meetinghouse. At town meetings, citizens discuss and vote on local matters.",
      "Rocky soil and cold winters push New Englanders toward fishing, shipbuilding, and trade along rocky harbors.",
      "In 1675, the Wampanoag leader Metacom, called King Philip by the English, leads a war to defend Native land.",
      "In 1692, fear in Salem Village leads to witch trials. Twenty people are executed before leaders admit a terrible mistake."
    ],
    facts: [
      "In 1630 John Winthrop led Puritans to Massachusetts Bay; he hoped for a “city upon a hill.”",
      "Town meetings at the meetinghouse were an early form of local self-government.",
      "Rocky soil pushed New England toward fishing, shipbuilding, and trade.",
      "King Philip’s War (1675–1676), led by Wampanoag leader Metacom, was one of the deadliest wars for its size in American history.",
      "The Salem witch trials of 1692 executed 20 people; colonial leaders later admitted a terrible mistake—a warning about fear overriding fair trials."
    ],
    check: [
      { q: "Who led Native nations in King Philip’s War (1675–1676)?",
        choices: ["Metacom, a Wampanoag leader and son of Massasoit", "King Philip II of Spain", "Powhatan", "John Winthrop"],
        explain: "The English called Metacom “King Philip.”" },
      { q: "What happened in Salem Village in 1692?",
        choices: ["Witch trials led to the execution of 20 people", "The first Thanksgiving", "The founding of Harvard", "A battle with Spain"],
        explain: "Colony leaders later admitted the trials were a mistake." }
    ],
    checkPool: [{"q": "How did New England's rocky soil shape its colonial economy?", "choices": ["It pushed colonists toward fishing, shipbuilding, and trade", "It produced huge rice and indigo plantations", "It made New England the colonies' main grain breadbasket", "It ended all coastal shipping"], "explain": "Rocky soil limited large farms, so New Englanders thrived on fishing, shipbuilding, and trade."}, {"q": "What lesson did colonial leaders draw after admitting the 1692 Salem witch trials were a mistake?", "choices": ["Fear must not be allowed to override fair trials", "Town meetings should be abolished", "Schools should stop teaching reading", "Written evidence should be ignored in court"], "explain": "The tragic execution of 20 innocent people stood as a warning to protect fair trials."}]
  },
  "s6-middle": {
    title: "The Middle Colonies",
    cueTimes: [0, 7.53, 14.51, 20.85, 28.76], // narration starts 0.5 s after each cue
    cues: [
      "The Middle Colonies are New York, New Jersey, Pennsylvania, and Delaware. Fertile soil makes them the breadbasket colonies.",
      "In 1681, the Quaker William Penn founds Pennsylvania as a holy experiment of religious freedom.",
      "Penn deals fairly with the Lenape. Philadelphia, the city of brotherly love, grows as the colony's capital.",
      "German-speaking settlers come in large numbers. Neighbors call them the Pennsylvania Dutch, from Deutsch, the German word for German.",
      "In 1688, settlers in Germantown write the first protest against slavery in the English colonies."
    ],
    facts: [
      "The Middle Colonies—New York, New Jersey, Pennsylvania, and Delaware—were called the “breadbasket” for their grain farms.",
      "William Penn, a Quaker, founded Pennsylvania in 1681 as a “holy experiment” of religious freedom.",
      "Philadelphia (“city of brotherly love”) grew as the capital; Penn sought fair dealings with the Lenape.",
      "German-speaking settlers were called “Pennsylvania Dutch” from Deutsch, the German word for German.",
      "In 1688, Germantown settlers wrote the first protest against slavery in the English colonies."
    ],
    check: [
      { q: "Why were German settlers in Pennsylvania called the “Pennsylvania Dutch”?",
        choices: ["From “Deutsch,” the German word for German", "They came from the Netherlands", "They built windmills", "They spoke only Dutch"],
        explain: "It’s a mix-up of the word Deutsch." },
      { q: "Where was the first protest against slavery in the English colonies written in 1688?",
        choices: ["Germantown, Pennsylvania", "Jamestown, Virginia", "Charleston, South Carolina", "St. Augustine, Florida"],
        explain: "Quakers and other settlers in Germantown wrote it." }
    ],
    checkPool: [{"q": "Why were the Middle Colonies called the 'breadbasket' colonies?", "choices": ["For their productive grain farms", "Because they exported baked bread to China", "Because they banned all livestock", "For their large cotton plantations"], "explain": "Fertile soil in New York, New Jersey, Pennsylvania, and Delaware yielded abundant grain."}, {"q": "Who founded Pennsylvania in 1681 as a 'holy experiment' of religious freedom?", "choices": ["William Penn, a Quaker", "John Winthrop, a Puritan", "Lord Baltimore, a Catholic", "George Whitefield, a preacher"], "explain": "William Penn established Pennsylvania for religious liberty and fair dealings with the Lenape."}]
  },
  "s6-southern": {
    title: "The Southern Colonies",
    cueTimes: [0, 8.15, 17.19, 23.95, 30.68], // narration starts 0.5 s after each cue
    cues: [
      "The Southern Colonies are Maryland, Virginia, North Carolina, South Carolina, and Georgia. Long summers favor cash crops.",
      "Plantations grow tobacco, rice, and indigo. North Carolina's pine forests yield naval stores: tar, pitch, and turpentine.",
      "In 1676, Nathaniel Bacon leads poor Virginians against the governor and burns Jamestown.",
      "Afterward, many planters turn from indentured servants to enslaved Africans held in slavery for life.",
      "Enslaved West Africans bring expert knowledge of growing rice, which makes Carolina planters rich. Slavery is a deep wrong in colonial life."
    ],
    facts: [
      "The Southern Colonies were Maryland, Virginia, North Carolina, South Carolina, and Georgia.",
      "Cash crops included tobacco, rice, and indigo; North Carolina pine forests yielded naval stores (tar, pitch, turpentine).",
      "Bacon’s Rebellion (1676) burned Jamestown; afterward many planters turned toward lifelong enslaved African labor.",
      "Enslaved West Africans brought expert rice-growing knowledge that enriched Carolina planters.",
      "Honest history names slavery as a deep wrong while also teaching the skill and endurance of the enslaved."
    ],
    check: [
      { q: "What did Nathaniel Bacon’s followers do in 1676?",
        choices: ["Rebelled against Virginia’s governor and burned Jamestown", "Founded Georgia", "Signed the Mayflower Compact", "Explored the Mississippi"],
        explain: "Bacon’s Rebellion included poor free and indentured colonists." },
      { q: "What knowledge did enslaved West Africans bring that made South Carolina planters rich?",
        choices: ["How to grow rice", "How to trap beavers", "How to mine silver", "How to build windmills"],
        explain: "Rice had long been grown in parts of West Africa." }
    ],
    checkPool: [{"q": "Besides tobacco, rice, and indigo, what 'naval stores' came from North Carolina's pine forests?", "choices": ["Tar, pitch, and turpentine", "Iron cannons and brass bells", "Woolen coats and linen sails", "Whale oil and beeswax"], "explain": "Tar, pitch, and turpentine from pine forests were essential for waterproofing wooden ships."}, {"q": "How did Virginia's labor system shift after Bacon's Rebellion in 1676?", "choices": ["Many planters turned more heavily toward lifelong enslaved African labor", "Virginia immediately abolished all forced labor", "Planters switched to growing only wheat", "Colonists stopped farming tobacco completely"], "explain": "After the 1676 rebellion, many planters increasingly relied on lifelong enslaved labor."}]
  },
  "s6-government": {
    title: "Trade and Colonial Government",
    cueTimes: [0, 7.14, 13.89, 21.72, 28.12], // narration starts 0.5 s after each cue
    cues: [
      "In 1619, Virginia's House of Burgesses meets. It is the first elected assembly in English America.",
      "Colonial assemblies hold the power of the purse. They vote on taxes and even on the governor's salary.",
      "England's Navigation Acts support mercantilism. Colonies send raw materials and buy finished goods across the Atlantic.",
      "For many years England enforces trade laws loosely, a policy later called salutary neglect.",
      "Under that habit of self-rule, Americans grow used to governing themselves."
    ],
    facts: [
      "Virginia’s House of Burgesses (1619) was the first elected assembly in English America.",
      "Colonial assemblies held the “power of the purse”: they voted on taxes and the governor’s salary.",
      "Mercantilism and the Navigation Acts shaped Atlantic trade—colonies supplied raw materials and bought finished goods.",
      "Salutary neglect: for many years England loosely enforced trade laws, so colonists grew used to self-government.",
      "Self-rule under assemblies prepared Americans to insist on rights as English people—and later as citizens."
    ],
    check: [
      { q: "What was the “power of the purse” that colonial assemblies held?",
        choices: ["They voted on taxes and the governor’s salary", "They printed all the money in England", "They owned all the ships", "They chose the king"],
        explain: "Controlling money gave assemblies real power." },
      { q: "What was salutary neglect?",
        choices: ["England’s loose enforcement of its trade laws for many years", "A kind of medicine", "Ignoring a church sermon", "A law against reading"],
        explain: "Colonists grew used to running their own affairs." }
    ],
    checkPool: [{"q": "Under mercantilism and the Navigation Acts, what role were the colonies expected to play?", "choices": ["Supply raw materials and buy finished goods from England", "Trade freely with every empire without rules", "Manufacture all warships for Spain", "Set taxes for Parliament in London"], "explain": "Mercantilism treated colonies as suppliers of raw goods and markets for English manufactures."}, {"q": "How did years of self-rule in colonial assemblies shape American thinking?", "choices": ["It prepared Americans to insist on their rights as Englishmen and later as citizens", "It convinced colonists they did not need written laws", "It ended interest in voting and representation", "It made colonists reject the power of the purse"], "explain": "Decades of electing assemblies and voting taxes built habits of self-government."}]
  },
  "s6-dailylife": {
    title: "Daily Life and Colonial Crafts",
    cueTimes: [0, 5.64, 11.76, 17.74, 24.25], // narration starts 0.5 s after each cue
    cues: [
      "Most colonial families live on farms and make much of what they need by hand.",
      "Children learn letters from a hornbook, a wooden paddle with a printed page under a clear sheet of horn.",
      "Women and girls dip wicks again and again into melted tallow or beeswax to make candles.",
      "Boys may apprentice to a printer. Workers set metal type by hand, ink it, and press one sheet at a time.",
      "New England values reading so people can read the Bible. Massachusetts requires towns to set up schools."
    ],
    facts: [
      "Most colonists lived on farms and made much of what they needed at home.",
      "A hornbook is a wooden paddle with a printed alphabet page under a clear sheet of horn.",
      "Candles were dipped repeatedly in tallow or beeswax (also bayberry).",
      "Printers set metal type by hand, inked it, and pressed one sheet at a time—Franklin began as a printer’s apprentice.",
      "New England valued literacy for Bible reading; a 1647 Massachusetts law required towns to set up schools."
    ],
    check: [
      { q: "What is a hornbook?",
        choices: ["A wooden paddle with a printed alphabet page under a clear sheet of horn", "A musical horn", "A book about cattle", "A newspaper"],
        explain: "Young children learned their letters from hornbooks." },
      { q: "How were colonial candles often made?",
        choices: ["By dipping wicks again and again into melted tallow or beeswax", "By buying them only from England", "By pouring plastic molds", "By carving them from wood"],
        explain: "Families dipped candles at home." }
    ],
    checkPool: [{"q": "How did colonial printers produce newspapers and books?", "choices": ["By setting metal type by hand, inking it, and pressing one sheet at a time", "With steam-powered rotary presses", "By copying every page with a feathered quill only", "By carving each page from cedar bark"], "explain": "Printing was slow, skilled hand labor—Benjamin Franklin began as a printer's apprentice."}, {"q": "Why did New England place such a high value on literacy and towns setting up schools?", "choices": ["So people could read the Bible for themselves", "So sailors could read French treaties", "So planters could manage rice paddies", "Because Parliament paid every teacher's salary"], "explain": "New England's 1647 school law reflected its belief that citizens should read Scripture and laws."}]
  },
  "s6-ideas": {
    title: "The Great Awakening and the Enlightenment",
    cueTimes: [0, 9.51, 16.36, 24.84, 34.06], // narration starts 0.5 s after each cue
    cues: [
      "In the 1730s and forties, the Great Awakening sweeps the colonies. Preachers Jonathan Edwards and George Whitefield call people to personal faith.",
      "Huge outdoor gatherings hear Whitefield's voice. People feel freer to choose their own churches.",
      "The Enlightenment teaches that reason and science can explain the world. John Locke writes of natural rights to life, liberty, and property.",
      "In 1731, Benjamin Franklin helps start the Library Company of Philadelphia, a lending library. He also publishes Poor Richard's Almanack.",
      "In 1752, Franklin's kite experiment shows that lightning is electricity. Ideas of rights and reason will shape a new nation."
    ],
    facts: [
      "The Great Awakening (1730s–1740s) was a religious revival; Jonathan Edwards and George Whitefield were leading preachers.",
      "Whitefield’s outdoor voice reached huge gatherings; people felt freer to choose their own churches.",
      "Enlightenment thinkers like John Locke wrote of natural rights to life, liberty, and property.",
      "Franklin helped found the Library Company of Philadelphia (1731) and published Poor Richard’s Almanack.",
      "Franklin’s 1752 kite experiment showed lightning is electricity; rights-and-reason ideas later shaped the nation."
    ],
    check: [
      { q: "Which of these did Benjamin Franklin start in 1731?",
        choices: ["The Library Company of Philadelphia, a lending library", "Harvard College", "The House of Burgesses", "The Dutch West India Company"],
        explain: "Members pooled money to buy books to share." },
      { q: "Which Enlightenment idea did John Locke emphasize?",
        choices: ["Natural rights to life, liberty, and property", "Divine right of kings only", "That colonies must never trade", "That reading was unnecessary"],
        explain: "Locke’s rights ideas later influenced American founders." }
    ],
    checkPool: [{"q": "Which two leading preachers are named for the Great Awakening of the 1730s–1740s?", "choices": ["Jonathan Edwards and George Whitefield", "John Locke and William Penn", "Thomas Paine and Benjamin Franklin", "John Smith and John Winthrop"], "explain": "Edwards and Whitefield stirred huge revivals, encouraging people to choose their own churches."}, {"q": "What did Benjamin Franklin's 1752 kite experiment prove?", "choices": ["Lightning is electricity", "Wind can power a printing press", "Compass needles point south", "Steam lifts heavy iron plows"], "explain": "Franklin's 1752 experiment demonstrated that lightning is a form of electricity."}]
  }
};
GAME_CONTENT.videoAttach = { s1: { beringia: "s1-beringia", clovis: "s1-clovis-points", agriculture: "s1-early-maize" } }; // newer scrolls use videoKey on the lesson
/* Attach entries to lessons and add check questions to each trial pool. */
(function () {
  var V = GAME_CONTENT.videos, A = GAME_CONTENT.videoAttach;
  GAME_CONTENT.sections.forEach(function (s) {
    s.lessons.forEach(function (l) {
      var key = l.videoKey || (A[s.id] && A[s.id][l.topic]);
      var v = key && V[key]; if (!v) return;
      l.videoKey = key; v.section = s.id; v.topic = l.topic;
      if (!v.facts && l.videoFacts) v.facts = l.videoFacts;
      if (!v.title) v.title = l.videoTitle || l.title;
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
