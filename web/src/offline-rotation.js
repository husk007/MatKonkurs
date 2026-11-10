// Offline banks are finite: a long series of papers rotates families instead of stopping.
// A new paper always avoids the previous one and as many earlier papers as the bank allows;
// numbers are drawn afresh, so a reused family is a new instance, never a copied paper.
const exhausted=e=>/^Brak (nowych|wystarczającej)/.test(String(e?.message));
export function rotating(recent,select){for(let k=recent.length;;k--){try{return select(recent.slice(0,k))}catch(e){if(k<=1||!exhausted(e))throw e}}}
/** Union histories (OMJ, Olimpus): when every family was used, keep only the previous paper's ids. */
export function rotatingUnion(used,previousCount,select){try{return[select(used),used]}catch(e){if(!exhausted(e))throw e;const prev=used.slice(-previousCount);return[select(prev),prev]}}
