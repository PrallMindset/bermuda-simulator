// The tour is serialized into the game at build time. Keep all geometry
// deterministic and independent of the scene, camera and the active race.
export function SnowLayout(index) {
  // Gates, cruise and boost speeds, gravity, bank start, wall height,
  // steering grip, and the outward pull in bends.
  const [gates,cruise,boost,gravity,bankStart,wall,grip,bend]=[
    [[840,1770,2700],   27.5,40,15.6,22,6.6,1.00,.78],
    [[990,2040,3060],   26,38.5,14.9,21,6.8,1.06,.65],
    [[720,1500,2220],   25,37.5,15.7,21,7.1,1.13,.53],
    [[1200,2490,3600],  30,43,15.1,22,9,.96,1.10],
    [[1110,2220,3210],  27,39.5,16.3,22,7.8,1.04,.92],
    [[870,1650,2460],   26.5,39,15.4,22,6.3,1.03,.69]
  ][index];
  const length=gates[2], bank=wall/(32-bankStart)**2;

  // Control the direction at each landmark (metres, dx/ds). Integrate
  // smoothstep between keys for a centre line with continuous curvature.
  const headings=[
    // Neonhafen. Exit the floodlit bowl into the esses, cross the loading
    // docks and change direction twice on the way between the bridges.
    [[0,0],[64,0],[180,.44],[300,-.56],[438,.59],[590,-.37],[710,-.35],[845,.34],
     [970,.57],[1100,-.57],[1230,.04],[1370,.05],[1510,-.59],[1640,.64],[1770,.1],
     [1900,-.61],[2010,-.57],[2170,.61],[2300,.33],[2430,-.65],[2560,.17],[2660,0],[2700,0]],
    // Chromdom. Sweep around the arena, straighten into the half-pipe,
    // pass through the light sculpture and spiral out to the home straight.
    [[0,0],[60,0],[200,-.55],[330,-.46],[490,.48],[645,.61],[780,-.44],[900,-.38],
     [1010,0],[1210,0],[1370,.21],[1520,-.23],[1690,0],[1940,0],[2060,.47],
     [2200,.63],[2350,-.53],[2490,-.62],[2630,.22],[2760,.59],[2900,-.37],[3000,0],[3060,0]],
    // Polarlicht. A sequence of short slalom turns opens out into one
    // long traverse through the clearing and a crescent round the lake.
    [[0,0],[48,0],[145,.43],[248,-.47],[358,.52],[474,-.5],[586,.47],[704,-.4],
     [852,-.52],[1010,.54],[1160,.42],[1300,-.43],[1450,-.16],[1590,.32],[1730,.54],
     [1910,-.49],[2060,-.46],[2170,0],[2220,0]],
    // Gipfelsturm. The ridge winds tightly. The viaduct permits a long,
    // fast traverse before the blind reverse turns in the canyon.
    [[0,0],[72,0],[220,.65],[365,-.69],[515,.71],[675,-.63],[786,-.71],[944,.72],
     [1080,.49],[1210,-.59],[1360,-.67],[1510,.39],[1680,.43],[1820,.28],[1990,-.58],
     [2170,-.45],[2320,.65],[2480,.08],[2620,-.72],[2770,.69],[2920,.68],[3070,-.71],
     [3210,-.51],[3350,.67],[3490,-.15],[3560,0],[3600,0]],
    // Kupferwald. Winding forest, offset mill yards and a rail corridor
    // with broad parallel lines down to the valley.
    [[0,0],[60,0],[194,-.55],[321,.6],[454,-.37],[585,.54],[730,-.62],[852,-.53],
     [997,.55],[1110,.44],[1230,-.54],[1375,-.51],[1510,.22],[1630,-.13],[1750,.61],
     [1870,.43],[2010,-.64],[2155,.24],[2280,0],[2440,0],[2620,-.35],[2780,.38],
     [2910,.31],[3030,-.46],[3150,0],[3210,0]],
    // Eisbrand. An open glacier gives way to short bends through the
    // caves, a sharp reveal at the beach and a long rolling finish.
    [[0,0],[55,0],[190,.44],[345,.39],[520,-.5],[686,-.43],[828,.31],[968,.52],
     [1090,-.48],[1210,.54],[1340,-.57],[1480,.43],[1620,.52],[1780,-.61],[1940,-.4],
     [2100,.45],[2260,-.28],[2390,0],[2460,0]]
  ][index];
  let offset=0;
  headings[0].push(offset);
  for(let i=1;i<headings.length;i++) {
    const [a,m]=headings[i-1], [b,n]=headings[i];
    offset+=(b-a)*(m+n)*.5;
    headings[i].push(offset);
  }
  function segment(s) {
    let a=0, b=headings.length-1;
    while(b-a>1) {
      const i=(a+b)>>1;
      if(headings[i][0]<=s) a=i;
      else b=i;
    }
    return a;
  }
  function center(s) {
    const i=segment(s), [a,m,base]=headings[i], [b,n]=headings[i+1];
    const u=(s-a)/(b-a);
    return base+(s-a)*(m+(n-m)*u*u*(1-.5*u));
  }
  function tangent(s) {
    const i=segment(s), [a,m]=headings[i], [b,n]=headings[i+1];
    const u=(s-a)/(b-a);
    return m+(n-m)*u*u*(3-2*u);
  }

  // Coordinates are metres down the hill and metres right of its centre.
  // Kickers [lip, lane, half-width, height, run], rings [s, lane, height],
  // rails [from, to, lane], ice [from, to, lane, half-width] and rounded
  // snow features [from, to, lane, half-width, height].
  const {ramps,pads,rings,ice,rails,rollers}=[
    // Neonhafen. The left loading dock has the big airs. The right dock
    // leads onto the gantry rail. Rejoin before the high bridge kicker.
    {
      ramps:[
        [100,0,13,6,26],[226,-12,8,7,28],[226,10,9,3,18],[350,-5,12,5,24],
        [474,4,13,8,32],[610,-11,9,4,20],[610,10,9,7,30],[740,-1,15,5,26],
        [1012,0,9,5,24],[1120,-11,9,8,30],[1258,-2,15,7,28],
        [1388,-11,8,5,22],[1388,12,8,8,32],[1510,5,12,6,26],[1642,-8,12,8,32],
        [1850,-12,8,6,24],[1850,11,9,4,22],[1986,-3,15,10,38],
        [2120,13,8,7,28],[2270,-9,12,8,32],[2404,0,16,5,26],[2558,0,17,11,40]
      ],
      pads:[
        [54,0],[186,10],[282,-7],[421,5],[559,-10],[690,1],[794,-9],
        [854,-13],[862,12],[973,0],[1074,-12],[1100,13],[1204,-6],[1334,12],
        [1466,6],[1596,-8],[1710,1],[1802,11],[1934,-4],[2070,13],
        [2210,-10],[2350,-1],[2502,0],[2652,4]
      ],
      rings:[
        [124,0,17.5],[249,-12,19],[499,4,21],[634,10,18],
        [1033,0,15],[1144,-11,21],[1281,-2,19],[1414,12,21],[1668,-8,21],
        [1872,-12,17],[2012,-3,23],[2143,13,19],[2294,-9,20],[2588,0,26]
      ],
      rails:[
        [306,371,14],[522,575,-15],[880,964,-13],[892,948,12],
        [1150,1220,13],[1460,1542,-14],[1600,1684,14],[2084,2172,-11],[2228,2318,14]
      ],
      ice:[[264,315,-5,10],[1301,1355,-13,8],[1558,1614,-7,11],[2150,2224,10,9]],
      rollers:[
        [14,48,4,16,.75],[290,322,-14,8,1.15],[382,414,-5,16,.8],
        [516,553,5,15,1.45],[778,834,10,11,1.6],[874,968,0,9,2.4],
        [1074,1138,4,5,1.25],[1158,1198,-7,12,1.2],[1292,1330,3,18,1.3],
        [1424,1458,9,12,.85],[1544,1590,-10,12,1.4],[1718,1764,1,18,1.3],
        [1886,1928,9,12,1],[2032,2066,-6,16,.85],[2182,2206,1,19,.7],
        [2310,2342,-9,12,.9],[2438,2496,0,21,1.7],[2602,2646,10,11,1.25]
      ]
    },

    // Chromdom. Entry rails and a roof launch precede a long half-pipe.
    // Aim for the hub between the metal rails or ride up either wall.
    {
      ramps:[
        [108,0,15,7,30],[254,-11,8,4,22],[254,10,9,8,30],
        [384,4,14,9,34],[576,0,10,6,28],[688,-10,9,7,28],[876,0,17,9,36],
        [1068,0,11,6,26],[1192,-7,5,4,20],[1192,7,5,6,26],[1458,0,12,11,40],
        [1606,-7,5,6,26],[1748,0,11,7,28],[1898,-7,5,7,28],[1898,7,5,4,22],
        [2140,0,16,10,36],[2284,-11,8,5,22],[2284,10,9,8,30],[2398,-12,8,7,26],
        [2524,4,12,6,26],[2664,-11,8,8,30],[2664,11,8,5,22],
        [2806,-2,15,6,28],[2940,0,17,10,38]
      ],
      pads:[
        [62,-2],[208,11],[336,5],[441,-12],[456,12],[532,0],[645,-10],[746,-3],[820,2],
        [1016,0],[1146,7],[1242,-8],[1242,8],[1394,0],[1558,-7],[1698,0],[1848,-7],[2020,3],
        [2080,0],[2236,11],[2352,-12],[2474,4],[2610,-11],[2756,-3],[2882,0],[3020,3]
      ],
      rings:[
        [132,0,19],[280,10,21.5],[410,4,23],[598,0,16],[711,-10,19],[901,0,22],
        [1090,0,17],[1214,7,17],[1486,0,26],[1629,-7,17],[1773,0,20],[1922,-7,19],
        [2167,0,24],[2308,10,21],[2420,-12,19],[2690,-11,22],[2830,-2,17],[2968,0,24]
      ],
      rails:[
        [162,226,-15],[292,376,-14],[462,542,-12],[470,548,12],
        [646,738,13],[755,825,-10],[760,818,11],[1116,1166,-10],
        [1262,1364,-8],[1262,1364,8],[1550,1650,9],[1798,1850,9],[1944,2016,-9],
        [2194,2258,-12],[2354,2444,13],[2588,2630,13],[2754,2838,17]
      ],
      ice:[[718,760,-11,8],[1328,1420,0,5],[1990,2072,8,9],[2704,2750,13,7]],
      rollers:[
        [20,58,-3,16,.85],[151,198,5,12,1.35],[294,328,8,12,1.2],
        [452,520,0,8,2.6],[608,642,5,14,.9],[752,814,0,7,2.2],[920,978,-3,16,1.75],
        [1102,1142,2,9,.95],[1250,1368,0,6,1.65],[1510,1554,-6,7,1.3],
        [1650,1692,-2,10,1.35],[1786,1844,-3,10,1.9],[1936,2012,5,8,1.65],
        [2050,2076,3,16,.75],[2190,2228,7,11,1.15],[2430,2470,-6,12,1.3],
        [2560,2604,-3,14,1.3],[2702,2752,0,15,1.4],[2848,2878,-10,10,.95]
      ]
    },

    // Polarlicht. A forgiving slalom with wide catches. The lake is
    // fastest along the inside edge, with a choice of two long rails.
    {
      ramps:[
        [92,0,16,4,26],[240,-7,12,5,26],[384,8,12,4,22],[540,-5,14,6,30],[640,7,11,4,24],
        [842,3,15,6,30],[986,-11,9,4,24],[986,11,9,6,28],[1118,1,15,5,28],
        [1244,-7,12,5,26],[1388,0,17,7,32],
        [1612,0,16,6,30],[1914,-4,15,5,26],[2078,4,15,7,32]
      ],
      pads:[
        [42,0],[188,-7],[300,4],[346,9],[440,-5],[490,-7],[602,7],[689,0],
        [756,-6],[794,4],[932,11],[1080,1],[1194,-7],[1338,0],[1456,10],
        [1564,0],[1680,12],[1774,-6],[1868,-4],[2018,4],[2162,0]
      ],
      rings:[
        [114,0,12],[262,-7,14],[563,-5,16],[866,3,16],[1009,11,16],[1267,-7,15],
        [1412,0,18],[1636,0,16],[1935,-4,14],[2102,4,18]
      ],
      rails:[
        [158,228,12],[452,532,14],[866,944,-14],[1164,1240,14],
        [1708,1820,14],[1810,1880,-14],[1970,2052,-14]
      ],
      ice:[
        [408,464,-10,10],[880,944,6,13],[1180,1240,-9,10],[1508,1572,2,15],
        [1654,1806,-4,14],[1806,1892,4,13],[1950,2024,7,13]
      ],
      rollers:[
        [124,174,3,7,1.05],[130,174,-10,9,.9],[270,294,6,12,.55],
        [306,342,-7,11,.85],[416,436,3,16,.45],[450,486,-4,12,.95],
        [566,594,8,11,.6],[650,682,-8,12,.7],[730,784,10,11,1.2],
        [882,926,6,14,1.15],[1018,1072,-2,16,1.45],[1150,1186,-6,13,.85],
        [1274,1330,2,16,1.2],[1420,1476,-9,12,1.25],[1512,1556,0,18,.9],
        [1950,2010,6,14,.9],[2120,2156,-3,16,.6]
      ]
    },

    // Gipfelsturm. Crest the ridge at speed, trade the bridge rail for
    // the higher inside lane, then cross the canyon in three long arcs.
    {
      ramps:[
        [118,0,15,9,38],[266,-12,9,10,38],[266,10,10,5,26],[420,9,12,9,34],
        [562,-2,16,10,38],[710,-12,9,8,32],[710,10,10,6,26],[850,0,16,11,40],
        [1012,11,9,10,36],[1068,-11,9,7,30],
        [1314,0,17,12,44],[1480,-11,9,8,32],[1480,11,9,5,24],[1614,9,12,10,36],
        [1782,-1,17,11,42],[1948,-9,12,9,34],[2090,-11,9,6,28],[2090,11,9,9,34],
        [2232,7,13,9,36],[2370,0,17,11,40],
        [2598,-11,9,10,36],[2598,11,9,6,28],[2748,0,16,10,36],[2890,-10,11,8,32],
        [3044,11,10,9,32],[3200,-2,17,10,40],[3348,-11,9,8,30],[3348,11,9,5,26],
        [3480,0,17,13,46]
      ],
      pads:[
        [64,2],[206,-12],[214,12],[364,10],[506,-2],[650,-12],[792,0],[956,11],
        [1014,-12],[1132,7],[1234,0],[1430,-11],[1562,10],[1710,-1],[1892,-10],
        [2030,11],[2168,7],[2308,0],[2440,-8],[2540,-11],[2680,0],[2834,-11],
        [2982,11],[3134,-3],[3298,-12],[3418,0],[3568,-3]
      ],
      rings:[
        [144,0,22],[293,-12,25],[445,9,23],[591,-2,25],[736,-12,21],[878,0,27],
        [1040,11,25],[1093,-11,19],[1344,0,28],[1506,-11,21],[1642,9,25],
        [1812,-1,26],[1973,-9,23],[2118,11,24],[2259,7,23],[2398,0,26],
        [2626,-11,25],[2775,0,25],[2916,-10,21],[3070,11,24],[3228,-2,24],
        [3373,-11,21.5],[3510,0,29]
      ],
      rails:[
        [340,446,-13],[924,992,-14],[1108,1190,9],[1390,1450,14],
        [1532,1670,-12],[1874,1988,14],[2180,2270,-13],[2522,2570,13],
        [2824,2926,13],[2980,3082,-13],[3280,3318,13]
      ],
      ice:[
        [322,378,8,13],[598,674,-6,16],[906,978,8,11],[1146,1224,-9,10],
        [1382,1452,-6,12],[1690,1754,2,18],[1870,1932,-8,12],[2126,2208,9,11],
        [2420,2496,-5,13],[2660,2724,-1,15],[2934,2996,7,14],[3238,3302,-7,11]
      ],
      rollers:[
        [12,58,8,12,1.3],[154,198,-7,14,1.65],[302,358,5,14,2],
        [454,498,-5,17,2],[602,646,9,12,1.5],[742,788,-5,16,1.7],
        [898,950,7,14,1.75],[1104,1192,-9,12,2.7],[1244,1268,2,18,.7],
        [1354,1424,-6,16,2.5],[1514,1558,4,14,1.5],[1662,1704,2,11,1.8],
        [1826,1886,-7,15,2],[1988,2024,-9,12,1],[2128,2162,10,11,1.1],
        [2272,2302,-2,17,1.1],[2410,2484,10,12,2.7],[2500,2534,-8,14,1.15],
        [2634,2674,4,16,1.5],[2790,2830,-9,11,1.5],[2928,2976,9,13,1.75],
        [3082,3128,-7,15,1.8],[3238,3294,-7,15,2],[3386,3412,8,11,.85],
        [3522,3560,-5,17,1.05]
      ]
    },

    // Kupferwald. Staggered trestles in the forest feed paired sawmill
    // lines, then a linked left rail and faster jumping line on the right.
    {
      ramps:[
        [104,0,14,6,28],[226,11,10,5,24],[354,-10,11,7,28],[504,0,14,8,32],
        [656,-11,9,5,22],[656,11,9,7,30],[800,10,11,6,26],[938,-7,13,7,30],
        [1048,4,10,4,20],
        [1228,-11,9,8,32],[1228,11,9,5,24],[1398,0,10,6,26],[1518,12,9,8,32],
        [1664,-12,9,7,30],[1816,0,14,9,34],[1962,-11,9,7,28],[1962,11,9,4,22],
        [2114,3,14,7,28],
        [2320,13,6,6,28],[2474,13,6,8,32],[2620,12,8,6,26],[2770,0,16,9,34],
        [2910,-11,9,7,28],[2910,11,9,5,22],[3070,0,16,10,38]
      ],
      pads:[
        [54,1],[176,11],[302,-10],[454,0],[596,11],[746,10],[886,-7],[1010,4],
        [1166,-11],[1346,0],[1462,12],[1612,-12],[1752,0],[1908,-11],[2052,4],[2174,2],
        [2262,13],[2408,13],[2564,12],[2704,0],[2852,-11],[3004,0],[3154,5]
      ],
      rings:[
        [128,0,17],[250,11,16],[378,-10,19],[530,0,21],[680,11,19],
        [962,-7,18.5],[1254,-11,20],[1420,0,17],[1544,12,20.5],[1689,-12,19],
        [1842,0,22],[1986,-11,19],[2138,3,19],[2342,13,16],[2500,13,20.5],
        [2796,0,22],[2934,-11,19],[3098,0,24]
      ],
      rails:[
        [164,270,-12],[296,394,13],[572,626,-14],[728,842,-13],[870,970,14],
        [1136,1204,13],[1294,1378,-12],[1294,1378,12],[1456,1564,-12],
        [1594,1714,12],[1868,1926,13],[2024,2128,-15],
        [2260,2368,-12],[2416,2526,-12],[2574,2684,-12],
        [2822,2884,13],[2976,3028,-13],[2976,3028,13]
      ],
      ice:[[264,332,4,7],[536,616,8,11],[1080,1138,-8,8],[1432,1490,9,11],
        [1692,1764,-10,10],[2128,2210,9,10],[2674,2724,10,9],[2954,3002,0,8]],
      rollers:[
        [12,48,4,16,1.15],[144,170,7,13,.85],[272,296,-3,8,1.2],
        [392,446,-5,15,2],[546,590,7,14,1.5],[690,742,-4,7,1.95],
        [844,878,-7,12,1.7],[974,1004,-4,17,.95],[1080,1106,4,14,.7],
        [1122,1160,-8,12,1.4],[1286,1340,0,9,2.15],[1432,1456,4,15,.65],
        [1552,1606,0,9,1.75],[1698,1746,-6,15,1.55],[1852,1900,-6,14,1.7],
        [1998,2046,5,13,1.5],[2146,2170,-3,14,.65],
        [2252,2382,0,7,1.9],[2398,2544,0,7,2.4],[2554,2688,-2,6,2.15],
        [2808,2846,-7,15,1.2],[2948,2998,0,9,1.75],[3110,3148,3,15,.9]
      ]
    },

    // Eisbrand. Slippery wide lanes on the glacier narrow to alternating
    // cave walls. The beach line trades ice for low waves and a final gap.
    {
      ramps:[
        [110,0,16,5,28],[254,-11,9,7,28],[254,11,9,4,22],[392,0,15,8,32],
        [552,8,12,7,30],[706,-6,14,8,32],[814,5,11,4,22],
        [960,0,14,6,28],[1084,-10,10,6,26],[1214,10,10,7,28],
        [1354,-11,9,4,22],[1354,11,9,6,26],[1508,0,14,7,30],
        [1754,3,15,7,30],[1900,-11,9,6,26],[1900,10,9,4,22],
        [2046,8,12,5,24],[2188,-4,15,8,32],[2328,0,17,9,34]
      ],
      pads:[
        [50,-1],[198,-12],[342,-4],[502,8],[648,-6],[774,5],
        [902,-4],[1036,-10],[1162,10],[1306,11],[1452,-2],[1598,-6],
        [1694,0],[1848,-11],[1998,8],[2132,-4],[2268,0],[2412,1]
      ],
      rings:[
        [134,0,14],[278,-11,19],[418,0,21],[576,8,18.5],[732,-6,21],
        [984,0,17],[1108,-10,17],[1238,10,19],[1378,11,17],[1532,0,18.5],
        [1778,3,19],[1924,-11,17],[2068,8,15],[2214,-4,21],[2354,0,22]
      ],
      rails:[
        [174,228,14],[482,574,-13],[634,716,14],[1024,1136,13],[1168,1254,-13],
        [1412,1472,-15],[1560,1634,11],[1830,1876,13],[1974,2062,-12],[2244,2292,14]
      ],
      ice:[
        [16,84,8,13],[158,208,-8,14],[292,362,0,21],[438,526,7,14],
        [604,678,-7,14],[752,814,-6,12],[880,944,-3,16],[994,1076,-7,13],
        [1130,1204,9,11],[1270,1338,-6,13],[1404,1464,7,12],[1552,1642,-6,13]
      ],
      rollers:[
        [12,44,-5,15,1],[148,192,-4,16,1.3],[286,336,7,15,1.65],
        [430,496,6,15,2.1],[588,642,-6,15,1.75],[738,770,6,14,.9],[842,864,-4,15,.6],
        [872,898,4,15,.7],[992,1030,-8,13,1.1],[1118,1156,-4,14,1.05],
        [1248,1300,4,15,1.45],[1390,1446,7,14,1.7],[1546,1592,-7,14,1.5],
        [1660,1688,-8,13,.7],[1788,1814,5,16,.65],[1814,1842,-3,14,.85],
        [1934,1960,-3,16,.65],[1960,1992,7,13,.85],[2080,2104,4,17,.7],
        [2104,2126,-4,17,.6],[2220,2262,-7,14,1.15],[2364,2406,3,15,.95]
      ]
    }
  ][index];

  // The main pipe widens gradually through its entrance and exit.
  function pipe(s) {
    if(index!==1) return 0;
    const t=Math.max(0,Math.min(1,(s-1000)/110,(2040-s)/115));
    return t*t*(3-2*t);
  }
  function edge(s) { return bankStart-8*pipe(s); }
  // Full concrete berms, steeper pipe lips, soft shoulders through
  // the trees. Each shape returns to the same grade at the outer rim.
  const contour=[.82,-.5,.38,-.55,.65,.25][index];
  const bins=[];
  for(const roll of rollers) {
    for(let i=roll[0]>>6;i<=roll[1]>>6;i++) (bins[i]??=[]).push(roll);
  }
  function ground(s,x=0) {
    const bowl=pipe(s), rim=bankStart-8*bowl;
    const d=Math.max(0,Math.abs(x)-rim)/(32-rim);
    const form=d && index===5 ? contour*Math.tanh((s-1640)/250) : contour;
    let y=(wall+3.1*bowl)*d*d*(1+form*Math.max(0,1-d)**2);
    const local=bins[s>>6];
    if(local) for(const [a,b,lane,width,rise] of local) {
      if(s<=a || s>=b || Math.abs(x-lane)>=width) continue;
      const along=1-((2*s-a-b)/(b-a))**2;
      const across=1-((x-lane)/width)**2;
      y+=rise*along**3*across**3;
    }
    return y;
  }
  // Start, unboosted pace, preferred lane, rhythm and a stable route ID.
  // A rival can finish its update while a new venue is being selected.
  const field=[[-6,cruise-.3,-11,0,0],[4,cruise-1.1,9,1.3,1],[-3,cruise-1.7,-3,3,2],
    [7,cruise-2.6,13,5,3],[-10,cruise-3.3,-14,7,4]];
  // Plan the five rival lines from the same objects the player sees.
  // Reserve room after a jump for the touchdown or after a rail for its
  // dismount. Rivals still have to steer, charge and catch the rail.
  const routes=field.map(([, ,lane],role)=>{
    const targets=[];
    function add(s,x,value,span,kind=0) {
      const cross=Math.abs(x-lane);
      if(cross>16) return;
      targets.push({s,x,kind,span,value:value-cross*.071});
    }
    for(const [s,x] of pads) add(s,x,role===0||role===2?2.45:1.55,0);
    for(const [s,x,,h] of ramps) add(s,x,(role===1?2.35:1.7)+h*.055,60,1);
    if(role>=3) for(const [a,b,x] of rails) add(a,x,3,b-a,2);
    targets.sort((a,b)=>a.s-b.s);
    const line=[];
    for(const current of targets) {
      const previous=line[line.length-1];
      if(previous && current.s-previous.s<previous.span+14+Math.abs(current.x-previous.x)*2.8) {
        if(previous.value>=current.value) continue;
        line.pop();
      }
      line.push(current);
    }
    return line;
  });
  const ceiling=12+Math.max(...ramps.map(r=>r[3]));
  return {length,gates,ramps,pads,rings,ice,rails,center,tangent,ground,cruise,
    boost,gravity,bank,bankStart,field,ceiling,grip,bend,edge,pipe,routes};
}


// OH tessellates a kicker into metre squares split along the diagonal
// from (s,x) to (s+1,x+1). Read the exact triangle under the bindings.
// Keep analytical height probes for the board normal so a rolling turn
// never snaps to the next facet at an integer lane coordinate.
function rampTriangle(s,x,lip,lane,width,height,length) {
  const row=Math.floor(s), u=s-row;
  if(u===0 && Number.isInteger(x))
    return height*Qk(width-Math.abs(x-lane),width)*(1-(lip-s)/length)**2;
  // The mesh spans a straight chord between successive centre samples.
  if(u) x+=Jo(s)-(Jo(row)*(1-u)+Jo(row+1)*u);
  const col=Math.floor(x), v=x-col;
  const left=Qk(width-Math.abs(col-lane),width);
  const right=Qk(width-Math.abs(col+1-lane),width);
  const a=height*(1-(lip-row)/length)**2;
  const b=height*(1-(lip-row-1)/length)**2;
  return u>=v ? a*left*(1-u)+b*(left*(u-v)+right*v) :
    a*(left*(1-v)+right*(v-u))+b*right*u;
}

// Momentum wants to continue along the old heading when the course bends.
// Express this as a small change in heading in the course reference frame.
function bendDrift(run,speed) {
  const track=SnowTour.current;
  if(!track || run.fall || run.rail>=0) return 0;
  const now=cl(run.s), ahead=cl(run.s+speed*.28);
  return track.bend*vr(speed/24,0,1)*(now-ahead)/(1+now*now);
}

// Give the rider a small rebound on the way back down from a high wall.
// Only the uphill crossing stores energy. Riding across the same contour
// repeatedly cannot keep triggering it.
function pipeExit(run,braking) {
  const track=SnowTour.current, c=run.control;
  if(!track) return;
  if(!track.pipe(run.s) || braking || run.ice || run.fall || !c.bank) {
    c.wallLoad=0;
    return;
  }
  const depth=Math.abs(c.bank);
  if(run.vx*c.bank>0) c.wallLoad=Math.max(c.wallLoad||0,depth);
  else if(c.wallLoad>.48 && depth<c.wallLoad-.1) {
    c.pump=Math.max(c.pump,c.wallLoad);
    c.rebound=Math.max(c.rebound,3.8*c.wallLoad);
    c.wallLoad=0;
  }
}

function tourRival(rider) {
  const track=SnowTour.current, input=rider.input, btn=input.btn;
  const [,pace,lane,phase,role=0]=rider.lane;
  const trail=track.routes[role];
  const pulse=Math.sin(.7*rider.time+phase);
  const skill=(track.difficulty-1)/4;
  rider.cruise=pace+.15+1.45*skill+pulse*.95;
  let index=rider.nextPost||0, post=trail[index];
  while(post && rider.s>post.s+(post.kind===2?post.span:0)) post=trail[++index];
  rider.nextPost=index;
  const distance=post ? post.s-rider.s : Infinity;
  const blend=vr((100-distance)/44,0,1);
  const aim=post ? post.x*blend+(lane+2.6*pulse)*(1-blend) : lane*.6;
  const dx=aim-rider.x;
  const rail=post?.kind===2 && distance<12;
  btn.x=btn.lb=btn.rt=btn.rb=input.jump=false;
  input.moveX=input.moveY=0;
  if(rider.air) {
    const time=rider.landingIn;
    input.moveX=vr((dx-rider.vx*Math.min(time,1.3))*.11,-.36,.36);
    const catchRail=rail && distance<0 && distance>3-post.span && time<.16 &&
      rider.h>=is.railHeight && Math.abs(dx)<1 && Math.abs(dx-rider.vx*time)<1;
    const grab=!catchRail && rider.airTime>.17 && time>.45 && role!==2;
    btn.rb=catchRail;
    btn.lb=grab && lane<0;
    btn.rt=grab && lane>0;
    const drive=role===1 ? .91 : role===2 ? .39 : .54;
    return time>.49 && rider.airTime<drive ? Math.sign(lane) : 0;
  }
  btn.rb=!!rail || rider.rail>=0;
  if(rider.rail>=0 || rider.fall) return 0;
  // Look farther ahead on ice, where a new edge takes longer to bite.
  const predict=rider.ice ? .51 : .23;
  const drift=snowTourBend(rider,rider.speed);
  input.moveX=vr((dx-predict*rider.vx)/10.5-drift,-.79,.79);
  input.moveY=(role===0 ? .25+.3*skill : .06+.26*skill)*Math.sqrt(1-input.moveX**2);
  btn.x=rider.boost>10 && pulse>.89-.51*skill && Math.abs(input.moveX)<.53;
  // Check speed before a bend. Cautious riders lean on their heels
  // earlier and wait until the exit to spend their saved boost.
  const curvature=Math.abs(cl(rider.s+rider.speed*.67)-cl(rider.s));
  const caution=curvature-.115-.125*skill;
  if(caution>0 && rider.speed>track.cruise+1.6+7.5*skill && !rail) {
    input.moveY=-.24-Math.min(.22,caution*2);
    btn.x=false;
  }
  input.jump=role===1 && post?.kind===1 && Math.abs(dx)<4 &&
    rider.lipIn<.51 && rider.lipIn>.08;
  return 0;
}

export function improveLayoutPhysics(source) {
  function edit(anchor,change) {
    const i=source.indexOf(anchor);
    if(i<0 || i!==source.lastIndexOf(anchor)) throw Error('Snow tour physics mismatch: '+anchor);
    source=source.slice(0,i)+change+source.slice(i+anchor.length);
  }
  const helpers='const snowTourRamp='+rampTriangle.toString()+',snowTourBend='+bendDrift.toString()+',snowTourPipe='+pipeExit.toString()+
    ',snowTourDrive='+tourRival.toString()+';';
  edit('const snowCeiling=',helpers+'const snowCeiling=');
  edit('function js(a,t){const e=SnowTour.current?',
    'function js(a,t,normal=false){const e=SnowTour.current?');
  edit('return e+o*Qk(n-Math.abs(t-i),n)*(1-(s-a)/r)**2;',
    'return e+(SnowTour.current&&!normal?snowTourRamp(a,t,s,i,n,o,r):o*Qk(n-Math.abs(t-i),n)*(1-(s-a)/r)**2);');
  edit('const rise=height*Qk(width-Math.abs(x-lane),width);',
    'const rise=SnowTour.current?snowTourRamp(lip,x,lip,lane,width,height,length):height*Qk(width-Math.abs(x-lane),width);');
  edit('(js(lip,run.x)-js(lip,prev.x))/dt','(js(lip,run.x,true)-js(lip,prev.x,true))/dt');
  edit('l=(js(s,t.x+.08)-js(s,t.x-.08))/.16,h=_e.clamp((i-js(s-.2,t.x))/.2',
    'l=(js(s,t.x+.08,true)-js(s,t.x-.08,true))/.16,h=_e.clamp((js(s,t.x,true)-js(s-.2,t.x,true))/.2');
  edit('const dt=Ae.fixedDt, practice=run.spot>=0;',
    'const dt=Ae.fixedDt, practice=run.spot>=0, ceiling=SnowTour.current?.ceiling??snowCeiling;');
  edit('run.h>snowCeiling','run.h>ceiling');
  edit('horizon)>snowCeiling','horizon)>ceiling');
  edit('if (y<=snowCeiling','if (y<=ceiling');
  edit('const depth=vr((Math.abs(run.x)-Pt.bankStart)/(Pt.half-Pt.bankStart-1),0,1);',
    'const rim=SnowTour.current?.edge(run.s)??Pt.bankStart;const depth=vr((Math.abs(run.x)-rim)/(Pt.half-rim-1),0,1);');
  edit('const pull=vr(depth*(1.55+depth),0,1);',
    'const pull=vr(depth*(1.55+depth)*(1-.78*uphill*(SnowTour.current?.pipe(run.s)||0)),0,1);');
  edit('const goal=(.84*c.edge+.16*turn)*steering;',
    'const goal=(.84*c.edge+.16*turn)*steering+snowTourBend(t,speed);');
  edit('(turn ? 14 : 7.7)*(1-.66*bankLoad);',
    '(turn ? 14 : 7.7)*(1-.66*bankLoad)*(SnowTour.current?.grip??1);');
  // A fast diagonal wall ride has just as much kinetic energy as a
  // straight run. Apply the boost-speed arc correction using total speed.
  edit('run.gravity+=4.65*vr((v-29)/10,0,1);',
    'run.gravity+=4.65*vr(((SnowTour.current?(slope?Math.hypot(v,run.vx):pace):v)-29)/10,0,1);');
  edit('const budget=dt*56-', 'snowTourPipe(t,braking);const budget=dt*56-');
  edit('input=Gx();drive(){const[,t,e,s]=this.lane,',
    'input=Gx();drive(){if(SnowTour.current){const spin=snowTourDrive(this);super.step(this.input,spin,0);return}const[,t,e,s]=this.lane,');
  return source;
}
