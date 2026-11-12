// Starter links supplied by the owner. Each can be replaced or removed in Admin > Highlights (News links / Videos).
// Tracking parts of the URLs (fbclid, rdid, utm_*, branch) were removed; nothing here is a claim we wrote ourselves.
const FB = 'https://www.facebook.com';
const P = (id) => `${FB}/shubham.verma.426776/posts/${id}`;

export const DEFAULT_NEWS = [
  { org: 'ETV Bharat', date: '10 December 2021', title: 'मिलिए बिहार के सिमोन बर्जर से.. कांच पर छेनी-हथौड़ी चलाकर करते हैं अनूठी चित्रकारी', detail: 'Feature video and report on ETV Bharat.', link: 'https://www.etvbharat.com/hindi/bihar/videos/bharat/simon-berger-of-bihar-shubham-of-patna-becomes-famous-artist/bh20211210215539265' },
  { org: 'Asia Book of Records', date: '31 October 2026', title: 'Grand Master – Shubham Verma', detail: 'Titled Grand Master for a large-size portrait of Lord Ganesha on car front windshield glass (29 × 40 inches), confirmed on 24 August 2026.', link: 'https://www.asiabookofrecords.com/grand-master-shubham-verma/', image: '/brand/abr-grandmaster-certified.webp' },
  { org: 'Dainik Bhaskar', date: '', title: 'हथौड़े से चित्रकारी, मिलिए बिहार के सिमोन बर्जर से: कार के बेकार शीशे पर हथौड़ा मार उकेर देते हैं चित्रकारी, NIFT के रहे हैं स्टूडेंट', detail: 'Report in Dainik Bhaskar, Patna.', link: 'https://www.bhaskar.com/local/bihar/patna/news/simon-berger-of-bihar-patna-nift-student-shubham-becomes-famous-artist-bihar-bhaskar-latest-news-129180466.html' },
  { org: 'Dainik Bhaskar', date: '', title: 'रंग-ब्रश से नहीं, हथौड़े से चित्रकारी करता बिहार का शुभम: इंडिया बुक ऑफ रिकॉर्ड में मिली जगह; कार के शीशे पर उतारी भगवान गणेश की छवि', detail: 'Report on the India Book of Records entry.', link: 'https://www.bhaskar.com/local/bihar/patna/news/shubham-of-bihar-paints-with-hammer-found-place-in-india-book-of-records-for-his-artwork-129445620.html' },
];

const fb = (kind, n, link) => ({ org: 'Facebook', date: '', title: `${kind} ${n}`, detail: '', link });
export const DEFAULT_VIDEOS = [
  { org: 'YouTube', date: '', title: 'Live Interview of Shubham Verma, 1st Shattered Glass Artist of INDIA @Doordarshan #mastershubhamverma', detail: '', link: 'https://www.youtube.com/watch?v=eS9WiyLtk1I' },
  { org: 'Dainik Bhaskar', date: '', title: 'Video report: हथौड़े से चित्रकारी, मिलिए बिहार के सिमोन बर्जर से', detail: '', link: 'https://dainik-b.in/B1F7khWwIlb' },
  fb('Facebook reel', 1, `${FB}/reel/3472013059574945`),
  fb('Facebook reel', 2, `${FB}/reel/265628938893102`),
  fb('Facebook video', 1, `${FB}/watch/?v=1346351192514739`),
  fb('Facebook video', 2, `${FB}/watch/?v=1241369606421724`),
  fb('Facebook post', 1, P('pfbid02r5tDrZsgfDa7u6tP6aapKdVy6MiqhMxNce5zZydw7EWh9dBiPFbUnmu2Hrb19txil')),
  fb('Facebook post', 2, P('pfbid038BQr4yMCMtJ1d1vGeckjyiuQmL3ZtdHtDLLE5W6oPBmhZiKu4jnX5KaNtsfvWFAbl')),
  fb('Facebook post', 3, P('pfbid0AAxY1qf5SQJkmHDpv1QmcksKUPZ5qpEGejvqCvWpfZgcUWeP1cwtTHYuYJjJWwjyl')),
  fb('Facebook post', 4, P('pfbid02BYF6TkhJ1DSfKUS68LvgHoya6jA1QDdaSEskWHSwpHkGPDHdoDmheMrgvwuaoSHal')),
  fb('Facebook post', 5, P('pfbid02bTKa2bwjPM3TykHBxTyYte3qyoURxLkyFVghaUvuFiZ5VCQikq4Gxx4879k8PMZPl')),
  fb('Facebook post', 6, P('pfbid0uG847h1eFNoiEMuhL6DDY8qHPqvZFqitZLWxJ2hsMqkNgHwLN8D37iJ7UeD3pBXVl')),
  fb('Facebook photo', 1, `${FB}/photo.php?fbid=2123454231097508&set=a.124793067630311&type=3`),
  fb('Facebook story', 1, `${FB}/story.php?story_fbid=27304725579210359&id=100002988566355`),
  fb('Facebook story', 2, `${FB}/story.php?story_fbid=3883536861755894&id=100002988566355`),
  fb('Facebook story', 3, `${FB}/story.php?story_fbid=3514541521988765&id=100002988566355`),
];
