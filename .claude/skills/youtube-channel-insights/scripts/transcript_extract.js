// Run in the built-in browser right after navigating to https://www.youtube.com/watch?v=<id> (javascript_tool).
// Opens the page's own "Show transcript" panel and returns a compact extract instead of the whole transcript.
// Adapted from the Politics / Automobiles skill of the same name (same page logic, health and Ayurveda keywords).
// MODE:
//  'health' (default) = opening (first ~12 segments, where the promise of the video sits) + keyword hits for
//                       practices, remedies, claims and warnings in English and Devanagari-Hinglish + closing lines.
//  'full'             = everything (long workshops are huge; slice T instead, e.g. T.slice(0, 70)).
const MODE = 'health';
const CAP = 3600;
const sleep = ms => new Promise(r => setTimeout(r, ms)); await sleep(3000);
if (document.body.innerText.includes('Members-only content')) { 'MEMBERS ONLY' } else {
  document.querySelector('#description-inline-expander #expand, tp-yt-paper-button#expand')?.click(); await sleep(700);
  const desc = (document.querySelector('#description-inline-expander, #description')?.innerText || '').replace(/\s+/g, ' ').slice(0, 300);
  const date = (document.documentElement.innerHTML.match(/"publishDate":"([^"]+)"/) || [])[1] || '?';
  [...document.querySelectorAll('button')].find(b => /Show transcript/i.test(b.innerText))?.click();
  let segs = []; for (let i = 0; i < 15; i++) { await sleep(1000); segs = [...document.querySelectorAll('ytd-transcript-segment-renderer, transcript-segment-view-model')]; if (segs.length) break; }
  const T = segs.map(s => s.innerText.replace(/\s+/g, ' ').trim().replace(/^(\d+:\d+(:\d+)?)\s+[\d a-z,]+?(seconds?|minutes?|hours?)\s/, '[$1] '));
  let body;
  if (!T.length) body = 'NO TRANSCRIPT';
  else if (MODE === 'full') body = T.join(' ');
  else {
    const kw = /cure|reverse|heal|detox|toxin|disease|diabetes|thyroid|blood pressure|cholesterol|cancer|pcos|acid|constipat|gut|immun|medicine|tablet|doctor|study|research|science|proof|ayurved|naturopath|fast|juice|raw|fruit|sprout|salad|ghee|oil|salt|sugar|milk|dairy|wheat|millet|tea|coffee|enema|mud|sun|sleep|wake|morning|evening|empty stomach|glass|minutes|days|times a|avoid|never|always|must|mistake|danger|side effect|warning|pregnan|child|elder|kidney|मधुमेह|डायबिटीज|थायराइड|बीपी|कैंसर|ठीक|इलाज|बीमारी|रोग|दवाई|दवा|डॉक्टर|डिटॉक्स|टॉक्सिन|उपवास|व्रत|जूस|फल|कच्चा|सलाद|घी|तेल|नमक|चीनी|शुगर|दूध|गेहूं|मिलेट|चाय|कॉफी|एनिमा|धूप|नींद|सुबह|खाली पेट|गिलास|मिनट|दिन|कभी नहीं|हमेशा|गलती|नुकसान|सावधान|गर्भ|बच्चे|किडनी|आयुर्वेद|पाचन|पेट/i;
    const head = T.slice(0, 12).join(' ');
    const tail = T.slice(-20).join(' ');
    const hits = T.slice(12, -20).filter(t => kw.test(t)).join(' ');
    body = 'HEAD: ' + head.slice(0, 900) + '\nHITS: ' + hits.slice(0, 1600) + '\nEND: ' + tail.slice(-1100);
  }
  document.title.slice(0, 70) + ' | ' + date.slice(0, 10) + ' | segs=' + T.length + '\nDESC: ' + desc + '\n' + body.slice(0, CAP);
}
