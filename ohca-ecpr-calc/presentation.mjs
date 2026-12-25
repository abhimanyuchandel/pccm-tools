export function formatProbability(p) {
 if(!Number.isFinite(p)||p<0||p>1) throw Error('Invalid probability');
 return p<0.001 ? '<0.1%' : p>0.999 ? '>99.9%' : (100*p).toFixed(1)+'%';
}
