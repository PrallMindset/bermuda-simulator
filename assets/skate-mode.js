// Only the arcade input path is available. Ignore preferences from older
// releases and keep the original pause navigation and mount instructions.
export function improveSkateMode(source) {
  const start = "  const gesture=makeSkateFlick(), pref='bermuda-skate-controls-1';";
  const end = '  function clearSim(state) {';
  const setter = '  function setSim(enabled) {';
  const next = '  let owner=null, pending=0, last=0, flipDir;';
  const api = 'physicsPad,reset,simActive,setSim,';
  for (const anchor of [start,end,setter,next,api]) {
    if (!source.includes(anchor) || source.indexOf(anchor)!==source.lastIndexOf(anchor))
      throw Error('Skate input changed: '+anchor);
  }
  source = source.slice(0,source.indexOf(start))+
    '  const gesture=makeSkateFlick(), sim=false;\n  let foot=0;\n'+
    source.slice(source.indexOf(end),source.indexOf(setter))+
    source.slice(source.indexOf(next));
  return source.replace(api,'physicsPad,reset,simActive,');
}
