"use strict";
/*
  HÄR ÄNDRAR DU SKATTERNA. Det är den enda fil du behöver röra.

  words: orden på lappen vid gömman. Vilket som helst av dem duger.
         Å, Ä och Ö får användas. Stora/små bokstäver spelar ingen roll.
         Sista platsen (godiset) har inga ord.
  clues: en flik per ledtråd. Typer:
    { type: "text",       tab: "Gåta",  text: "..." }
    { type: "cipher",     tab: "Kod",   text: "HEMLIGT MEDDELANDE", shift: 3 }
    { type: "scramble",   tab: "Pussel", word: "BREVLÅDAN", reward: "Gå dit!" }
    { type: "flashlight", tab: "Lykta", text: "..." }   (eller src: "media/bild.jpg")
    { type: "image",      tab: "Foto",  src: "media/bild.jpg", alt: "...", text: "..." }
    { type: "video",      tab: "Film",  src: "media/film.mp4", text: "..." }
    { type: "audio",      tab: "Ljud",  src: "media/ljud.mp3", text: "..." }
*/
const HUNT = {
  // Fungerar vid alla platser om en lapp försvinner. Bara för vuxna!
  adultWord: "RAKETEN",

  treasures: [
    {
      title: "Skatt 1", color: "#ff8a3d", words: ["ROSKIS", "SOPKORG"],
      clues: [
        { type: "text", tab: "Gåta", text: "Jag hjälper elden att leva och stugan att bli varm. Mina bitar vilar i rader tills någon behöver dem." },
        { type: "cipher", tab: "Kod", text: "Titta där veden vilar", shift: 3 },
        { type: "text", tab: "Hjälp", text: "Leta vid vedboden, där klabbarna sover i rader." },
      ],
    },
    {
      title: "Skatt 2", color: "#ff5fa2", words: ["SCHAKT", "FOLK"],
      clues: [
        { type: "text", tab: "Gåta", text: "Jag har en mun men talar aldrig. Jag slukar brev och räkningar men blir aldrig mätt." },
        { type: "scramble", tab: "Pussel", word: "POSTLÅDAN", reward: "Rätt! Gå dit och leta efter lappen." },
        { type: "text", tab: "Hjälp", text: "Titta vid postlådan." },
      ],
    },
    {
      title: "Skatt 3", color: "#b98cff", words: ["SISU", "BESLUTSAM"],
      clues: [
        { type: "text", tab: "Gåta", text: "Jag har legat här längre än någon i huset har levt. Jag är grå, tung och flyttar mig aldrig, inte ens för ett troll." },
        { type: "flashlight", tab: "Lykta", text: "Stor, grå och gammal. Leta bakom stenen." },
        { type: "text", tab: "Hjälp", text: "Sök vid den stora stenen." },
      ],
    },
    {
      title: "Skatt 4", color: "#3ddc84", words: ["LÖYLY", "BASTUÅNGA"],
      clues: [
        { type: "text", tab: "Gåta", text: "Grön är jag sommar som vinter. Jag har tusen nålar men syr aldrig en enda söm." },
        { type: "cipher", tab: "Kod", text: "Under den gamla granen", shift: 5 },
        { type: "text", tab: "Hjälp", text: "Gå till den gamla granen vid skogskanten." },
      ],
    },
    {
      title: "Skatten", color: "#ffd23f",
      clues: [
        { type: "text", tab: "Gåta", text: "Sista gömman! Här går folk in frusna och kommer ut röda. Ångan viskar var godiset väntar." },
        { type: "scramble", tab: "Pussel", word: "BASTUN", reward: "Rätt! Godiset väntar där." },
        { type: "flashlight", tab: "Lykta", text: "Leta vid trappan." },
        { type: "text", tab: "Hjälp", text: "Titta vid bastutrappan." },
      ],
    },
  ],
};
