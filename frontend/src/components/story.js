/* Starter "Our story" (English; visitors can switch the whole site to Hindi with the A/अ button), shown on the Our Story page until a story is written in Admin > About us & owner.
   Based on the owner's own account, the newspaper clippings and the Asia Book of Records listing. */
export const STORY_TITLE = 'From Scrap to Art: The Story of Master Shubham Verma';
export const STORY_INTRO = 'The story of Master Shubham Verma is one of struggle, a passion for turning scrap into art, and unshakeable patience. He comes from an ordinary family in Patna, Bihar.';
export const STORY_CHAPTERS = [
  { title: 'Starting at NIFT, and the urge to think differently', body: [
    'Shubham\'s artistic journey began when he studied Fashion & Lifestyle Accessory Design at NIFT (National Institute of Fashion Technology), Patna. He always wanted to do something completely different from ordinary artists. He did not want to paint in the traditional way with colours and a brush.'] },
  { title: 'Inspiration from the internet and Simon Berger', body: [
    'While searching online, Shubham came across the work of the Swiss artist Simon Berger, who creates portraits by striking glass. Very few people in India knew about this art (shattered glass art). Shubham made up his mind to learn this difficult and risky art.'] },
  { title: 'Scrap glass and hard practice', body: [
    'The beginning was very challenging, because in this art a single wrong strike can ruin all the effort. Buying expensive new glass was beyond his budget, so he turned to car repair garages and scrap shops.',
    'He began bringing home discarded, broken car windshield glass. Sitting on the roof of his house or in a small room, he practised making precise cracks on glass for years.'] },
  { title: 'Success and the journey of records', body: [
    'Years of hard work paid off. With the help of a brush, cello tape, quick-fix glue, a glass cutter and an angle grinder, Shubham created a huge 29 × 40 inch portrait of Lord Ganesha on car windshield glass, which was recorded in the India Book of Records.',
    'After this, the Asia Book of Records conferred the title of "Grand Master" on him. Doordarshan and several news channels interviewed him and honoured him as "Bihar ka Beta" (Bihar\'s son).'] },
  { title: 'The "Vasudhaiva Kutumbakam" project', body: [
    'Today Shubham is not limited to setting records. He has started a project called "Vasudhaiva Kutumbakam", through which he spreads the message of environmental protection and waste recycling ("kabad se jugaad", making the best of scrap).',
    'He wants to show society that what the world throws away as garbage, like a broken piece of glass, can also be turned into a priceless artwork with the right thinking and hard work.'] },
];

/** The starter story as HTML, so the owner can open it in the editor and change it. */
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const storyToHtml = () =>
  `<p>${esc(STORY_INTRO)}</p>` + STORY_CHAPTERS.map((c, i) => `<h2>${i + 1}. ${esc(c.title)}</h2>${c.body.map((p) => `<p>${esc(p)}</p>`).join('')}`).join('');
