// The stick is in Gamepad coordinates (+Y down). Event callbacks retain the
// extremes of a fast swipe. Only a fixed step can spend the resulting pop.
function makeSkateFlick() {
  let pole, locked, depart, pop, direction, pressure, manual, dwell, zone;
  // Reuse the board's existing tricks. Each row is a starting sector,
  // each column is a left diagonal, straight or right diagonal finish.
  const tricks=[
    ['dl','dl','dl'], // left
    ['ur','d','r'],   // down-left
    ['l',null,'n'],   // vertical (including nose pops)
    ['vh','dr','ul'], // down-right
    ['u','u','u']     // right
  ];
  let hint, until, arrow, sector;
  function reset() {
    sector=pole=pop=direction=pressure=manual=dwell=zone=arrow=0;
    locked=false;
    depart=until=-Infinity;
    hint='';
  }
  reset();
  function commit(x) {
    pop=pole;
    direction=x>.39 ? 1 : x<-.39 ? -1 : 0;
    pole=manual=zone=dwell=0;
    locked=true;
  }
  function move(x,y) {
    const now=performance.now();
    const length=Math.hypot(x,y), lateral=Math.abs(x);
    pressure=Math.min(1,Math.abs(y));
    if (locked) {
      if (length<.22) locked=false;
      return;
    }
    if (pop) return;
    // The flick window starts when the stick leaves the loaded end. This
    // permits a long crouch, while easing the stick back to rest cancels it.
    const diagonal=y>=.49 && lateral>=.56 && length>=.88;
    const horizontal=lateral>=.87 && pressure<.29;
    if (pole) {
      // The first loaded end fixes the takeoff. Let a lateral pull
      // settle diagonally (keyboard players press left/right first).
      if (Math.abs(sector)===2 && diagonal && sector*x>0) sector=Math.sign(x);
      if (y*pole>=.68 || (sector*x>0 && (diagonal || horizontal))) depart=now;
      else if (now-depart>210) pole=sector=0;
      else if (y*pole<=-.48 && length>=.65) commit(x);
    }
    if (!pole && !pop) {
      if (pressure>=.76 && lateral<.62) pole=Math.sign(y);
      else if (diagonal || horizontal) {
        pole=1;
        sector=Math.sign(x)*(diagonal?1:2);
      }
      if (pole) depart=now;
    }
    // A flick traverses this range too. Count dwell once per physics tick,
    // with a slightly wider exit band for fingers on a small touch stick.
    const side=Math.sign(y);
    const keep=manual===side && manual!==0;
    const half=!pole && !pop && Math.abs(x)<.43 &&
      pressure>=(keep ? .24 : .30) && pressure<=(keep ? .735 : .68) ? side : 0;
    if (zone!==half) { zone=half; manual=dwell=0; }
  }
  function read(input,pad,code) {
    const down=k=>k===code || input.keys.has(k);
    const d=down('ArrowDown'), u=down('ArrowUp');
    const x=Number(down('ArrowRight'))-Number(down('ArrowLeft'));
    if (code==='ArrowDown' || code==='ArrowUp') arrow=code==='ArrowDown'?1:-1;
    if (d || u || x) {
      const y=d && u ? arrow : Number(d)-Number(u);
      const half=down('ShiftLeft') || down('ShiftRight');
      // Key edges can arrive in either order within a diagonal chord.
      if (code && x && !half) {
        if (pole && (code==='ArrowRight'||code==='ArrowLeft') &&
            performance.now()-depart<=210) { commit(x); return; }
        if (pop) direction=x;
      }
      move(x,y*(half ? .5 : 1));
    } else if(input.rightOverride) move(input.rightOverride.x,input.rightOverride.y);
    else move(pad?.axes[2]||0,pad?.axes[3]||0);
  }
  function apply(state) {
    state.sim=true;
    state.simPressure=pressure;
    state.nollie=(pop||pole)<0;
    state.btn.a=!!pole;
    state.btn.x=!!(pop && (sector || direction));
    state.brake=state.down=state.keyPush=state.aHeld=false;
    if (pop) {
      state.simPop=true;
      const id=tricks[sector+2][direction+1];
      if (id) state.trickDir=id;
      const name=id?yr[Mj[id]].name.toUpperCase():'';
      hint=pop<0 ? ('NOLLIE '+name).trim() : name||'OLLIE';
      until=performance.now()+700;
      pop=direction=sector=0;
    }
    if (zone && ++dwell>=9) manual=zone;
    state.simManual=manual;
  }
  function label() {
    if (pole && sector) return ['360 FLIP','SHOVE-IT','','360 SHOVE-IT','IMPOSSIBLE'][sector+2]+' …';
    if (pole) return pole>0?'OLLIE …':'NOLLIE …';
    if (manual) return manual>0?'MANUAL':'NOSE MANUAL';
    return performance.now()<until?hint:'';
  }
  return {read,apply,reset,label};
}

export {makeSkateFlick};
