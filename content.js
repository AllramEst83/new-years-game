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
        { type: "text", tab: "Gåta", text: "Jag är klädd för fest fast julen redan har varit. Jag står ute hela natten och lyser i rött, grönt, gult och blått. Vem är jag?" },
        { type: "cipher", tab: "Kod", text: "Leta mitt på bakgården", shift: 3 },
        { type: "flashlight", tab: "Lykta", src: "media/gran.jpg", alt: "Ett träd med färgglada lampor i mörkret" },
        { type: "text", tab: "Hjälp", text: "Gå till julgranen mitt i trädgården bakom huset." },
      ],
    },
    {
      title: "Skatt 2", color: "#ff5fa2", words: ["SCHAKT", "FOLK"],
      clues: [
        { type: "text", tab: "Gåta", text: "Jag är rund och grå och står långt borta. Jag ser ut som en brunn, men i mig finns bara jord." },
        { type: "scramble", tab: "Pussel", word: "BETONGRÖR", reward: "Rätt! Det står längst bort på tomten." },
        { type: "flashlight", tab: "Lykta", src: "media/betongror.jpg", alt: "Något runt och ljust i mörkret" },
        { type: "text", tab: "Hjälp", text: "Gå till betongröret i bortre änden av tomten." },
      ],
    },
    {
      title: "Skatt 3", color: "#b98cff", words: ["SISU", "BESLUTSAM"],
      clues: [
        { type: "text", tab: "Gåta", text: "Jag har många långa gröna tungor men säger aldrig något. Jag fryser inte fast det är vinter. Jag bor intill en stig." },
        { type: "cipher", tab: "Kod", text: "Vid stigen till höger", shift: 4 },
        { type: "image", tab: "Foto", src: "media/buske.jpg", alt: "Avlånga gröna blad", text: "Var växer de här bladen?" },
        { type: "text", tab: "Hjälp", text: "Sök vid busken med de långa bladen, till höger på baksidan, längs en av stigarna." },
      ],
    },
    {
      title: "Skatt 4", color: "#3ddc84", words: ["LÖYLY", "BASTUÅNGA"],
      clues: [
        { type: "text", tab: "Gåta", text: "Jag hjälper elden att leva och stugan att bli varm. Mina bitar vilar i rader tills någon behöver dem." },
        { type: "scramble", tab: "Pussel", word: "CARPORTEN", reward: "Rätt! Leta efter träet där." },
        { type: "image", tab: "Foto", src: "media/vedstall.jpg", alt: "Närbild på staplade vedklabbar", text: "Var ligger de här?" },
        { type: "text", tab: "Hjälp", text: "Titta vid vedstället i den öppna carporten." },
      ],
    },
    {
      title: "Skatten", color: "#ffd23f",
      clues: [
        { type: "text", tab: "Gåta", text: "Ni kan gå ovanpå mig med era fötter. Men godiset gömmer sig där ingen går: under mig." },
        { type: "cipher", tab: "Kod", text: "Kika under det röda", shift: 5 },
        { type: "flashlight", tab: "Lykta", src: "media/dack.jpg", alt: "Saker gömda i mörkret under något rött" },
        { type: "text", tab: "Hjälp", text: "Lys under det röda däcket som går ut från huset på baksidan." },
      ],
    },
  ],
};
