import React, { useState, useEffect, useRef, useMemo } from "react";
import * as d3 from "d3";

// ============================================================================
// THE MAKING OF MUSIC CITY — geometry & data module
// All land boundaries: us-atlas (Census) TopoJSON, fetched at runtime.
// Rivers, roads, rails: hand-traced schematic alignments along historic routes
// (flagged ILLUSTRATIVE in the footer). Population & event data: sourced.
// ============================================================================

const GEO = {

BBOX: [[-87.68, 35.50], [-85.92, 36.68]],
CORE: [[-86.842, 36.108], [-86.708, 36.212]],
PS: [-86.778, 36.166], // Public Square

// ---- CUMBERLAND RIVER (upstream Carthage -> downstream Clarksville/KY) ----
CUMBERLAND: [
[-85.95,36.260],[-86.07,36.300],[-86.20,36.330],[-86.33,36.345],[-86.46,36.335],
[-86.555,36.310],[-86.655,36.293], // <- Old Hickory Dam (idx 6)
[-86.667,36.270],[-86.678,36.248],[-86.664,36.226],   // down the east side
[-86.686,36.190],[-86.715,36.189],                    // south of Opry (Pennington Bend)
[-86.722,36.206],[-86.718,36.224],                    // up the west side
[-86.736,36.232],[-86.752,36.222],                    // over the top, turning west
[-86.7505,36.198],[-86.740,36.178],                   // down past Shelby Bottoms
[-86.7505,36.161],[-86.7625,36.150],                  // south of East Nashville
[-86.7718,36.157],[-86.7728,36.170],                  // DOWNTOWN REACH, flowing north
[-86.7745,36.184],[-86.790,36.196],[-86.806,36.200],  // hook west (north of MetroCenter)
[-86.812,36.192],[-86.814,36.176],[-86.822,36.162],   // south along MetroCenter's west side
[-86.842,36.152],[-86.862,36.158],[-86.876,36.176],[-86.872,36.196], // Bells Bend loop 1
[-86.886,36.212],[-86.910,36.206],[-86.922,36.186],   // Bells Bend loop 2
[-86.946,36.180],[-86.968,36.196],[-86.992,36.222],
[-87.030,36.252],[-87.060,36.272],                    // Ashland City
[-87.105,36.295],[-87.150,36.330],[-87.200,36.376],
[-87.250,36.420],[-87.300,36.470],[-87.359,36.528],   // Clarksville
[-87.450,36.575],[-87.550,36.615],[-87.650,36.640],
],
DAM_IDX: 6, // Old Hickory Lake = points 0..6 (post-1954)

STONES: [
[-86.390,35.846],[-86.450,35.930],[-86.520,36.000],[-86.570,36.070],
[-86.600,36.120],[-86.618,36.155], // <- Percy Priest Dam (idx 5)
[-86.650,36.172],[-86.672,36.184],[-86.686,36.189],
],
PRIEST_SEG: [1,5], // lake reach post-1968

HARPETH: [
[-86.860,35.900],[-86.868,35.925],[-86.900,35.965],[-86.945,36.005],
[-86.985,36.045],[-87.050,36.075],[-87.099,36.099],[-87.130,36.160],
[-87.135,36.220],[-87.105,36.295],
],
RED: [[-86.800,36.600],[-86.885,36.520],[-87.000,36.500],[-87.150,36.510],[-87.250,36.520],[-87.359,36.528]],
DUCK: [[-86.700,35.520],[-86.850,35.560],[-87.035,35.615],[-87.200,35.620],[-87.400,35.700],[-87.560,35.760]],

// ---- TURNPIKES (radials from the Public Square) ----
PIKES: [
{name:"GALLATIN PIKE", yr:1839, pts:[[-86.778,36.166],[-86.750,36.192],[-86.713,36.256],[-86.658,36.290],[-86.620,36.305],[-86.530,36.350],[-86.447,36.388]]},
{name:"DICKERSON PIKE", yr:1838, pts:[[-86.778,36.166],[-86.768,36.205],[-86.742,36.262],[-86.713,36.323],[-86.685,36.400],[-86.651,36.470],[-86.560,36.530],[-86.516,36.581]]},
{name:"SPRINGFIELD HWY", yr:1838, pts:[[-86.713,36.323],[-86.790,36.420],[-86.885,36.509]]},
{name:"CLARKSVILLE PIKE", yr:1830, pts:[[-86.778,36.166],[-86.812,36.205],[-86.873,36.323],[-86.990,36.400],[-87.150,36.470],[-87.359,36.530]]},
{name:"CHARLOTTE PIKE", yr:1830, pts:[[-86.778,36.166],[-86.832,36.157],[-86.940,36.147],[-87.099,36.160],[-87.230,36.170],[-87.339,36.177]]},
{name:"HARDING PIKE · US-70S", yr:1832, pts:[[-86.778,36.166],[-86.828,36.135],[-86.870,36.112],[-86.940,36.076],[-87.099,36.099],[-87.240,36.090],[-87.388,36.077]]},
{name:"HILLSBORO PIKE", yr:1842, pts:[[-86.778,36.166],[-86.792,36.132],[-86.815,36.103],[-86.862,36.010],[-86.930,35.900],[-86.990,35.820]]},
{name:"FRANKLIN–COLUMBIA PIKE", yr:1830, pts:[[-86.778,36.166],[-86.780,36.120],[-86.783,36.033],[-86.840,35.960],[-86.869,35.925],[-86.930,35.751],[-87.035,35.615]]},
{name:"NOLENSVILLE PIKE", yr:1838, pts:[[-86.778,36.166],[-86.756,36.122],[-86.718,36.050],[-86.669,35.952],[-86.620,35.842]]},
{name:"MURFREESBORO PIKE", yr:1831, pts:[[-86.778,36.166],[-86.742,36.132],[-86.678,36.126],[-86.582,36.016],[-86.519,35.983],[-86.460,35.910],[-86.390,35.846]]},
{name:"LEBANON PIKE", yr:1838, pts:[[-86.778,36.166],[-86.720,36.160],[-86.664,36.166],[-86.600,36.182],[-86.519,36.200],[-86.400,36.205],[-86.291,36.208],[-86.100,36.232],[-85.952,36.252]]},
{name:"NATCHEZ TRACE", yr:1801, dash:true, pts:[[-86.778,36.166],[-86.832,36.120],[-86.920,36.040],[-87.020,35.930],[-87.120,35.800],[-87.300,35.650]]},
{name:"AVERY'S TRACE", yr:1788, dash:true, until:1830, pts:[[-85.920,36.345],[-86.200,36.360],[-86.450,36.330],[-86.600,36.280],[-86.720,36.220],[-86.778,36.166]]},
],

// ---- RAILROADS ----
RAILS: [
{name:"NASHVILLE & CHATTANOOGA", yr:1854, pts:[[-86.778,36.166],[-86.740,36.140],[-86.660,36.068],[-86.582,36.016],[-86.519,35.983],[-86.456,35.912],[-86.390,35.846],[-86.270,35.760],[-86.150,35.690]]},
{name:"LOUISVILLE & NASHVILLE", yr:1859, pts:[[-86.778,36.166],[-86.742,36.222],[-86.713,36.270],[-86.690,36.345],[-86.651,36.470],[-86.600,36.560],[-86.550,36.640]]},
{name:"TENNESSEE & ALABAMA", yr:1859, pts:[[-86.778,36.166],[-86.790,36.100],[-86.783,36.033],[-86.869,35.925],[-86.910,35.800],[-86.970,35.650],[-87.010,35.560]]},
{name:"NASHVILLE & NORTHWESTERN", yr:1864, pts:[[-86.778,36.166],[-86.850,36.150],[-86.990,36.110],[-87.099,36.099],[-87.300,36.050],[-87.560,36.020]]},
{name:"EDGEFIELD & KENTUCKY", yr:1860, pts:[[-86.778,36.166],[-86.792,36.200],[-86.856,36.300],[-86.885,36.509],[-86.940,36.610],[-86.960,36.660]]},
{name:"TENNESSEE CENTRAL", yr:1902, pts:[[-86.778,36.166],[-86.700,36.140],[-86.550,36.128],[-86.400,36.112],[-86.260,36.105],[-86.132,36.100],[-85.952,36.128]]},
],

// ---- STREETCAR RADIALS (horse 1866, electric 1889, abolished Feb 1941) ----
STREETCARS: [
[[-86.778,36.166],[-86.740,36.210]],[[-86.778,36.166],[-86.870,36.110]],
[[-86.778,36.166],[-86.792,36.130]],[[-86.778,36.166],[-86.780,36.092]],
[[-86.778,36.166],[-86.740,36.100]],[[-86.778,36.166],[-86.742,36.172]],
[[-86.778,36.166],[-86.752,36.192]],[[-86.778,36.166],[-86.812,36.170]],
[[-86.778,36.166],[-86.792,36.190]],[[-86.778,36.166],[-86.852,36.152]],
],

// ---- INTERSTATES & PARKWAYS ----
INTERSTATES: [
{name:"I-65", yr:1960, pts:[[-86.780,36.180],[-86.756,36.260],[-86.730,36.340],[-86.690,36.430],[-86.660,36.470],[-86.610,36.560],[-86.580,36.640]]},
{name:"I-65", yr:1965, pts:[[-86.780,36.140],[-86.778,36.060],[-86.800,35.960],[-86.860,35.840],[-86.900,35.720],[-86.920,35.580]]},
{name:"I-40", yr:1965, pts:[[-86.768,36.158],[-86.700,36.152],[-86.664,36.160],[-86.600,36.172],[-86.519,36.198],[-86.400,36.204],[-86.291,36.206],[-86.150,36.190],[-86.050,36.180]]},
{name:"I-40", yr:1968, cut:[0,4], pts:[[-86.768,36.158],[-86.7840,36.1672],[-86.8060,36.1678],[-86.8220,36.1620],[-86.850,36.150],[-86.940,36.100],[-87.099,36.080],[-87.300,36.050],[-87.560,36.000]]},
{name:"I-24", yr:1972, pts:[[-86.782,36.190],[-86.840,36.260],[-86.950,36.340],[-87.100,36.420],[-87.300,36.500],[-87.500,36.600]]},
{name:"I-24", yr:1975, pts:[[-86.762,36.140],[-86.700,36.090],[-86.660,36.045],[-86.582,36.000],[-86.500,35.948],[-86.430,35.880],[-86.390,35.846],[-86.300,35.770],[-86.220,35.700]]},
{name:"I-440", yr:1986, pts:[[-86.818,36.152],[-86.812,36.130],[-86.780,36.118],[-86.746,36.126],[-86.730,36.146]]},
{name:"BRILEY PKWY", yr:1975, pts:[[-86.730,36.146],[-86.690,36.158],[-86.664,36.190],[-86.676,36.228],[-86.716,36.262],[-86.770,36.272],[-86.830,36.252],[-86.862,36.210],[-86.852,36.170]]},
{name:"SR-840", yr:2012, pts:[[-87.121,35.952],[-87.000,35.850],[-86.900,35.780],[-86.750,35.740],[-86.600,35.760],[-86.450,35.800],[-86.330,35.880],[-86.260,35.980],[-86.268,36.100],[-86.291,36.170]]},
],

TORNADO: {yr:2020, until:2025, pts:[[-86.850,36.175],[-86.700,36.190],[-86.450,36.200],[-86.200,36.212],[-86.050,36.220]], label:"EF-3 TRACK · MAR 3 2020"},

// ---- MAIN-MAP LANDMARKS (regional scale) ----
LANDMARKS: [
{n:"THE HERMITAGE", yr:1804, p:[-86.612,36.215], g:"home"},
{n:"FORT NEGLEY", yr:1862, until:1875, p:[-86.7757,36.1417], g:"fort"},
{n:"BERRY FIELD · BNA", yr:1937, p:[-86.678,36.126], g:"air"},
{n:"FORT CAMPBELL", yr:1942, p:[-87.460,36.650], g:"fort"},
{n:"OPRYLAND · OPRY HOUSE", yr:1972, p:[-86.694,36.206], g:"music"},
{n:"NISSAN · SMYRNA", yr:1983, p:[-86.550,35.970], g:"ind"},
{n:"GM · SPRING HILL", yr:1990, p:[-86.920,35.720], g:"ind"},
{n:"ORACLE · RIVER NORTH", yr:2024, p:[-86.765,36.178], g:"ind"},
],

// ---- CORE INSET LANDMARKS ----
CORE_LM: [
{n:"FT NASHBOROUGH", yr:1779, p:[-86.7745,36.1635], g:"fort", dx:7, dy:-2},
{n:"PUBLIC SQUARE", yr:1784, p:[-86.7780,36.1668], g:"civic", dx:0, dy:-8, anchor:"middle"},
{n:"STATE CAPITOL", yr:1845, p:[-86.7844,36.1659], g:"star", dx:-6, dy:-7, anchor:"end"},
{n:"FORT NEGLEY", yr:1862, p:[-86.7757,36.1417], g:"fort", dx:6, dy:3},
{n:"FISK", yr:1866, p:[-86.8047,36.1688], g:"edu", dx:5, dy:10},
{n:"MEHARRY", yr:1876, p:[-86.8090,36.1715], g:"edu", dx:-5, dy:-8, anchor:"end"},
{n:"VANDERBILT", yr:1873, p:[-86.8027,36.1447], g:"edu", dx:-5, dy:3, anchor:"end"},
{n:"RYMAN", yr:1892, p:[-86.7785,36.1612], g:"music", dx:-6, dy:3, anchor:"end"},
{n:"PARTHENON", yr:1897, p:[-86.8134,36.1497], g:"civic", dx:-5, dy:3, anchor:"end"},
{n:"UNION STATION", yr:1900, p:[-86.7840,36.1561], g:"civic", dx:-5, dy:5, anchor:"end"},
{n:"TSU", yr:1912, p:[-86.8320,36.1680], g:"edu", dx:5, dy:-4},
{n:"WSM", yr:1925, p:[-86.7843,36.1628], g:"radio", dx:-6, dy:1, anchor:"end"},
{n:"MUSIC ROW", yr:1955, p:[-86.7918,36.1505], g:"music", dx:-5, dy:5, anchor:"end"},
{n:"“BATMAN” TOWER", yr:1994, p:[-86.7810,36.1647], g:"tower", dx:6, dy:6},
{n:"BRIDGESTONE", yr:1996, p:[-86.7785,36.1592], g:"civic", dx:7, dy:4},
{n:"BICENTENNIAL MALL", yr:1996, p:[-86.7872,36.1712], g:"civic", dx:0, dy:-13, anchor:"middle"},
{n:"NISSAN STADIUM", yr:1999, p:[-86.7705,36.1664], g:"civic", dx:6, dy:-2},
{n:"MUSIC CITY CENTER", yr:2013, p:[-86.7770,36.1552], g:"civic", dx:7, dy:7},
{n:"ORACLE", yr:2024, p:[-86.7650,36.1780], g:"tower", dx:6, dy:-2},
],

// ---- DEMOGRAPHIC DISTRICTS (generalized areas — ILLUSTRATIVE boundaries) ----
DISTRICTS: [
{n:"BLACK BOTTOM", from:1865, razed:1957, p:[-86.7740,36.1568], rx:0.0040, ry:0.0033, note:"freedpeople's quarter · razed for urban renewal"},
{n:"HELL'S HALF ACRE", from:1865, razed:1953, p:[-86.7860,36.1700], rx:0.0048, ry:0.0038, note:"razed · Capitol Hill Redevelopment 1950–58"},
{n:"NORTH NASHVILLE", from:1865, severed:1968, p:[-86.8150,36.1700], rx:0.0145, ry:0.0068, note:"Black main street · severed by I-40, 1968"},
{n:"EDGEHILL", from:1880, p:[-86.7850,36.1400], rx:0.0070, ry:0.0045, note:"Black neighborhood · urban renewal 1960s"},
{n:"GERMANTOWN", from:1850, p:[-86.7880,36.1780], rx:0.0045, ry:0.0035, note:"German immigrant quarter"},
{n:"LITTLE KURDISTAN", from:1992, p:[-86.7370,36.0720], rx:0.0120, ry:0.0080, note:"largest Kurdish community in the U.S."},
{n:"NOLENSVILLE PIKE CORRIDOR", from:1995, p:[-86.7180,36.0500], rx:0.0100, ry:0.0220, note:"international main street"},
],

BATTLES: [
{n:"BATTLE OF NASHVILLE", d:"DEC 15–16 1864", yr:1864, p:[-86.800,36.100]},
{n:"BATTLE OF FRANKLIN", d:"NOV 30 1864", yr:1864, p:[-86.869,35.910]},
{n:"STONES RIVER", d:"DEC 31 1862", yr:1862, p:[-86.430,35.880]},
],

// ---- SATELLITE TOWNS (dots scaled to census anchors; thousands) ----
TOWNS: [
{n:"FRANKLIN", eth:"oldseat", p:[-86.869,35.925], f:1799, dots:230, sp:2.6, pops:[[1850,0.9],[1900,2.2],[1950,5.5],[1980,12.4],[2000,41.8],[2010,62.5],[2020,83.5],[2026,90]]},
{n:"MURFREESBORO", eth:"oldseat", p:[-86.390,35.846], f:1811, cap:[1818,1826], dots:300, sp:3.0, pops:[[1850,1.0],[1900,3.9],[1950,13.1],[1980,32.8],[2000,68.8],[2010,108.7],[2020,152.8],[2026,175]]},
{n:"GALLATIN", eth:"oldseat", p:[-86.447,36.388], f:1802, dots:110, sp:2.0, pops:[[1850,1.0],[1900,2.4],[1950,6.0],[1980,17.2],[2000,23.2],[2020,44.4],[2026,52]]},
{n:"HENDERSONVILLE", eth:"whitesub", p:[-86.616,36.314], f:1969, dots:150, sp:1.7, pops:[[1960,0.3],[1970,12.0],[1980,26.6],[2000,40.6],[2020,61.8],[2026,65]]},
{n:"LEBANON", eth:"oldseat", p:[-86.291,36.208], f:1802, dots:110, sp:2.2, pops:[[1850,1.4],[1900,1.9],[1950,7.9],[1980,11.9],[2000,20.2],[2020,38.4],[2026,46]]},
{n:"MT. JULIET", eth:"whitesub", p:[-86.519,36.200], f:1972, dots:130, sp:2.2, pops:[[1970,1.5],[1980,2.9],[2000,12.4],[2010,23.7],[2020,39.3],[2026,44]]},
{n:"SMYRNA", eth:"mixsub", p:[-86.519,35.983], f:1869, dots:110, sp:2.0, pops:[[1900,0.6],[1945,4.5],[1960,3.6],[1980,8.8],[2000,25.6],[2020,53.1],[2026,58]]},
{n:"LA VERGNE", eth:"mixsub", p:[-86.582,36.016], f:1972, dots:80, sp:1.8, pops:[[1970,3.5],[1980,5.5],[2000,18.7],[2020,38.7],[2026,42]]},
{n:"BRENTWOOD", eth:"whitesub", p:[-86.783,36.033], f:1969, dots:130, sp:2.6, pops:[[1970,3.0],[1980,9.4],[2000,23.4],[2020,45.4],[2026,47]]},
{n:"SPRING HILL", eth:"newsub", p:[-86.930,35.751], f:1809, dots:110, sp:2.2, pops:[[1900,0.4],[1980,1.0],[1990,1.5],[2000,7.7],[2010,29.0],[2020,50.0],[2026,62]]},
{n:"COLUMBIA", eth:"oldseat", p:[-87.035,35.615], f:1807, dots:90, sp:2.2, pops:[[1850,2.0],[1900,6.1],[1950,10.9],[1980,26.6],[2000,33.1],[2020,41.7],[2026,48]]},
{n:"CLARKSVILLE", eth:"military", p:[-87.359,36.530], f:1785, dots:260, sp:3.2, pops:[[1850,2.0],[1900,9.4],[1940,11.8],[1950,16.2],[1970,31.7],[1990,75.5],[2010,132.9],[2020,166.7],[2026,185]]},
{n:"SPRINGFIELD", eth:"oldseat", p:[-86.885,36.509], f:1796, dots:60, sp:1.8, pops:[[1900,1.7],[1950,6.5],[2000,14.3],[2026,20]]},
{n:"DICKSON", eth:"rural", p:[-87.388,36.077], f:1873, dots:70, sp:1.8, pops:[[1900,1.4],[1950,5.0],[2000,12.2],[2026,16.1]]},
{n:"ASHLAND CITY", eth:"rural", p:[-87.064,36.274], f:1859, dots:40, sp:1.4, pops:[[1900,0.4],[1950,1.2],[2000,3.6],[2026,5.2]]},
{n:"GOODLETTSVILLE", eth:"whitesub", p:[-86.713,36.323], f:1858, dots:70, sp:1.8, pops:[[1900,0.5],[1960,3.2],[1980,8.3],[2000,13.8],[2026,17.8]]},
{n:"PORTLAND", eth:"rural", p:[-86.516,36.581], f:1888, dots:40, sp:1.5, pops:[[1900,0.6],[1950,1.7],[2000,8.5],[2026,13.2]]},
{n:"WHITE HOUSE", eth:"whitesub", p:[-86.651,36.470], f:1971, dots:40, sp:1.5, pops:[[1970,2.2],[2000,7.2],[2026,12.9]]},
{n:"NOLENSVILLE", eth:"newsub", p:[-86.669,35.952], f:1838, dots:60, sp:1.6, pops:[[1900,0.2],[2000,3.1],[2010,5.9],[2020,13.8],[2026,15]]},
{n:"FAIRVIEW", eth:"rural", p:[-87.121,35.982], f:1959, dots:35, sp:1.5, pops:[[1960,1.0],[2000,5.8],[2026,9.7]]},
{n:"KINGSTON SPRINGS", eth:"rural", p:[-87.099,36.099], f:1965, dots:30, sp:1.3, pops:[[1970,0.8],[2000,2.8],[2026,4.0]]},
{n:"CHARLOTTE", eth:"rural", p:[-87.339,36.177], f:1804, dots:18, sp:1.0, pops:[[1900,0.3],[2026,2.0]]},
{n:"CARTHAGE", eth:"rural", p:[-85.952,36.252], f:1804, dots:18, sp:1.0, pops:[[1900,1.2],[2026,2.3]]},
{n:"JOELTON", eth:"rural", p:[-86.873,36.323], f:1880, dots:20, sp:1.2, pops:[[1950,0.8],[2026,2.5]]},
{n:"WATERTOWN", eth:"rural", p:[-86.132,36.100], f:1905, dots:18, sp:1.0, pops:[[1950,1.0],[2026,1.5]]},
],

// ---- DAVIDSON GROWTH ZONES (procedural; corridor zones reference PIKES idx) ----
ZONES: [
{kind:"r", c:[-86.778,36.166], r:1.1, n:90,  y0:1781, y1:1880, k:0.8, rc:1, eth:"core"},
{kind:"r", c:[-86.778,36.166], r:2.2, n:140, y0:1820, y1:1900, k:0.9, rc:1, eth:"core"},
{kind:"c", pike:0, lim:6.0, w:0.55, n:45, y0:1872, y1:1930, eth:"streetcar"},
{kind:"c", pike:4, lim:6.0, w:0.55, n:45, y0:1872, y1:1930, eth:"streetcar"},
{kind:"c", pike:5, lim:6.0, w:0.55, n:45, y0:1872, y1:1930, eth:"streetcar"},
{kind:"c", pike:6, lim:6.0, w:0.55, n:45, y0:1875, y1:1932, eth:"streetcar"},
{kind:"c", pike:7, lim:6.0, w:0.55, n:45, y0:1870, y1:1928, eth:"streetcar"},
{kind:"c", pike:8, lim:6.0, w:0.55, n:45, y0:1875, y1:1932, eth:"nolens"},
{kind:"c", pike:9, lim:6.0, w:0.55, n:45, y0:1872, y1:1930, eth:"streetcar"},
{kind:"c", pike:10, lim:6.0, w:0.55, n:45, y0:1872, y1:1930, eth:"streetcar"},
{kind:"r", c:[-86.752,36.178], r:1.6, n:90,  y0:1866, y1:1920, rc:1, eth:"eastnash"},        // East Nashville
{kind:"r", c:[-86.815,36.170], r:1.7, n:80,  y0:1865, y1:1950, eth:"northnash"},              // North Nashville
{kind:"a", c:[-86.778,36.166], r0:3.0, r1:6.5, n:260, y0:1918, y1:1950, rc:1, eth:"suburb"},
{kind:"a", c:[-86.778,36.166], r0:5.0, r1:11.0, n:420, y0:1946, y1:1975, rc:1, eth:"suburb"},
{kind:"r", c:[-86.664,36.166], r:2.2, n:90,  y0:1950, y1:1975, rc:1, eth:"suburb"},        // Donelson
{kind:"a", c:[-86.778,36.166], r0:8.0, r1:18.0, n:330, y0:1963, y1:1998, rc:1, eth:"sprawl"},
{kind:"r", c:[-86.815,36.103], r:2.0, n:80,  y0:1935, y1:1970, eth:"suburb"},              // Green Hills
{kind:"r", c:[-86.713,36.256], r:2.0, n:90,  y0:1955, y1:1985, rc:1, eth:"suburb"},        // Madison
{kind:"r", c:[-86.672,36.060], r:2.6, n:120, y0:1970, y1:2000, eth:"antioch"},              // Antioch
{kind:"r", c:[-86.940,36.076], r:2.4, n:80,  y0:1970, y1:2000, eth:"suburb"},              // Bellevue
{kind:"r", c:[-86.778,36.162], r:2.5, n:90,  y0:2008, y1:2026, k:1.2, rc:1, eth:"infill"}, // infill towers
],

MSA_FIPS: ["47037","47187","47149","47189","47165","47147","47021","47043","47119","47081","47015","47159","47169","47111"],
FIPS_NAMES: {"47037":"DAVIDSON","47187":"WILLIAMSON","47149":"RUTHERFORD","47189":"WILSON","47165":"SUMNER","47147":"ROBERTSON","47021":"CHEATHAM","47043":"DICKSON","47119":"MAURY","47081":"HICKMAN","47015":"CANNON","47159":"SMITH","47169":"TROUSDALE","47111":"MACON","47125":"MONTGOMERY"},

// ---- POPULATION SERIES (decennial census; sourced) ----
POP_COUNTY: [[1790,3615],[1800,9965],[1810,15608],[1820,20154],[1830,28122],[1840,30509],[1850,38882],[1860,47055],[1870,62897],[1880,79026],[1890,108174],[1900,122815],[1910,149478],[1920,167815],[1930,222854],[1940,257267],[1950,321758],[1960,399743],[1970,448003],[1980,477811],[1990,510784],[2000,569891],[2010,626681],[2020,715884],[2025,746000]],
POP_CITY: [[1800,345],[1810,1100],[1820,3460],[1830,5566],[1840,6929],[1850,10165],[1860,16988],[1870,25865],[1880,43350],[1890,76168],[1900,80865],[1910,110364],[1920,118342],[1930,153866],[1940,167402],[1950,174307],[1960,170874]],
POP_REGION: [[1990,985026],[2000,1311789],[2010,1670890],[2020,1989519],[2021,2034309],[2022,2078824],[2023,2116786],[2024,2162758],[2025,2197416]],
COMPOSITION: [[1870,38,"CITY ≈"],[1900,37,"CITY"],[1940,28,"CITY ≈"],[1960,19,"CNTY ≈"],[1990,24,"CNTY ≈"],[2020,27,"CNTY"]],
TOURISM: [[1897,1.8,1],[1972,1.4,1],[1998,8.0,1],[2009,9.7,1],[2019,16.1,0],[2020,7.5,1],[2023,16.8,0],[2024,16.9,0],[2025,17.0,0]],

// ---- ERAS ----
ERAS: [
{n:"THE STATION", a:1779, b:1806, c:"#e9d8a6",
 prose:"A stockade on a limestone bluff above a frozen river. Robertson's overland party arrives Christmas 1779, Donelson's flotilla in April 1780, and the Cumberland Compact binds 256 signers to a government a week's ride beyond any other. The Battle of the Bluffs nearly ends it in 1781; the dogs save the fort.",
 chips:["≈300 settlers · 1780","256 COMPACT SIGNERS","1 STOCKADE ON THE BLUFF"]},
{n:"LANDING & HINTERLAND", a:1806, b:1843, c:"#ddc18a",
 prose:"Chartered a city in 1806, Nashville becomes the entrepôt of the upper Cumberland. The General Jackson steams in (1819), turnpikes radiate to every county seat, and Andrew Jackson carries the town's name to the White House.",
 chips:["1ST STEAMBOAT · 1819","12 PIKE RADIALS BY 1842","CITY POP ×20 · 1800–1840"]},
{n:"THE CAPITAL", a:1843, b:1862, c:"#f1d9a0",
 prose:"Permanent state capital, October 7, 1843. Strickland's Greek temple of a Capitol rises 1845–59; the N&C (1854) and L&N (1859) make the city a rail crossroads — the very thing that seals its wartime fate.",
 chips:["CAPITOL BUILT 1845–59","2 TRUNK RAILROADS","CITY POP ×3 · 1840–1860"]},
{n:"OCCUPIED CITY", a:1862, b:1877, c:"#d64541",
 prose:"First Confederate state capital to fall (Feb 25, 1862). Three years of Union occupation; Fort Negley rises on impressed Black labor; contraband camps seed Black Bottom and North Nashville. Hood's army breaks before the city in December 1864. Fisk opens in 1866; the Jubilee Singers carry Nashville's name — and its first music export — across the Atlantic.",
 chips:["FIRST CSA CAPITAL TO FALL","FT NEGLEY · 1862","FISK 1866 · JUBILEE 1871"]},
{n:"ATHENS OF THE SOUTH", a:1877, b:1925, c:"#caa55f",
 prose:"Vanderbilt (1873), Meharry (1876), and a skyline of colleges earn the nickname; electric streetcars (1889) pull suburbs out along the pikes. The 1897 Centennial Exposition draws ≈1.8M visits and leaves a Parthenon; the Union Gospel Tabernacle (1892) waits for its destiny.",
 chips:["≈1.8M EXPO VISITS · 1897","10 STREETCAR RADIALS","CITY 37% BLACK · 1900"]},
{n:"AIR CASTLE OF THE SOUTH", a:1925, b:1945, c:"#7fd4c1",
 prose:"WSM signs on October 5, 1925; the Barn Dance (Nov 28) becomes the Grand Ole Opry by 1927. From 1932 a 50,000-watt clear channel beams Nashville across the continent every Saturday night, and the musicians start moving in. Berry Field opens 1937; war work follows.",
 chips:["50,000 W CLEAR CHANNEL","OPRY AT THE RYMAN · 1943","BNA · 1937"]},
{n:"MUSIC ROW & THE MOVEMENT", a:1945, b:1963, c:"#e8833a",
 prose:"David Cobb christens “Music City U.S.A.” (1950); the Quonset Hut (1954–55) and RCA Studio B (1957) turn two residential avenues into a recording capital. The same decade razes Hell's Half Acre for Capitol Hill — and in 1960 the sit-ins make Nashville the first major Southern city to begin desegregating lunch counters.",
 chips:["“MUSIC CITY U.S.A.” · 1950","STUDIO B · 1957","SIT-INS WIN · MAY 10 1960"]},
{n:"ONE BIG TOWN · METRO", a:1963, b:1979, c:"#c75146",
 prose:"Voters merge city and county (June 28, 1962; effective April 1, 1963) — among the first full consolidations by a major U.S. city; 533 square miles under one charter. The same government drives I-40 through Jefferson Street in 1968. Opryland (1972) and the new Opry House (1974) industrialize tourism out by the bend — and Lower Broadway goes dark.",
 chips:["533 SQ MI · ONE CHARTER","≈1,400 DISPLACED BY I-40","OPRYLAND · 1972"]},
{n:"SUNBELT TURN", a:1979, b:1999, c:"#8fa3c7",
 prose:"Nissan lands in Smyrna (1983), Saturn in Spring Hill (1990); banking towers climb. Downtown stages a second act — Ryman reborn (1994), the arena (1996), Bicentennial Mall (1996), Predators (1998), Titans (1999) — and the honky-tonks flicker back on along Lower Broadway.",
 chips:["NISSAN 1983 · SATURN 1990","RYMAN REOPENS · 1994","NFL + NHL BY 1999"]},
{n:"THE IT CITY", a:1999, b:2026, c:"#ff6fa5",
 prose:"The 2010 flood (crest 51.86 ft, ≈$2B) submerges the Opry and the city rebuilds at speed. The Times anoints the “It City” in January 2013; AllianceBernstein and Amazon (2018), then Oracle (2024) follow; ≈17M visitors a year and 80–100 newcomers a day remake the skyline — and the rent.",
 chips:["≈17.0M VISITORS · 2025","MSA 2.20M · 2025","80–100 NEWCOMERS / DAY"]},
],

// ---- EVENTS ----
EVENTS: [
{yr:1779, t:"THE BLUFF IS TAKEN", cat:"founding", p:[-86.7745,36.1635],
 what:"Robertson's party crosses the frozen Cumberland at Christmas 1779; Donelson's flotilla lands April 1780; the Cumberland Compact (May 1780) organizes 256 signers.",
 impact:"Permanent settlement. The stockade on the bluff seeds the street grid every later map inherits."},
{yr:1781, t:"BATTLE OF THE BLUFFS", cat:"war", p:[-86.7745,36.1635],
 what:"April 2, 1781 — a Cherokee force draws the garrison out; the famous release of the fort's dogs breaks the ambush.",
 impact:"The station survives where others are abandoned; the Cumberland settlements consolidate around it."},
{yr:1784, t:"NASHBOROUGH → NASHVILLE", cat:"civic", p:[-86.778,36.166],
 what:"Renamed for Gen. Francis Nash in 1784; incorporated as a city September 11, 1806.",
 impact:"A courthouse-square town plat and a government for the river trade."},
{yr:1819, t:"THE GENERAL JACKSON STEAMS IN", cat:"infra", p:[-86.774,36.166],
 what:"March 1819 — the first steamboat ties up below the bluff.",
 impact:"Nashville becomes the upper-Cumberland entrepôt; the Jackson-era boom begins."},
{yr:1843, t:"PERMANENT CAPITAL", cat:"civic", p:[-86.7844,36.1659],
 what:"October 7, 1843 — the legislature fixes the capital at Nashville; Strickland's Capitol rises 1845–59.",
 impact:"Government and banking anchor downtown; the city's population triples by 1860."},
{yr:1854, t:"THE RAILS ARRIVE", cat:"infra", p:[-86.778,36.166],
 what:"Nashville & Chattanooga (1854), Louisville & Nashville (1859).",
 impact:"A rail crossroads — prosperity in peace, a strategic prize in war."},
{yr:1862, t:"FIRST CAPITAL TO FALL", cat:"war", p:[-86.7844,36.1659],
 what:"February 25, 1862 — Nashville is the first Confederate state capital captured. Fort Negley rises on impressed Black labor.",
 impact:"Three years of occupation; contraband camps become Black Bottom, Hell's Half Acre, North Nashville."},
{yr:1864, t:"BATTLE OF NASHVILLE", cat:"war", p:[-86.800,36.100],
 what:"December 15–16, 1864 — Thomas shatters Hood's Army of Tennessee south of the city.",
 impact:"The war in the West effectively ends here; thousands of freedpeople stay."},
{yr:1866, t:"ATHENS RISES", cat:"civic", p:[-86.8047,36.1688],
 what:"Fisk (1866), Vanderbilt (1873), Meharry (1876); the Jubilee Singers tour the world from 1871.",
 impact:"“Athens of the South” — and, in the Jubilee Singers, the city's first global music export."},
{yr:1889, t:"ELECTRIC STREETCARS", cat:"infra", p:[-86.778,36.166],
 what:"Horse cars from 1866, electrified 1889, abolished February 1941.",
 impact:"Streetcar suburbs crystallize along every pike — Edgefield, Belmont, Germantown."},
{yr:1892, t:"UNION GOSPEL TABERNACLE", cat:"music", p:[-86.7785,36.1612],
 what:"Capt. Tom Ryman's revival hall opens on Summer Street.",
 impact:"The “Mother Church” — home of the Opry 1943–74; bluegrass is born on its stage in 1945."},
{yr:1897, t:"CENTENNIAL EXPOSITION", cat:"boom", p:[-86.8134,36.1497],
 what:"May–October 1897; ≈1.8M visits; a full-scale plaster Parthenon.",
 impact:"Nashville discovers tourism and a civic self-image it never puts down."},
{yr:1925, t:"WSM SIGNS ON", cat:"music", p:[-86.7822,36.1641],
 what:"October 5, 1925; the WSM Barn Dance debuts Nov 28 — renamed the Grand Ole Opry by 1927; 50kW clear channel from 1932.",
 impact:"The “Air Castle of the South” broadcasts Nashville to the continent; the talent migration begins."},
{yr:1950, t:"MUSIC ROW & THE NASHVILLE SOUND", cat:"music", p:[-86.7918,36.1505],
 what:"Cobb coins “Music City U.S.A.” (1950); Bradley's Quonset Hut (1954–55); RCA Studio B (1957).",
 impact:"A recording industry takes over two residential avenues; the Nashville Sound sells the genre to the world."},
{yr:1953, t:"CAPITOL HILL REDEVELOPMENT", cat:"rights", p:[-86.7860,36.1700],
 what:"1950–58 — one of the nation's first federal urban-renewal projects razes Hell's Half Acre.",
 impact:"Hundreds of Black families displaced for James Robertson Parkway — a template repeated in Edgehill and East Nashville."},
{yr:1960, t:"THE SIT-INS", cat:"rights", p:[-86.778,36.166],
 what:"February 13 – May 10, 1960; Looby's home bombed April 19; the silent march; Diane Nash confronts Mayor West.",
 impact:"First major Southern city to begin desegregating lunch counters; Lewis, Nash, Bevel, Lafayette train here."},
{yr:1963, t:"METRO", cat:"civic", p:[-86.778,36.166],
 what:"Charter approved June 28, 1962; effective April 1, 1963; Beverly Briley first mayor.",
 impact:"Among the first full city–county consolidations by a major U.S. city — 533 sq mi, one tax base, end of the annexation wars."},
{yr:1968, t:"THE I-40 CUT", cat:"rights", p:[-86.8150,36.1660],
 what:"The interstate is driven through Jefferson Street: ≈1,400–1,500 displaced; 600+ homes, six churches, ≈80% of Black-owned businesses; TSU severed from Fisk and Meharry. The Steering Committee's suit fails.",
 impact:"Decades of North Nashville disinvestment begin in a single construction season."},
{yr:1972, t:"OPRYLAND", cat:"boom", p:[-86.694,36.206],
 what:"The park opens May 27, 1972; Fan Fair debuts; the Opry House follows March 16, 1974.",
 impact:"Tourism industrializes out by Pennington Bend — and Lower Broadway goes dark."},
{yr:1994, t:"DOWNTOWN'S SECOND ACT", cat:"boom", p:[-86.7785,36.1600],
 what:"Ryman reopens (1994); arena (1996); Bicentennial Mall (1996); Predators (1998); Titans & the Coliseum (1999).",
 impact:"The honky-tonk row relights; downtown is reclaimed as the stage."},
{yr:2010, t:"THE FLOOD", cat:"infra", p:[-86.776,36.166],
 what:"May 1–2, 2010 — the Cumberland crests at 51.86 ft; ≈$2B in damage; the Opry stage under four feet of water.",
 impact:"The city rebuilds at speed and rethinks its riverfront."},
{yr:2013, t:"“IT CITY”", cat:"boom", p:[-86.777,36.160],
 what:"NYT, Jan 8 2013. AllianceBernstein (2018), Amazon (2018), Oracle's $1.2B riverfront HQ (2024).",
 impact:"Cranes, towers, bachelorette fleets; ≈17M visitors a year; 80–100 newcomers a day — and an affordability squeeze."},
{yr:2020, t:"TORNADO & THE BOMBING", cat:"war", p:[-86.790,36.178],
 what:"March 3, 2020 — an EF-3 tracks through North Nashville, Germantown, East Nashville. December 25 — the Second Avenue bombing. COVID empties Broadway.",
 impact:"Second Avenue is rebuilt; tourism roars back to records by 2023–25."},
],
};


// ---- HISTORIC STREET PLAT (downtown plat 1784 · Edgefield · Germantown · Music Row) ----
// Alignments schematic along real bearings; rename years: numbered avenues 1904 (sourced),
// Spring→Church 1873 and Cedar→Charlotte c.1907 (commonly cited · approximate).
(function(){
  const b1=[-86.77435,36.16055], VA=[0.00155,0.01065], VC=[-0.00136,-0.00028];
  const pt=(k,a)=>[b1[0]+VC[0]*k+VA[0]*a, b1[1]+VC[1]*k+VA[1]*a];
  const S=[];
  const ave=(k,a0,a1,n,n2,yr,lbl)=>S.push({n,n2,ren:n2?1904:0,yr,lbl,pts:[pt(k,a0),pt(k,a1)]});
  const AV=[["WATER ST","1ST AVE N",1784,0.0,0.66],["MARKET ST","2ND AVE N",1784,-0.16,1.05],
   ["COLLEGE ST","3RD AVE N",1784,-0.16,1.05],["CHERRY ST","4TH AVE N",1784,-0.16,1.06],
   ["SUMMER ST","5TH AVE N",1800,-0.16,1.06],["HIGH ST","6TH AVE N",1800,-0.16,1.02],
   ["VINE ST","7TH AVE N",1816,-0.30,1.0],["SPRUCE ST","8TH AVE N",1816,-0.30,1.0]];
  AV.forEach((d,k)=>ave(k,d[3],d[4],d[0],d[1],d[2],1));
  ave(3,1.06,1.52,"4TH AVE N",null,1850,0); ave(4,1.06,1.52,"5TH AVE N",null,1850,0);
  for(let k=1;k<8;k++) ave(k,-0.46,-0.16,"",null,1858,0);
  const cross=(a,k0,k1,n,n2,ren,yr,lbl)=>S.push({n,n2,ren,yr,lbl,pts:[pt(k0,a),pt(k1,a)]});
  cross(0,-0.2,8,"BROAD ST","BROADWAY",1903,1784,1); cross(0,8,15,"","BROADWAY",1903,1860,0);
  cross(0,15,27,"WEST END AVE",null,0,1880,1);
  cross(-0.16,1,12,"DEMONBREUN ST",null,0,1858,1);
  cross(-0.31,6,13.5,"DIVISION ST",null,0,1880,1);
  cross(0.13,0,6,"COMMERCE ST",null,0,1816,1);
  cross(0.26,0,8,"SPRING ST","CHURCH ST",1873,1784,1); cross(0.26,8,15.5,"SPRING ST","CHURCH ST",1873,1855,0);
  cross(0.40,0,7,"UNION ST",null,0,1784,1);
  cross(0.50,2,6,"DEADERICK ST",null,0,1800,1);
  cross(0.585,0,8,"CEDAR ST","CHARLOTTE AVE",1907,1784,1); cross(0.585,8,28,"CEDAR ST","CHARLOTTE AVE",1907,1860,0);
  cross(0.68,0,4,"GAY ST",null,0,1800,1);
  cross(0.80,3,12,"JO JOHNSTON AVE",null,0,1865,1);
  cross(0.92,2,7,"JACKSON ST",null,0,1850,1);
  cross(1.04,1,42,"JEFFERSON ST",null,0,1855,1);
  cross(1.16,2,7,"MONROE ST",null,0,1850,1);
  cross(1.28,2,6,"MADISON ST",null,0,1855,1);
  cross(1.40,2,6,"TAYLOR ST",null,0,1860,1);
  S.push({n:"12TH AVE S",yr:1890,lbl:1,pts:[[-86.78560,36.15640],[-86.78990,36.14310]]});
  S.push({n:"16TH AVE S",sub:"MUSIC ROW",subYr:1955,yr:1888,lbl:1,pts:[[-86.78990,36.15760],[-86.79430,36.14530]]});
  S.push({n:"17TH AVE S",yr:1890,lbl:0,pts:[[-86.79115,36.15732],[-86.79555,36.14502]]});
  const e1=[-86.76950,36.16760], VE=[0.01530,0.00330], VN=[0.00052,-0.00125];
  const ept=(j,a)=>[e1[0]+VN[0]*j+VE[0]*a, e1[1]+VN[1]*j+VE[1]*a];
  const est=(j,a0,a1,n,yr,lbl)=>S.push({n,yr,lbl,pts:[ept(j,a0),ept(j,a1)]});
  est(-1,0.05,1.0,"MAIN ST",1855,1); est(0,0.0,1.0,"WOODLAND ST",1855,1);
  est(1,0.05,1.0,"RUSSELL ST",1865,1); est(2,0.05,1.0,"FATHERLAND ST",1870,1);
  est(3,0.10,0.92,"BOSCOBEL ST",1875,1); est(4,0.0,1.0,"SHELBY AVE",1880,1);
  const ecr=(a,j0,j1,n,yr)=>S.push({n,yr,lbl:1,pts:[ept(j0,a),ept(j1,a)]});
  ecr(0.30,-1.3,4.3,"S 5TH ST",1860); ecr(0.62,-1.3,4.3,"S 10TH ST",1870); ecr(0.95,-1.3,4.3,"S 14TH ST",1880);
  GEO.STREETS=S;
})();

// ---- Minimal TopoJSON decoder (no topojson-client in the artifact runtime) ----
function decodeTopo(topo, objName){
  const tr = topo.transform;
  const sx = tr ? tr.scale[0] : 1, sy = tr ? tr.scale[1] : 1;
  const tx = tr ? tr.translate[0] : 0, ty = tr ? tr.translate[1] : 0;
  const arcs = topo.arcs.map(arc => {
    let x = 0, y = 0;
    return arc.map(p => {
      if (tr) { x += p[0]; y += p[1]; return [x*sx+tx, y*sy+ty]; }
      return [p[0]*sx+tx, p[1]*sy+ty];
    });
  });
  function ring(arcIdxs){
    const pts = [];
    arcIdxs.forEach(i => {
      let a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
      if (pts.length) a = a.slice(1);
      pts.push(...a);
    });
    return pts;
  }
  function coords(g){
    if (g.type === "Polygon") return g.arcs.map(ring);
    if (g.type === "MultiPolygon") return g.arcs.map(poly => poly.map(ring));
    return null;
  }
  const obj = topo.objects[objName];
  return obj.geometries
    .map(g => ({type:"Feature", id:g.id, properties:g.properties||{}, geometry:{type:g.type, coordinates:coords(g)}}))
    .filter(f => f.geometry.coordinates);
}


// ============================== CONSTANTS ==================================
const C = {
  bg:"#0b0f1a", panel:"#101626", panel2:"#0c1220", line:"#1e2942", lineSoft:"#16203a",
  brass:"#f1d9a0", brassDim:"#9a8a64", red:"#d64541", ink:"#e9e3d3", dim:"#8d97ad", faint:"#5b6680",
  water:"#27405e", waterHi:"#3f6b97",
  cat:{founding:"#e9d8a6", civic:"#f1d9a0", war:"#d64541", rights:"#e8833a", music:"#7fd4c1", boom:"#ff6fa5", infra:"#8fa3c7"},
};
const F = { disp:"'Cinzel',serif", ui:"'Oswald',sans-serif", body:"'Spectral',serif" };
const W = 880, H = 640, IW = 372, IH = 296;
const T0 = 1779, T1 = 2026;
const KMIN = 1, KMAX = 90;

// settlement-group palette (PEOPLES dot mode)
const GROUPS = ["ANGLO / WHITE","BLACK","19TH-C. IMMIGRANT","HISPANIC","ASIAN","KURDISH · MENA"];
const GCOL   = ["#d9cfae","#e8833a","#8fa3c7","#ff6fa5","#7fd4c1","#b78bd4"];

// ============================== HELPERS ====================================
function mulberry32(seed){ let a = seed>>>0; return function(){ a|=0; a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
function gaussPair(rnd){ const u=Math.max(rnd(),1e-9), v=rnd(); const m=Math.sqrt(-2*Math.log(u)); return [m*Math.cos(2*Math.PI*v), m*Math.sin(2*Math.PI*v)]; }
function lerpSeries(series, t){
  if (t < series[0][0]) return null;
  for (let i=series.length-1; i>=0; i--){
    if (t >= series[i][0]){
      if (i === series.length-1) return series[i][1];
      const [x0,y0]=series[i], [x1,y1]=series[i+1];
      return y0 + (y1-y0)*(t-x0)/(x1-x0);
    }
  }
  return null;
}
const fmt = n => n==null ? "—" : Math.round(n).toLocaleString("en-US");
function eraColorFor(yr){
  if (yr < 1865) return "#e9d8a6";
  if (yr < 1925) return "#dfae66";
  if (yr < 1963) return "#d97f3e";
  if (yr < 2000) return "#cf4a3a";
  return "#ff5a52";
}
function eraOf(t){ for (let i=GEO.ERAS.length-1;i>=0;i--) if (t>=GEO.ERAS[i].a) return GEO.ERAS[i]; return GEO.ERAS[0]; }

// ---- settlement-group mix model (ILLUSTRATIVE — anchored to census-era shares) ----
function ethDist(tag, yr){
  switch(tag){
    case "core":      return yr<1865?[72,28,0,0,0,0]: yr<1900?[60,30,10,0,0,0]: yr<1960?[68,30,2,0,0,0]: yr<1990?[62,34,1,2,1,0]:[55,20,1,12,8,4];
    case "northnash": return yr<1865?[55,45,0,0,0,0]: yr<1990?[10,90,0,0,0,0]:[16,78,0,3,2,1];
    case "eastnash":  return yr<1900?[80,12,8,0,0,0]: yr<1990?[78,20,1,1,0,0]:[62,20,0,10,5,3];
    case "streetcar": return yr<1900?[82,15,3,0,0,0]: yr<1990?[84,15,0,1,0,0]:[72,16,0,7,4,1];
    case "nolens":    return yr<1990?[80,18,0,2,0,0]:[25,14,0,34,13,14];
    case "antioch":   return yr<1990?[75,22,0,2,1,0]:[30,30,0,24,11,5];
    case "suburb":    return yr<1990?[91,8,0,1,0,0]:[82,10,0,5,3,0];
    case "sprawl":    return yr<2000?[90,7,0,2,1,0]:[78,11,0,7,4,0];
    case "infill":    return [58,16,0,12,10,4];
    case "oldseat":   return yr<1865?[70,30,0,0,0,0]: yr<1940?[73,27,0,0,0,0]: yr<1990?[81,18,0,1,0,0]:[70,15,0,10,4,1];
    case "whitesub":  return [93,4,0,2,1,0];
    case "mixsub":    return yr<1990?[80,17,0,3,0,0]:[48,26,0,18,7,1];
    case "newsub":    return yr<2000?[88,8,0,3,1,0]:[72,9,0,9,9,1];
    case "military":  return yr<1942?[70,30,0,0,0,0]: yr<1990?[66,28,0,4,2,0]:[58,28,0,8,5,1];
    case "rural":     return [92,7,0,1,0,0];
    default:          return [85,13,0,2,0,0];
  }
}
function groupFor(tag, yr, rnd){
  const d=ethDist(tag,yr); const r=rnd()*100; let acc=0;
  for (let i=0;i<6;i++){ acc+=d[i]; if (r<acc) return i; }
  return 0;
}

// ============================== PROJECTIONS ================================
function bboxFeat(b){ const [[x0,y0],[x1,y1]]=b; const xm=(x0+x1)/2, ym=(y0+y1)/2;
  return {type:"Feature",geometry:{type:"MultiPoint",coordinates:[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[xm,y0],[xm,y1],[x0,ym],[x1,ym]]}}; }
const projection = d3.geoConicConformal().parallels([35.7,36.5]).rotate([86.8,0]);
projection.fitExtent([[6,6],[W-6,H-6]], bboxFeat(GEO.BBOX));
const geoPath = d3.geoPath(projection);
const P = (p)=>projection(p);
const lineGen = pts => "M"+pts.map(p=>{const q=P(p);return q[0].toFixed(1)+","+q[1].toFixed(1);}).join("L");
const smoothGen = d3.line().curve(d3.curveCatmullRom.alpha(0.6));
const riverGen = pts => smoothGen(pts.map(P));

const coreProj = d3.geoConicConformal().parallels([35.7,36.5]).rotate([86.8,0]);
coreProj.fitExtent([[4,4],[IW-4,IH-4]], bboxFeat(GEO.CORE));
const PC = (p)=>coreProj(p);
const coreLine = pts => "M"+pts.map(p=>{const q=PC(p);return q[0].toFixed(1)+","+q[1].toFixed(1);}).join("L");
const coreRiver = pts => smoothGen(pts.map(PC));

const KMPX = (()=>{ const a=P([-86.778,36.166]), b=P([-86.778+1/(111.32*Math.cos(36.166*Math.PI/180)),36.166]); return Math.hypot(b[0]-a[0],b[1]-a[1]); })();
const MPX = KMPX/1000;

// ============================== DOT FIELD ==================================
const RIVER_PX = GEO.CUMBERLAND.map(P);
function distToRiverPx(x,y){
  let best=1e9;
  for (let i=0;i<RIVER_PX.length-1;i++){
    const [ax,ay]=RIVER_PX[i],[bx,by]=RIVER_PX[i+1];
    const dx=bx-ax, dy=by-ay; const L2=dx*dx+dy*dy;
    let u=L2? ((x-ax)*dx+(y-ay)*dy)/L2 : 0; u=Math.max(0,Math.min(1,u));
    const px=ax+u*dx, py=ay+u*dy; const d=Math.hypot(x-px,y-py);
    if (d<best) best=d;
  }
  return best;
}
function buildDots(){
  const rnd = mulberry32(1779);
  const dots = [];
  const push=(x,y,yr,rc,tag)=>{ if (rc && distToRiverPx(x,y) < 0.60*KMPX) return false; dots.push({x,y,yr,g:groupFor(tag,yr,rnd)}); return true; };
  const yearIn=(y0,y1,k)=> y0 + (y1-y0)*Math.pow(rnd(), k||1);
  GEO.ZONES.forEach(z=>{
    const tag=z.eth||"suburb";
    if (z.kind==="r" || z.kind==="a"){
      const c=P(z.c);
      let placed=0, guard=0;
      while (placed<z.n && guard<z.n*30){
        guard++;
        const r0 = z.kind==="a"? z.r0 : 0, r1 = z.kind==="a"? z.r1 : z.r;
        const rr = Math.sqrt(rnd()*(r1*r1-r0*r0)+r0*r0)*KMPX;
        const th = rnd()*Math.PI*2;
        const x=c[0]+rr*Math.cos(th), y=c[1]+rr*Math.sin(th);
        if (push(x,y,yearIn(z.y0,z.y1,z.k),z.rc,tag)) placed++;
      }
    } else if (z.kind==="c"){
      const pts=GEO.PIKES[z.pike].pts.map(P);
      const segs=[]; let acc=0;
      for (let i=0;i<pts.length-1;i++){
        const L=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);
        if (acc>=z.lim*KMPX) break;
        const useL=Math.min(L, z.lim*KMPX-acc);
        segs.push({a:pts[i],b:pts[i+1],l0:acc,L:useL,full:L}); acc+=useL;
      }
      const total=acc;
      let placed=0, guard=0;
      while (placed<z.n && guard<z.n*30){
        guard++;
        const s=Math.pow(rnd(),0.85)*total;
        const seg=segs.find(g=>s>=g.l0 && s<=g.l0+g.L) || segs[segs.length-1];
        const u=(s-seg.l0)/seg.full;
        const dx=seg.b[0]-seg.a[0], dy=seg.b[1]-seg.a[1]; const L=Math.hypot(dx,dy)||1;
        const nx=-dy/L, ny=dx/L;
        const [g1]=gaussPair(rnd);
        const off=g1*z.w*KMPX;
        const x=seg.a[0]+u*dx+nx*off, y=seg.a[1]+u*dy+ny*off;
        if (push(x,y,yearIn(z.y0,z.y1,z.k),1,tag)) placed++;
      }
    }
  });
  GEO.TOWNS.forEach(tw=>{
    const c=P(tw.p);
    const anchors=tw.pops;
    const maxP=anchors[anchors.length-1][1];
    const tag=tw.eth||"rural";
    for (let i=0;i<tw.dots;i++){
      const target=rnd()*maxP;
      let yr=anchors[anchors.length-1][0];
      for (let j=0;j<anchors.length;j++){
        if (anchors[j][1]>=target){
          if (j===0){ yr=Math.max(tw.f, anchors[0][0]-20); }
          else {
            const [x0,p0]=anchors[j-1],[x1,p1]=anchors[j];
            yr = x0 + (x1-x0)*((target-p0)/Math.max(p1-p0,1e-6));
          }
          break;
        }
      }
      yr=Math.max(yr, tw.f);
      const [g1,g2]=gaussPair(rnd);
      const x=c[0]+g1*tw.sp*KMPX*0.5, y=c[1]+g2*tw.sp*KMPX*0.5;
      push(x,y,yr,0,tag);
    }
  });
  dots.sort((a,b)=>a.yr-b.yr);
  return { dots, years: dots.map(d=>d.yr) };
}
const DOTFIELD = buildDots();
function dotCount(t){
  const ys=DOTFIELD.years; let lo=0, hi=ys.length;
  while (lo<hi){ const m=(lo+hi)>>1; if (ys[m]<=t) lo=m+1; else hi=m; }
  return lo;
}

// ============================== STREET PLAT (px) ===========================
const STREET_PX = GEO.STREETS.map(s=>{
  const a=P(s.pts[0]), b=P(s.pts[1]);
  let ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
  if (ang>90) ang-=180; if (ang<-90) ang+=180;
  return {...s, a, b, d:"M"+a[0].toFixed(2)+","+a[1].toFixed(2)+"L"+b[0].toFixed(2)+","+b[1].toFixed(2),
          mx:(a[0]+b[0])/2, my:(a[1]+b[1])/2, ang};
});

// ============================== PARCEL FABRIC ==============================
// Sanborn-style procedural building plots along street frontages (ILLUSTRATIVE).
// Parcels appear with a distance-from-the-Square wave; razed districts and the
// I-40 cut DELETE their parcels on the real dates; renewal slabs follow.
function buildPlots(){
  const rnd=mulberry32(1784);
  const PS_PX=P(GEO.PS);
  const cosL=Math.cos(36.16*Math.PI/180);
  const razed=GEO.DISTRICTS.filter(d=>d.razed).map(d=>{
    const c=P(d.p);
    return {cx:c[0],cy:c[1],rx:d.rx*111.32*cosL*KMPX,ry:d.ry*110.574*KMPX,yr:d.razed,re:d.n==="BLACK BOTTOM"?1996:1958};
  });
  const cutPts=GEO.INTERSTATES.find(h=>h.cut).pts.slice(0,5).map(P);
  const dCut=(x,y)=>{let best=1e9;for(let i=0;i<cutPts.length-1;i++){const ax=cutPts[i][0],ay=cutPts[i][1],bx=cutPts[i+1][0],by=cutPts[i+1][1];const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;let u=L2?((x-ax)*dx+(y-ay)*dy)/L2:0;u=Math.max(0,Math.min(1,u));const dd=Math.hypot(x-(ax+u*dx),y-(ay+u*dy));if(dd<best)best=dd;}return best;};
  const dSeg=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;let u=L2?((x-a[0])*dx+(y-a[1])*dy)/L2:0;u=Math.max(0,Math.min(1,u));return Math.hypot(x-(a[0]+u*dx),y-(a[1]+u*dy));};
  const CLR=13*MPX;
  const out=[];
  STREET_PX.forEach((s,si)=>{
    const dx=s.b[0]-s.a[0], dy=s.b[1]-s.a[1];
    const len=Math.hypot(dx,dy);
    const ux=dx/len, uy=dy/len, nx=-uy, ny=ux;
    const ang=Math.atan2(dy,dx);
    const step=16*MPX;
    const parcels=[];
    for (let l=step*0.6; l<len-step*0.4; l+=step*(0.85+rnd()*0.45)){
      for (const side of [-1,1]){
        const fw=(11+rnd()*5)*MPX, dp=(17+rnd()*9)*MPX;
        const off=9.5*MPX;
        const cxm=s.a[0]+ux*l+nx*side*(off+dp/2);
        const cym=s.a[1]+uy*l+ny*side*(off+dp/2);
        if (distToRiverPx(cxm,cym) < 0.05*KMPX) continue;
        let nearX=false;
        for (let oi=0; oi<STREET_PX.length; oi++){
          if (oi===si) continue;
          const o=STREET_PX[oi];
          if (dSeg(cxm,cym,o.a,o.b) < CLR){ nearX=true; break; }
        }
        if (nearX) continue;
        const distPS=Math.hypot(cxm-PS_PX[0],cym-PS_PX[1])/KMPX;
        let yr=Math.max(s.yr + rnd()*6, 1781 + Math.max(0,distPS-0.22)*26 + rnd()*9);
        if (yr>1966) yr=1952 + rnd()*14;
        let gone=0, re=0;
        for (const rz of razed){
          const ex=(cxm-rz.cx)/rz.rx, ey=(cym-rz.cy)/rz.ry;
          if (ex*ex+ey*ey<1){ gone=rz.yr; re=rz.re; break; }
        }
        if (!gone && dCut(cxm,cym) < 0.075*KMPX) gone=1968;
        parcels.push({x:l-fw/2, y0: side>0? off : -(off+dp), w:fw, h:dp, yr, gone, re});
      }
    }
    parcels.sort((p,q)=>p.yr-q.yr);
    const bx0=Math.min(s.a[0],s.b[0])-45*MPX, bx1=Math.max(s.a[0],s.b[0])+45*MPX;
    const by0=Math.min(s.a[1],s.b[1])-45*MPX, by1=Math.max(s.a[1],s.b[1])+45*MPX;
    out.push({ax:s.a[0], ay:s.a[1], ang, bx0,bx1,by0,by1, parcels});
  });
  return out;
}
const PLOTFIELD = buildPlots();

// ============================== PANEL PIECES ===============================
const Eyebrow = ({children, color=C.brassDim}) => (
  <div style={{fontFamily:F.ui, fontSize:9.5, letterSpacing:"0.24em", color, fontWeight:500, textTransform:"uppercase"}}>{children}</div>
);

function GrowthGauge({t}){
  const w=158, h=92, cx=w/2, cy=h-12, R=58;
  const p1=lerpSeries(GEO.POP_COUNTY,t), p0=lerpSeries(GEO.POP_COUNTY,t-10);
  const pct = (p1!=null && p0!=null && p0>0) ? (p1/p0-1)*100 : null;
  const lo=-10, hi=70;
  const a = pct==null? null : Math.PI*(1-(Math.min(hi,Math.max(lo,pct))-lo)/(hi-lo));
  const arc=(r,a0,a1)=>{const x0=cx+r*Math.cos(a0),y0=cy-r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy-r*Math.sin(a1);return `M${x0},${y0}A${r},${r} 0 0 1 ${x1},${y1}`;};
  const ticks=[-10,0,10,20,30,40,50,60,70];
  return (
    <div>
      <Eyebrow>DECADAL GROWTH · DAVIDSON CO.</Eyebrow>
      <svg width={w} height={h} style={{display:"block",marginTop:2}}>
        <path d={arc(R,Math.PI,0)} fill="none" stroke={C.line} strokeWidth={7}/>
        <path d={arc(R,Math.PI,Math.PI*(1-(0-lo)/(hi-lo)))} fill="none" stroke="#5e3434" strokeWidth={7}/>
        {ticks.map(v=>{const aa=Math.PI*(1-(v-lo)/(hi-lo));const x=cx+(R+8)*Math.cos(aa),y=cy-(R+8)*Math.sin(aa);
          return <text key={v} x={x} y={y+3} textAnchor="middle" fontSize={7.5} fill={C.faint} fontFamily={F.ui}>{v}</text>;})}
        {a!=null && <g>
          <line x1={cx} y1={cy} x2={cx+(R-10)*Math.cos(a)} y2={cy-(R-10)*Math.sin(a)} stroke={C.red} strokeWidth={2.4} strokeLinecap="round"/>
          <circle cx={cx} cy={cy} r={4.5} fill={C.brass}/>
        </g>}
        <text x={cx} y={cy-16} textAnchor="middle" fontFamily={F.disp} fontSize={17} fill={C.ink} fontWeight={700}>
          {pct==null? "—" : (pct>=0?"+":"")+pct.toFixed(0)+"%"}
        </text>
      </svg>
    </div>
  );
}

function Counters({t}){
  const city = t<1800? null : t<1963 ? lerpSeries(GEO.POP_CITY,Math.min(t,1960)) : lerpSeries(GEO.POP_COUNTY,t);
  const county = lerpSeries(GEO.POP_COUNTY,t);
  const region = lerpSeries(GEO.POP_REGION,t);
  const rows=[
    {k: t<1963? "CITY OF NASHVILLE" : "METRO NASHVILLE", v:city, c:"#7fd4c1"},
    {k:"DAVIDSON COUNTY", v:county, c:C.brass},
    {k:"REGION · MSA", v:region, c:"#ff6fa5"},
  ];
  return (
    <div style={{display:"flex",flexDirection:"column",gap:7}}>
      {rows.map(r=>(
        <div key={r.k}>
          <Eyebrow color={C.faint}>{r.k}</Eyebrow>
          <div style={{fontFamily:F.ui,fontWeight:600,fontSize:21,color:r.c,letterSpacing:"0.04em",lineHeight:1.05,fontVariantNumeric:"tabular-nums"}}>{fmt(r.v)}</div>
        </div>
      ))}
    </div>
  );
}

function VisitorSpark({t, lens}){
  const w=158, h=64, x0=12, x1=w-6, y0=h-14, y1=8;
  const yr0=1890, yr1=2026, vMax=18;
  const X=yr=>x0+(x1-x0)*(yr-yr0)/(yr1-yr0), Y=v=>y0-(y0-y1)*v/vMax;
  const pts=GEO.TOURISM;
  const path=pts.map((p,i)=>(i?"L":"M")+X(p[0]).toFixed(1)+","+Y(p[1]).toFixed(1)).join("");
  const cur = t>=1897 ? lerpSeries(pts.map(p=>[p[0],p[1]]),t) : null;
  const hot = lens==="STAGE";
  return (
    <div>
      <Eyebrow color={hot? "#ff6fa5":C.brassDim}>VISITORS / YR · MILLIONS</Eyebrow>
      <svg width={w} height={h} style={{display:"block",marginTop:2}}>
        <line x1={x0} y1={y0} x2={x1} y2={y0} stroke={C.line}/>
        <path d={path} fill="none" stroke={hot?"#ff6fa5":"#9a6f86"} strokeWidth={1.4} strokeDasharray="3 3" opacity={0.9}/>
        {pts.map(p=>(
          <circle key={p[0]} cx={X(p[0])} cy={Y(p[1])} r={p[2]?2:2.8} fill={p[2]? C.panel : "#ff6fa5"} stroke="#ff6fa5" strokeWidth={1.1} opacity={p[0]<=t?1:0.22}/>
        ))}
        {cur!=null && <g>
          <line x1={X(Math.min(t,2026))} y1={y1} x2={X(Math.min(t,2026))} y2={y0} stroke={C.faint} strokeDasharray="2 3"/>
          <text x={x1} y={y1+4} textAnchor="end" fontFamily={F.disp} fontWeight={700} fontSize={14} fill={hot?"#ff6fa5":C.ink}>{cur.toFixed(1)}M</text>
        </g>}
        <text x={x0} y={h-3} fontSize={7} fill={C.faint} fontFamily={F.ui}>1897 EXPO</text>
        <text x={x1} y={h-3} textAnchor="end" fontSize={7} fill={C.faint} fontFamily={F.ui}>HOLLOW = EST.</text>
      </svg>
    </div>
  );
}

function PopChart({t, width}){
  const w=width, h=188, mL=44, mR=12, mT=14, mB=22;
  const X=yr=>mL+(w-mL-mR)*(yr-T0)/(T1-T0);
  const lo=300, hi=3e6;
  const Y=v=>mT+(h-mT-mB)*(1-(Math.log10(v)-Math.log10(lo))/(Math.log10(hi)-Math.log10(lo)));
  const mkPath=s=>s.map((p,i)=>(i?"L":"M")+X(p[0]).toFixed(1)+","+Y(Math.max(p[1],lo)).toFixed(1)).join("");
  const gridV=[1e3,1e4,1e5,1e6];
  const series=[
    {s:GEO.POP_CITY, c:"#7fd4c1", n:"CITY (to 1963)"},
    {s:GEO.POP_COUNTY, c:C.brass, n:"DAVIDSON CO."},
    {s:GEO.POP_REGION, c:"#ff6fa5", n:"REGION · MSA*"},
  ];
  const tx=X(Math.min(Math.max(t,T0),T1));
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
        <Eyebrow>POPULATION · LOG SCALE · DECENNIAL CENSUS</Eyebrow>
        <div style={{display:"flex",gap:12}}>
          {series.map(s=>(<span key={s.n} style={{fontFamily:F.ui,fontSize:8.5,letterSpacing:"0.12em",color:s.c}}>▬ {s.n}</span>))}
        </div>
      </div>
      <svg width={w} height={h} style={{display:"block",marginTop:3}}>
        {gridV.map(v=>(<g key={v}>
          <line x1={mL} y1={Y(v)} x2={w-mR} y2={Y(v)} stroke={C.lineSoft}/>
          <text x={mL-5} y={Y(v)+3} textAnchor="end" fontSize={8} fill={C.faint} fontFamily={F.ui}>{v>=1e6? v/1e6+"M" : v/1e3+"K"}</text>
        </g>))}
        {[1800,1850,1900,1950,2000].map(yr=>(<g key={yr}>
          <line x1={X(yr)} y1={mT} x2={X(yr)} y2={h-mB} stroke={C.lineSoft}/>
          <text x={X(yr)} y={h-8} textAnchor="middle" fontSize={8.5} fill={C.faint} fontFamily={F.ui}>{yr}</text>
        </g>))}
        {GEO.ERAS.map(e=>(<rect key={e.n} x={X(e.a)} y={h-mB} width={X(e.b)-X(e.a)} height={3} fill={e.c} opacity={0.65}/>))}
        {series.map(sr=>(<g key={sr.n}>
          <path d={mkPath(sr.s)} fill="none" stroke={sr.c} strokeWidth={1.7}/>
          {sr.s.map(p=>(<circle key={p[0]} cx={X(p[0])} cy={Y(Math.max(p[1],lo))} r={1.9} fill={C.panel} stroke={sr.c} strokeWidth={1.1}/>))}
        </g>))}
        <line x1={tx} y1={mT} x2={tx} y2={h-mB} stroke={C.ink} strokeWidth={1} strokeDasharray="2 3" opacity={0.8}/>
        <circle cx={tx} cy={mT-3} r={2.4} fill={C.red}/>
        <text x={w-mR} y={mT-2} textAnchor="end" fontSize={8} fill={C.faint} fontFamily={F.ui}>*MSA AS THEN DEFINED · 1990 = 8-CO.</text>
      </svg>
    </div>
  );
}

function Composition({t, width}){
  const w=width, h=150, mL=10, barW=(w-mL-10)/GEO.COMPOSITION.length;
  return (
    <div>
      <Eyebrow>BLACK NASHVILLE · SHARE OF POPULATION</Eyebrow>
      <svg width={w} height={h-26} style={{display:"block",marginTop:4}}>
        {GEO.COMPOSITION.map((c,i)=>{
          const [yr,pct,tag]=c;
          const x=mL+i*barW, bw=barW-12, maxH=78, bh=maxH*pct/45;
          const on = yr<=t+5;
          return (<g key={yr} opacity={on?1:0.28}>
            <rect x={x} y={92-bh} width={bw} height={bh} fill="#e8833a" opacity={0.85}/>
            <rect x={x} y={92-bh} width={bw} height={2} fill="#ffc08a"/>
            <text x={x+bw/2} y={92-bh-5} textAnchor="middle" fontFamily={F.disp} fontWeight={700} fontSize={12.5} fill={C.ink}>{pct}%</text>
            <text x={x+bw/2} y={104} textAnchor="middle" fontFamily={F.ui} fontSize={9} fill={C.dim}>{yr}</text>
            <text x={x+bw/2} y={114} textAnchor="middle" fontFamily={F.ui} fontSize={7} letterSpacing="0.08em" fill={C.faint}>{tag}</text>
          </g>);
        })}
      </svg>
      <div style={{fontFamily:F.ui,fontSize:7.5,letterSpacing:"0.1em",color:C.faint,marginTop:-2}}>
        CITY PROPER TO 1940 · COUNTY FROM 1960 · 2020 DAVIDSON ALSO 14% HISPANIC, 4% ASIAN
      </div>
    </div>
  );
}

function EraPanel({t}){
  const e=eraOf(t);
  return (
    <div style={{borderLeft:`3px solid ${e.c}`, paddingLeft:12}}>
      <Eyebrow color={e.c}>ERA · {e.a}–{e.b}</Eyebrow>
      <div style={{fontFamily:F.disp, fontWeight:700, fontSize:18, color:C.ink, margin:"2px 0 6px", letterSpacing:"0.03em"}}>{e.n}</div>
      <div style={{fontFamily:F.body, fontSize:12.5, lineHeight:1.5, color:"#c5beac"}}>{e.prose}</div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:9}}>
        {e.chips.map(ch=>(
          <span key={ch} style={{fontFamily:F.ui,fontSize:8.5,letterSpacing:"0.1em",color:e.c,border:`1px solid ${e.c}55`,padding:"3px 7px",borderRadius:2,background:"#ffffff06"}}>{ch}</span>
        ))}
      </div>
    </div>
  );
}

function EventFeed({t, onJump}){
  const ref=useRef(null);
  const activeIdx = useMemo(()=>{ let a=-1; GEO.EVENTS.forEach((e,i)=>{ if (e.yr<=t) a=i; }); return a; },[t]);
  useEffect(()=>{
    const el=ref.current; if(!el) return;
    const card=el.querySelector(`[data-ev="${activeIdx}"]`);
    if (card) card.scrollIntoView({block:"nearest"});
  },[activeIdx]);
  return (
    <div>
      <Eyebrow>DISPATCHES · {GEO.EVENTS.length} EVENTS</Eyebrow>
      <div ref={ref} style={{marginTop:6, maxHeight:236, overflowY:"auto", paddingRight:6, display:"flex", flexDirection:"column", gap:6}} className="feed">
        {GEO.EVENTS.map((e,i)=>{
          const col=C.cat[e.cat]; const active=i===activeIdx; const past=e.yr<=t;
          return (
            <div key={i} data-ev={i} onClick={()=>onJump(e.yr,i)}
              style={{cursor:"pointer", borderLeft:`3px solid ${col}`, background: active? "#ffffff0d":"#ffffff04",
                opacity: past?1:0.4, padding:"6px 8px", transition:"opacity .25s, background .25s"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
                <span style={{fontFamily:F.disp,fontWeight:700,fontSize:11.5,color:col,letterSpacing:"0.05em"}}>{e.t}</span>
                <span style={{fontFamily:F.ui,fontSize:9,color:C.dim}}>{e.yr}</span>
              </div>
              {active && <div style={{fontFamily:F.body,fontSize:11,lineHeight:1.45,color:"#c5beac",marginTop:4}}>
                {e.what}
                <div style={{marginTop:3,color:col,fontStyle:"italic"}}>→ {e.impact}</div>
              </div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================== MAP GLYPHS =================================
function Glyph({g,x,y,c,s=1}){
  const k=4.2*s;
  if (g==="star") return <path d={`M${x},${y-k} L${x+k*0.32},${y-k*0.3} L${x+k},${y-k*0.3} L${x+k*0.45},${y+k*0.15} L${x+k*0.65},${y+k} L${x},${y+k*0.5} L${x-k*0.65},${y+k} L${x-k*0.45},${y+k*0.15} L${x-k},${y-k*0.3} L${x-k*0.32},${y-k*0.3} Z`} fill={c}/>;
  if (g==="fort") return <g><rect x={x-k*0.8} y={y-k*0.8} width={k*1.6} height={k*1.6} fill="none" stroke={c} strokeWidth={1.2}/><rect x={x-k*0.25} y={y-k*0.25} width={k*0.5} height={k*0.5} fill={c}/></g>;
  if (g==="music") return <text x={x} y={y+k*0.9} textAnchor="middle" fontSize={k*2.4} fill={c} fontFamily="serif">♪</text>;
  if (g==="radio") return <g><circle cx={x} cy={y} r={k*0.45} fill={c}/><path d={`M${x-k},${y-k*0.2} a${k*1.1},${k*1.1} 0 0 1 ${2*k},0`} fill="none" stroke={c} strokeWidth={1}/></g>;
  if (g==="edu") return <path d={`M${x-k},${y+k*0.5} L${x},${y-k*0.7} L${x+k},${y+k*0.5} Z`} fill="none" stroke={c} strokeWidth={1.2}/>;
  if (g==="home") return <path d={`M${x-k*0.8},${y+k*0.7} L${x-k*0.8},${y-k*0.1} L${x},${y-k*0.8} L${x+k*0.8},${y-k*0.1} L${x+k*0.8},${y+k*0.7} Z`} fill="none" stroke={c} strokeWidth={1.2}/>;
  if (g==="air") return <path d={`M${x-k},${y} L${x+k},${y} M${x},${y-k} L${x},${y+k*0.6} M${x-k*0.5},${y+k*0.7} L${x+k*0.5},${y+k*0.7}`} stroke={c} strokeWidth={1.2} transform={`rotate(45 ${x} ${y})`}/>;
  if (g==="ind") return <g><rect x={x-k*0.7} y={y-k*0.7} width={k*1.4} height={k*1.4} fill="none" stroke={c} strokeWidth={1.2} transform={`rotate(45 ${x} ${y})`}/><circle cx={x} cy={y} r={1.2} fill={c}/></g>;
  if (g==="tower") return <rect x={x-1.6} y={y-k*1.2} width={3.2} height={k*2.2} fill="none" stroke={c} strokeWidth={1.1}/>;
  return <circle cx={x} cy={y} r={2.4} fill="none" stroke={c} strokeWidth={1.2}/>; // civic diamond-ish
}
const fadeIn=(yr,t,f=4)=> t<yr? 0 : Math.min(1,(t-yr)/f);

// ============================== BACK MAP (land + water) ====================
function BackMap({geo, t, view}){
  const z=view.k;
  const lakeOn1 = t>=1954, lakeOn2 = t>=1968;
  const flood = t>=2010 && t<2012;
  const rw = Math.max(3.0/z, 0.6); // river: cartographic at low zoom, ~geographic deep
  return (
    <svg width={W} height={H} style={{position:"absolute",inset:0}}>
      <defs>
        <clipPath id="mapclip"><rect x={0} y={0} width={W} height={H}/></clipPath>
      </defs>
      <rect width={W} height={H} fill={C.bg}/>
      <g clipPath="url(#mapclip)">
        <g transform={`translate(${view.x},${view.y}) scale(${z})`}>
          {geo && geo.counties.map(f=>{
            const id=String(f.id);
            const msa=GEO.MSA_FIPS.includes(id);
            const ky=id.startsWith("21");
            return <path key={id} d={geoPath(f)} fill={msa? "#121a2e" : ky? "#0c1120" : "#0e1424"} stroke="#22304f" strokeWidth={(msa?0.7:0.45)/z}/>;
          })}
          {geo && geo.states.map(f=>(<path key={"s"+f.id} d={geoPath(f)} fill="none" stroke="#3a4a72" strokeWidth={1.3/z}/>))}
          <path d={riverGen(GEO.DUCK)} fill="none" stroke={C.water} strokeWidth={Math.max(1.6/z,0.4)} opacity={0.8}/>
          <path d={riverGen(GEO.RED)} fill="none" stroke={C.water} strokeWidth={Math.max(1.6/z,0.4)} opacity={0.8}/>
          <path d={riverGen(GEO.HARPETH)} fill="none" stroke={C.water} strokeWidth={Math.max(1.8/z,0.45)} opacity={0.9}/>
          <path d={riverGen(GEO.STONES)} fill="none" stroke={C.water} strokeWidth={Math.max(1.9/z,0.5)}/>
          {lakeOn2 && <path d={riverGen(GEO.STONES.slice(GEO.PRIEST_SEG[0],GEO.PRIEST_SEG[1]+1))} fill="none" stroke={C.waterHi} strokeWidth={5.5} strokeLinecap="round" opacity={0.85}/>}
          <path d={riverGen(GEO.CUMBERLAND)} fill="none" stroke={flood? "#5e93c9" : "#2e4d73"} strokeWidth={flood? Math.max(4.5/z,0.9) : rw} strokeLinecap="round" style={flood?{filter:"drop-shadow(0 0 5px #5e93c9)"}:null}/>
          {lakeOn1 && <path d={riverGen(GEO.CUMBERLAND.slice(0,GEO.DAM_IDX+1))} fill="none" stroke={C.waterHi} strokeWidth={7} strokeLinecap="round" opacity={0.85}/>}
          <path d={riverGen(GEO.CUMBERLAND)} fill="none" stroke="#6fa0d4" strokeWidth={0.9/z} opacity={0.75}/>
        </g>
      </g>
    </svg>
  );
}

// ============================== FRONT MAP (arteries, plat, marks) ==========
function FrontMap({geo, t, lens, flashEv, view}){
  const z=view.k;
  const SW=v=>v/z, FS=v=>v/z;
  const DSH=s=>s.split(" ").map(v=>+v/z).join(" ");
  const L = {
    pikes: lens==="ARTERIES"?1: lens==="ALL"?0.85: 0.22,
    rails: lens==="ARTERIES"?1: lens==="ALL"?0.9: 0.22,
    hwys:  lens==="ARTERIES"?1: lens==="ALL"?0.95: lens==="GROWTH"?0.3:0.22,
    cars:  lens==="ARTERIES"?0.9: lens==="ALL"?0.5: 0.12,
    marks: lens==="STAGE"?1: lens==="ALL"?0.95: 0.4,
    dem:   lens==="PEOPLES"?1: lens==="ALL"?0.5: 0.12,
  };
  const flags = lens==="ARTERIES";
  const mid = pts => P(pts[Math.floor(pts.length/2)]);
  const labelTowns = GEO.TOWNS.filter(tw=> t>=tw.f && (lerpSeries(tw.pops,t)||0) > (tw.f<1900? 0 : 1.2));
  const streetsOn = z>=5;
  const cLab = Math.max(0, 1-(z-4)/3); // county labels fade
  return (
    <svg width={W} height={H} style={{position:"absolute",inset:0}}>
      <defs>
        <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#e8833a"/></marker>
        <marker id="arrowP" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#ff6fa5"/></marker>
      </defs>
      <g clipPath="url(#mapclip)">
        <g transform={`translate(${view.x},${view.y}) scale(${z})`}>
        {/* graticule whisper */}
        {[-87.5,-87,-86.5,-86].map(x=>(<path key={x} d={lineGen([[x,35.5],[x,36.68]])} stroke="#f1d9a008" strokeWidth={SW(1)} fill="none"/>))}
        {[35.75,36,36.25,36.5].map(y=>(<path key={y} d={lineGen([[-87.68,y],[-85.92,y]])} stroke="#f1d9a008" strokeWidth={SW(1)} fill="none"/>))}

        {/* historic street plat */}
        {streetsOn && <g opacity={Math.min(1,(z-5)/4)}>
          {STREET_PX.map((s,i)=>{
            const o=fadeIn(s.yr,t,6); if(!o) return null;
            return <path key={"st"+i} d={s.d} fill="none" stroke="#cdbf9b" strokeWidth={SW(1.15)} opacity={o*0.85}/>;
          })}
          {z>=13 && STREET_PX.map((s,i)=>{
            if(!s.lbl || t<s.yr) return null;
            const nm=(s.ren && t>=s.ren && s.n2)? s.n2 : (s.n||s.n2||"");
            const full=(s.sub && t>=s.subYr)? nm+" · "+s.sub : nm;
            return <text key={"sl"+i} transform={`translate(${s.mx},${s.my}) rotate(${s.ang})`} y={-2.2/z}
              textAnchor="middle" fontFamily={F.ui} fontSize={FS(7.8)} letterSpacing="0.18em" fill="#e8dcb6"
              stroke="#0b0f1a" strokeWidth={2.6/z} paintOrder="stroke" strokeLinejoin="round"
              opacity={Math.min(1,(z-13)/7)*0.95}>{full}</text>;
          })}
        </g>}

        {/* streetcars */}
        <g opacity={L.cars}>
          {GEO.STREETCARS.map((s,i)=>{
            const o = t>=1866 && t<1941 ? 1 : 0;
            if (!o) return null;
            const electric=t>=1889;
            return <path key={i} d={lineGen(s)} fill="none" stroke={electric?"#caa55f":"#8a7a55"} strokeWidth={SW(0.9)} strokeDasharray={electric?null:DSH("2 2")}/>;
          })}
        </g>

        {/* pikes */}
        <g opacity={L.pikes}>
          {GEO.PIKES.map((pk,i)=>{
            let o=fadeIn(pk.yr,t,5); if (pk.until && t>pk.until) o=Math.max(0.18, o-(t-pk.until)/60);
            if (o<=0) return null;
            return (<g key={i} opacity={o}>
              <path d={lineGen(pk.pts)} fill="none" stroke={C.brassDim} strokeWidth={SW(pk.dash?0.9:1.15)} strokeDasharray={pk.dash?DSH("4 4"):null}/>
              {flags && <text x={mid(pk.pts)[0]} y={mid(pk.pts)[1]-3/z} fontFamily={F.ui} fontSize={FS(7.5)} fill={C.brass} textAnchor="middle" letterSpacing="0.08em">{pk.name} · {pk.yr}</text>}
            </g>);
          })}
        </g>

        {/* railroads */}
        <g opacity={L.rails}>
          {GEO.RAILS.map((r,i)=>{
            const o=fadeIn(r.yr,t,3); if (!o) return null;
            return (<g key={i} opacity={o}>
              <path d={lineGen(r.pts)} fill="none" stroke="#6f6650" strokeWidth={SW(1.7)}/>
              <path d={lineGen(r.pts)} fill="none" stroke="#ded2b2" strokeWidth={SW(1.7)} strokeDasharray={DSH("1.3 6")}/>
              {flags && <text x={mid(r.pts)[0]} y={mid(r.pts)[1]+9/z} fontFamily={F.ui} fontSize={FS(7.5)} fill="#ded2b2" textAnchor="middle" letterSpacing="0.08em">{r.name} · {r.yr}</text>}
            </g>);
          })}
        </g>

        {/* interstates */}
        <g opacity={L.hwys}>
          {GEO.INTERSTATES.map((hw,i)=>{
            const o=fadeIn(hw.yr,t,3); if (!o) return null;
            const cutting = hw.cut && t>=1967 && t<1976;
            return (<g key={i} opacity={o}>
              <path d={lineGen(hw.pts)} fill="none" stroke="#8fa3c7" strokeWidth={SW(2.1)} strokeLinecap="round"/>
              <path d={lineGen(hw.pts)} fill="none" stroke="#0b0f1a" strokeWidth={SW(0.7)} strokeDasharray={DSH("6 5")}/>
              {hw.cut && t>=hw.yr-1 && (
                <path d={lineGen(hw.pts.slice(hw.cut[0],hw.cut[1]+1))} fill="none"
                  stroke={cutting? "#ff5246" : "#8f3128"} strokeWidth={SW(cutting?3.6:2.8)} strokeLinecap="round"
                  className={cutting? "pulse" : null}/>
              )}
              {flags && <text x={mid(hw.pts)[0]+4/z} y={mid(hw.pts)[1]-4/z} fontFamily={F.ui} fontSize={FS(8)} fill="#aebfdd" letterSpacing="0.08em">{hw.name} · {hw.yr}</text>}
            </g>);
          })}
          {t>=1967 && t<1985 && <text x={P([-86.83,36.19])[0]} y={P([-86.83,36.19])[1]} fontFamily={F.ui} fontSize={FS(8)} fill="#ff8c83" letterSpacing="0.14em" textAnchor="end">THE I-40 CUT · 1968</text>}
        </g>

        {/* tornado */}
        {t>=GEO.TORNADO.yr && t<GEO.TORNADO.until && (<g>
          <path d={lineGen(GEO.TORNADO.pts)} fill="none" stroke="#ff5246" strokeWidth={SW(1.4)} strokeDasharray={DSH("7 4")} opacity={0.85}/>
          <text x={P(GEO.TORNADO.pts[2])[0]} y={P(GEO.TORNADO.pts[2])[1]-6/z} fontFamily={F.ui} fontSize={FS(7.5)} fill="#ff8c83" letterSpacing="0.12em" textAnchor="middle">{GEO.TORNADO.label}</text>
        </g>)}

        {/* demographics: regional layer */}
        <g opacity={L.dem}>
          {GEO.DISTRICTS.filter(d=>["LITTLE KURDISTAN","NOLENSVILLE PIKE CORRIDOR"].includes(d.n) && t>=d.from).map(d=>{
            const c=P(d.p); const rx=d.rx*111.32*Math.cos(36.16*Math.PI/180)*KMPX, ry=d.ry*110.574*KMPX;
            return (<g key={d.n}>
              <ellipse cx={c[0]} cy={c[1]} rx={rx} ry={ry} fill="#e8833a18" stroke="#e8833a" strokeWidth={SW(0.8)} strokeDasharray={DSH("3 3")}/>
              <text x={c[0]} y={c[1]+ry+9/z} textAnchor="middle" fontFamily={F.ui} fontSize={FS(7.5)} fill="#f3b683" letterSpacing="0.12em">{d.n} · {d.from}→</text>
            </g>);
          })}
          {z<12 && t>=1916 && t<1970 && (<g>
            <path d={lineGen([[-86.815,36.20],[-86.83,36.40],[-86.85,36.62]])} fill="none" stroke="#e8833a" strokeWidth={SW(1.3)} strokeDasharray={DSH("6 5")} markerEnd="url(#arrow)" className="flow"/>
            <text x={P([-86.86,36.55])[0]-4/z} y={P([-86.86,36.55])[1]} textAnchor="end" fontFamily={F.ui} fontSize={FS(7.5)} fill="#f3b683" letterSpacing="0.1em">GREAT MIGRATION · 1916–70</text>
          </g>)}
          {z<12 && t>=1992 && (<g>
            {[[[-86.10,35.62],[-86.45,35.90]],[[-87.55,36.30],[-87.10,36.22]],[[-86.05,36.50],[-86.42,36.34]]].map((a,i)=>(
              <path key={i} d={lineGen(a)} fill="none" stroke="#ff6fa5" strokeWidth={SW(1.1)} strokeDasharray={DSH("5 5")} markerEnd="url(#arrowP)" className="flow" opacity={0.8}/>
            ))}
            {t>=2013 && <text x={P([-86.18,35.70])[0]} y={P([-86.18,35.70])[1]+10/z} fontFamily={F.ui} fontSize={FS(7.5)} fill="#ff9cc0" letterSpacing="0.1em" textAnchor="middle">80–100 NEWCOMERS / DAY</text>}
          </g>)}
        </g>

        {/* battles */}
        {GEO.BATTLES.map(b=>{
          if (t<b.yr || t>b.yr+9) return null;
          const o=Math.min(1,Math.max(0.15,1-(t-b.yr-2)/7));
          const c=P(b.p);
          return (<g key={b.n} opacity={o} transform={`translate(${c[0]},${c[1]}) scale(${1/z})`}>
            <path d="M-5,-5 L5,5 M-5,5 L5,-5" stroke={C.red} strokeWidth={1.8}/>
            <text x={0} y={15} textAnchor="middle" fontFamily={F.ui} fontSize={7.5} fill="#ff8c83" letterSpacing="0.1em">{b.n}</text>
            <text x={0} y={24} textAnchor="middle" fontFamily={F.ui} fontSize={6.5} fill={C.dim}>{b.d}</text>
          </g>);
        })}

        {/* WSM rings */}
        {t>=1925 && (()=>{ const c=P([-86.7822,36.1641]); const strong=t<1960; return (
          <g opacity={lens==="STAGE"?1: strong?0.8:0.35} transform={`translate(${c[0]},${c[1]}) scale(${1/z})`}>
            {[0,2,4].map(d=>(
              <circle key={d} cx={0} cy={0} r={4} fill="none" stroke="#7fd4c1" strokeWidth={1}>
                <animate attributeName="r" from="4" to="86" dur="6s" begin={`${d}s`} repeatCount="indefinite"/>
                <animate attributeName="opacity" from="0.7" to="0" dur="6s" begin={`${d}s`} repeatCount="indefinite"/>
              </circle>
            ))}
            <circle cx={0} cy={0} r={2.4} fill="#7fd4c1"/>
            {(lens==="STAGE"||lens==="ALL") && t<1975 && <text x={8} y={-8} fontFamily={F.ui} fontSize={8} fill="#7fd4c1" letterSpacing="0.14em">WSM 650 · {t<1932?"1,000 W":"50,000 W CLEAR CHANNEL"}</text>}
          </g>
        );})()}

        {/* landmarks */}
        <g opacity={L.marks}>
          {GEO.LANDMARKS.map(lm=>{
            if (t<lm.yr || (lm.until && t>lm.until+8)) return null;
            const hot = lens==="STAGE" && lm.g==="music";
            const c=P(lm.p);
            return (<g key={lm.n} opacity={fadeIn(lm.yr,t,2)}>
              <Glyph g={lm.g} x={c[0]} y={c[1]} c={hot?"#7fd4c1":C.brass} s={(hot?1.35:1)/z}/>
              <text x={c[0]+7/z} y={c[1]+3/z} fontFamily={F.ui} fontSize={FS(7.5)} fill={hot?"#aef0e1":C.brassDim} letterSpacing="0.1em">{lm.n} · {lm.yr}</text>
            </g>);
          })}
        </g>

        {/* capital badges */}
        {t>=1818 && t<1826 && (()=>{const c=P([-86.390,35.846]); return (<g transform={`translate(${c[0]},${c[1]}) scale(${1/z})`}>
          <Glyph g="star" x={0} y={-12} c={C.brass} s={1.1}/>
          <text x={0} y={-22} textAnchor="middle" fontFamily={F.ui} fontSize={7} fill={C.brass} letterSpacing="0.16em">STATE CAPITAL 1818–26</text>
        </g>);})()}
        {t>=1843 && (()=>{const c=P([-86.778,36.166]); return (<g transform={`translate(${c[0]},${c[1]}) scale(${1/z})`} opacity={Math.max(0,1-(z-14)/8)}>
          <Glyph g="star" x={-2} y={-14} c={C.brass} s={1.25}/>
          <text x={-2} y={-24} textAnchor="middle" fontFamily={F.ui} fontSize={7.5} fill={C.brass} letterSpacing="0.18em">STATE CAPITAL · 1843</text>
        </g>);})()}

        {/* towns */}
        {labelTowns.map(tw=>{
          const c=P(tw.p); const pop=lerpSeries(tw.pops,t)||0.2;
          const r=Math.max(1.6, Math.min(7, 1.2+Math.sqrt(pop)*0.5))/z;
          return (<g key={tw.n}>
            <circle cx={c[0]} cy={c[1]} r={r} fill="none" stroke="#cfc4a4" strokeWidth={SW(0.9)} opacity={0.85}/>
            <circle cx={c[0]} cy={c[1]} r={1.1/z} fill="#cfc4a4"/>
            <text x={c[0]} y={c[1]-r-3.5/z} textAnchor="middle" fontFamily={F.ui} fontSize={FS(8)} fill="#d9d0b4" letterSpacing="0.12em">{tw.n}</text>
            {tw.cap===undefined && tw.f>=1960 && t<tw.f+8 && <text x={c[0]} y={c[1]+r+9/z} textAnchor="middle" fontFamily={F.ui} fontSize={FS(6.5)} fill={C.faint}>INC. {tw.f}</text>}
          </g>);
        })}

        {/* NASHVILLE label */}
        <text x={P([-86.778,36.166])[0]} y={P([-86.778,36.166])[1]+22/z} textAnchor="middle" fontFamily={F.disp} fontWeight={700} fontSize={FS(t<1784?9:13)} fill={C.ink} letterSpacing="0.2em" opacity={0.95*Math.max(0,1-(z-10)/6)}>
          {t<1784? "NASHBOROUGH" : "NASHVILLE"}
        </text>

        {/* county labels */}
        {cLab>0 && geo && geo.centroids.map(cl=>(
          <text key={cl.id} x={cl.x} y={cl.y} textAnchor="middle" fontFamily={F.ui} fontSize={FS(7.5)} fill="#f1d9a050" letterSpacing="0.26em" opacity={cLab}>{cl.name}</text>
        ))}

        {/* event flash */}
        {flashEv && flashEv.p && t>=flashEv.yr && t<flashEv.yr+2.5 && (()=>{const c=P(flashEv.p); return (
          <g transform={`translate(${c[0]},${c[1]}) scale(${1/z})`}>
            <circle cx={0} cy={0} r={5} fill="none" stroke={C.cat[flashEv.cat]} strokeWidth={1.6}>
              <animate attributeName="r" from="4" to="26" dur="1.6s" repeatCount="indefinite"/>
              <animate attributeName="opacity" from="0.9" to="0" dur="1.6s" repeatCount="indefinite"/>
            </circle>
          </g>
        );})()}

        {/* river labels */}
        <g opacity={Math.max(0,1-(z-8)/5)}>
          <text x={P([-86.45,36.36])[0]} y={P([-86.45,36.36])[1]-6/z} fontFamily={F.body} fontStyle="italic" fontSize={FS(9)} fill="#6f8db1" textAnchor="middle">{t>=1954? "Old Hickory Lake · 1954" : "Cumberland River"}</text>
          {t>=1968 && <text x={P([-86.565,36.055])[0]} y={P([-86.565,36.055])[1]} fontFamily={F.body} fontStyle="italic" fontSize={FS(9)} fill="#6f8db1" textAnchor="middle">Percy Priest · 1968</text>}
          <text x={P([-87.21,36.40])[0]} y={P([-87.21,36.40])[1]-6/z} fontFamily={F.body} fontStyle="italic" fontSize={FS(9)} fill="#6f8db1" textAnchor="middle" transform={`rotate(-38 ${P([-87.21,36.40])[0]} ${P([-87.21,36.40])[1]})`}>Cumberland River</text>
        </g>
        </g>
      </g>
    </svg>
  );
}

// ============================== LOCATOR ====================================
function Locator({geo, view}){
  const w=168, h=72;
  const proj=useMemo(()=>{
    if (!geo || !geo.states.length) return null;
    const p=d3.geoConicConformal().parallels([35.7,37.5]).rotate([86.8,0]);
    p.fitExtent([[3,3],[w-3,h-3]], {type:"FeatureCollection",features:geo.states});
    return p;
  },[geo]);
  if (!proj) return null;
  const gp=d3.geoPath(proj);
  const a=proj([GEO.BBOX[0][0],GEO.BBOX[1][1]]), b=proj([GEO.BBOX[1][0],GEO.BBOX[0][1]]);
  let vp=null;
  if (view.k>1.05){
    const tl=projection.invert([(0-view.x)/view.k,(0-view.y)/view.k]);
    const br=projection.invert([(W-view.x)/view.k,(H-view.y)/view.k]);
    if (tl && br){ const a2=proj(tl), b2=proj(br); vp={x:a2[0],y:a2[1],w:Math.max(b2[0]-a2[0],2),h:Math.max(b2[1]-a2[1],2)}; }
  }
  return (
    <svg width={w} height={h} style={{position:"absolute",left:10,bottom:10,background:"#0b0f1acc",border:`1px solid ${C.line}`}}>
      {geo.states.map(f=>(<path key={f.id} d={gp(f)} fill="#121a2e" stroke="#3a4a72" strokeWidth={0.7}/>))}
      <rect x={a[0]} y={a[1]} width={b[0]-a[0]} height={b[1]-a[1]} fill="none" stroke={C.red} strokeWidth={1} opacity={vp?0.45:1}/>
      {vp && <rect x={vp.x} y={vp.y} width={vp.w} height={vp.h} fill="#f1d9a022" stroke={C.brass} strokeWidth={1}/>}
      <text x={6} y={h-6} fontFamily={F.ui} fontSize={6.5} fill={C.faint} letterSpacing="0.18em">TENNESSEE · KENTUCKY</text>
    </svg>
  );
}

// ============================== CORE INSET =================================
const KMPXC = (()=>{ const a=PC([-86.778,36.166]), b=PC([-86.778+1/(111.32*Math.cos(36.166*Math.PI/180)),36.166]); return Math.hypot(b[0]-a[0],b[1]-a[1]); })();
function gridChords(c, Rkm, angDeg, sKm){
  const R=Rkm*KMPXC, s=sKm*KMPXC, th=angDeg*Math.PI/180;
  const u=[Math.cos(th),Math.sin(th)], n=[-Math.sin(th),Math.cos(th)];
  const out=[]; const K=Math.floor(R/s);
  for (let k=-K;k<=K;k++){
    const d=k*s; const half=Math.sqrt(Math.max(R*R-d*d,0));
    if (half<2) continue;
    out.push([[c[0]+n[0]*d-u[0]*half, c[1]+n[1]*d-u[1]*half],[c[0]+n[0]*d+u[0]*half, c[1]+n[1]*d+u[1]*half]]);
  }
  return out;
}
function CoreInset({t, lens}){
  const cA=PC([-86.7790,36.1635]), cB=PC([-86.7520,36.1760]);
  const rA = t<1784? 0 : 0.55 + 4.6*Math.min(1,Math.max(0,(t-1784)/(1940-1784)));
  const rB = t<1862? 0 : 0.35 + 2.1*Math.min(1,Math.max(0,(t-1862)/(1925-1862)));
  const grid = useMemo(()=>{
    const segs=[];
    if (rA>0){ segs.push(...gridChords(cA,rA,28,0.165), ...gridChords(cA,rA,118,0.165)); }
    if (rB>0){ segs.push(...gridChords(cB,rB,24,0.17), ...gridChords(cB,rB,114,0.17)); }
    return segs;
  },[Math.round(rA*20),Math.round(rB*20)]);
  const demOn = lens==="PEOPLES"||lens==="ALL";
  const wsm=PC([-86.7822,36.1641]);
  return (
    <svg width={IW} height={IH} style={{display:"block",background:C.panel2,border:`1px solid ${C.line}`}}>
      <defs>
        <clipPath id="coreclip"><rect x={0} y={0} width={IW} height={IH}/></clipPath>
        <pattern id="hatchR" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#d64541" strokeWidth="1.1"/>
        </pattern>
      </defs>
      <g clipPath="url(#coreclip)">
        {/* street grid */}
        <g>{grid.map((s,i)=>(<line key={i} x1={s[0][0]} y1={s[0][1]} x2={s[1][0]} y2={s[1][1]} stroke="#f1d9a0" strokeWidth={0.5} opacity={0.10}/>))}</g>
        {/* rivers */}
        <path d={coreRiver(GEO.CUMBERLAND)} fill="none" stroke={C.water} strokeWidth={5.5} strokeLinejoin="round" strokeLinecap="round"/>
        <path d={coreRiver(GEO.CUMBERLAND)} fill="none" stroke="#3b5d85" strokeWidth={1.4} opacity={0.8}/>
        {/* Jefferson Street */}
        {t>=1865 && <g>
          <path d={coreLine([[-86.7860,36.1688],[-86.8360,36.1712]])} fill="none" stroke="#e8a35f" strokeWidth={1.3} opacity={0.9}/>
          <text x={PC([-86.801,36.1737])[0]} y={PC([-86.801,36.1737])[1]} fontFamily={F.ui} fontSize={7} fill="#f3b683" letterSpacing="0.16em">JEFFERSON ST</text>
        </g>}
        {/* Broadway glow */}
        {t>=1994 && <path d={coreLine([[-86.7745,36.1622],[-86.7838,36.1578]])} fill="none" stroke="#ff6fa5" strokeWidth={t>=2013?3.4:2.2} strokeLinecap="round" opacity={0.9} style={{filter:"drop-shadow(0 0 4px #ff6fa5)"}}/>}
        {/* districts */}
        {demOn && GEO.DISTRICTS.filter(d=>!["LITTLE KURDISTAN","NOLENSVILLE PIKE CORRIDOR"].includes(d.n) && t>=d.from).map(d=>{
          const c=PC(d.p);
          const rx=d.rx*111.32*Math.cos(36.16*Math.PI/180)*KMPXC, ry=d.ry*110.574*KMPXC;
          const razed = d.razed && t>=d.razed;
          return (<g key={d.n} opacity={lens==="PEOPLES"?1:0.65}>
            <ellipse cx={c[0]} cy={c[1]} rx={rx} ry={ry}
              fill={razed? "url(#hatchR)" : "#e8833a1e"} fillOpacity={razed?0.5:1}
              stroke={razed? "#d64541" : "#e8833a"} strokeWidth={0.9} strokeDasharray={d.severed&&t>=d.severed? "3 2":null}/>
            <text x={d.n.startsWith("HELL")? c[0]-rx-3 : c[0]} y={d.n.startsWith("NORTH")? c[1]+12 : d.n==="BLACK BOTTOM"? c[1]+ry+11 : d.n.startsWith("HELL")? c[1]-5 : c[1]-ry-3} textAnchor={d.n.startsWith("HELL")?"end":"middle"} fontFamily={F.ui} fontSize={6.6} fill={razed?"#ff8c83":"#f3b683"} letterSpacing="0.12em">{d.n}</text>
            {razed && <text x={c[0]} y={c[1]+3} textAnchor="middle" fontFamily={F.ui} fontWeight={600} fontSize={7} fill="#ff5246" letterSpacing="0.2em">RAZED ’{String(d.razed).slice(2)}</text>}
            {d.severed && t>=d.severed && <text x={c[0]} y={c[1]+ry+9} textAnchor="middle" fontFamily={F.ui} fontSize={6.4} fill="#ff8c83" letterSpacing="0.14em">SEVERED · 1968</text>}
          </g>);
        })}
        {/* I-40 cut */}
        {t>=1967 && (()=>{ const cut=GEO.INTERSTATES.find(h=>h.cut); const cutting=t<1976; return (
          <path d={coreLine(cut.pts.slice(0,5))} fill="none" stroke={cutting?"#ff5246":"#8f3128"} strokeWidth={cutting?4:3} strokeLinecap="round" className={cutting?"pulse":null}/>
        );})()}
        {/* WSM rings (mini) */}
        {t>=1925 && <g opacity={0.5}>
          {[0,3].map(d=>(<circle key={d} cx={wsm[0]} cy={wsm[1]} r={3} fill="none" stroke="#7fd4c1" strokeWidth={0.8}>
            <animate attributeName="r" from="3" to="44" dur="6s" begin={`${d}s`} repeatCount="indefinite"/>
            <animate attributeName="opacity" from="0.6" to="0" dur="6s" begin={`${d}s`} repeatCount="indefinite"/>
          </circle>))}
        </g>}
        {/* landmarks */}
        {GEO.CORE_LM.map(lm=>{
          if (t<lm.yr) return null;
          const c=PC(lm.p); const hot=lens==="STAGE" && (lm.g==="music"||lm.g==="radio");
          return (<g key={lm.n} opacity={fadeIn(lm.yr,t,2)}>
            <Glyph g={lm.g} x={c[0]} y={c[1]} c={hot?"#7fd4c1":C.brass} s={0.85}/>
            <text x={c[0]+(lm.dx||6)} y={c[1]+(lm.dy||3)} textAnchor={lm.anchor||"start"} fontFamily={F.ui} fontSize={6.6} fill={hot?"#aef0e1":"#c9b988"} letterSpacing="0.1em">{lm.n}</text>
          </g>);
        })}
        <text x={8} y={14} fontFamily={F.ui} fontSize={9} letterSpacing="0.26em" fill={C.brassDim}>THE CORE</text>
        <text x={8} y={25} fontFamily={F.ui} fontSize={6.6} letterSpacing="0.16em" fill={C.faint}>DOWNTOWN & THE FIRST WARDS · GRID ILLUSTRATIVE</text>
        <text x={IW-8} y={IH-8} textAnchor="end" fontFamily={F.ui} fontSize={6.6} fill={C.faint} letterSpacing="0.12em">≈ 12 KM ACROSS</text>
      </g>
      <rect x={0.5} y={0.5} width={IW-1} height={IH-1} fill="none" stroke={C.line}/>
    </svg>
  );
}

// ============================== APP ========================================
const LENSES=["ALL","GROWTH","ARTERIES","PEOPLES","STAGE"];
const LENS_LABEL={ALL:"ALL", GROWTH:"GROWTH", ARTERIES:"ARTERIES", PEOPLES:"PEOPLES", STAGE:"STAGE & STAY"};
const FLY=[
  {n:"THE BLUFF", lon:-86.7775, lat:36.1622, k:58},
  {n:"EDGEFIELD", lon:-86.7595, lat:36.1715, k:50},
  {n:"MUSIC ROW", lon:-86.7920, lat:36.1510, k:55},
  {n:"JEFFERSON ST", lon:-86.8060, lat:36.1672, k:42},
];

export default function MakingOfMusicCity(){
  const [t,setT]=useState(1779);
  const [playing,setPlaying]=useState(true);
  const [speed,setSpeed]=useState(1);
  const [lens,setLens]=useState("ALL");
  const [flashEv,setFlashEv]=useState(null);
  const [geo,setGeo]=useState(null);
  const [view,setView]=useState({x:0,y:0,k:1});
  const [dotMode,setDotMode]=useState("ERA");
  const canvasRef=useRef(null);
  const mapRef=useRef(null);
  const prevT=useRef(1779);
  const drag=useRef(null);

  // ---- zoom & pan ----
  const clampView=v=>{
    const k=Math.min(KMAX,Math.max(KMIN,v.k));
    return {k, x:Math.min(0,Math.max(W-W*k,v.x)), y:Math.min(0,Math.max(H-H*k,v.y))};
  };
  const zoomAt=(sx,sy,f)=>setView(v=>{
    const k=Math.min(KMAX,Math.max(KMIN,v.k*f));
    const r=k/v.k;
    return clampView({k, x:sx-(sx-v.x)*r, y:sy-(sy-v.y)*r});
  });
  const flyTo=(lon,lat,k)=>{ const p=P([lon,lat]); setView(clampView({k, x:W/2-p[0]*k, y:H/2-p[1]*k})); };
  useEffect(()=>{
    const el=mapRef.current; if (!el) return;
    const onWheel=e=>{
      e.preventDefault();
      const r=el.getBoundingClientRect();
      zoomAt(e.clientX-r.left, e.clientY-r.top, Math.exp(-e.deltaY*0.0028));
    };
    el.addEventListener("wheel",onWheel,{passive:false});
    return ()=>el.removeEventListener("wheel",onWheel);
  },[]);
  const onPointerDown=e=>{
    if (e.target.closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={sx:e.clientX, sy:e.clientY, vx:view.x, vy:view.y};
  };
  const onPointerMove=e=>{
    if (!drag.current) return;
    const {sx,sy,vx,vy}=drag.current;
    setView(v=>clampView({k:v.k, x:vx+(e.clientX-sx), y:vy+(e.clientY-sy)}));
  };
  const onPointerUp=()=>{ drag.current=null; };
  const onDblClick=e=>{ const r=mapRef.current.getBoundingClientRect(); zoomAt(e.clientX-r.left, e.clientY-r.top, e.shiftKey? 1/2.2 : 2.2); };

  // ---- fetch counties (us-atlas / Census) ----
  useEffect(()=>{
    let dead=false;
    (async()=>{
      for (const url of ["https://cdn.jsdelivr.net/npm/us-atlas@3/counties-10m.json","https://unpkg.com/us-atlas@3/counties-10m.json"]){
        try{
          const r=await fetch(url); if(!r.ok) continue;
          const topo=await r.json(); if (dead) return;
          const counties=decodeTopo(topo,"counties").filter(f=>{const id=String(f.id); return id.startsWith("47")||id.startsWith("21");});
          const states=decodeTopo(topo,"states").filter(f=>["47","21"].includes(String(f.id)));
          const centroids=counties.filter(f=>GEO.FIPS_NAMES[String(f.id)]).map(f=>{
            const c=geoPath.centroid(f);
            return {id:String(f.id), name:GEO.FIPS_NAMES[String(f.id)], x:c[0], y:c[1]+3};
          });
          setGeo({counties,states,centroids});
          return;
        }catch(e){}
      }
      if (!dead) setGeo({counties:[],states:[],centroids:[],failed:true});
    })();
    return ()=>{dead=true;};
  },[]);

  // ---- play loop ----
  useEffect(()=>{
    if (!playing) return;
    let raf, last=performance.now();
    const tick=(now)=>{
      const dt=(now-last)/1000; last=now;
      setT(v=>{
        const nv=v+dt*6*speed;
        if (nv>=T1){ setPlaying(false); return T1; }
        return nv;
      });
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf);
  },[playing,speed]);

  // ---- event-crossing flash ----
  useEffect(()=>{
    const p=prevT.current;
    if (t>p){
      const crossed=GEO.EVENTS.filter(e=>e.yr>p && e.yr<=t);
      if (crossed.length) setFlashEv(crossed[crossed.length-1]);
    }
    prevT.current=t;
  },[t]);

  // ---- canvas: parcel fabric + settlement dots ----
  useEffect(()=>{
    const cv=canvasRef.current; if (!cv) return;
    const dpr=window.devicePixelRatio||1;
    if (cv.width!==W*dpr){ cv.width=W*dpr; cv.height=H*dpr; }
    const ctx=cv.getContext("2d");
    const {x,y,k}=view;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H);

    // parcel fabric (deep zoom)
    if (k>=14){
      const pa=Math.min(0.95,(k-14)/12);
      const vx0=(-x)/k, vy0=(-y)/k, vx1=(W-x)/k, vy1=(H-y)/k;
      for (const st of PLOTFIELD){
        if (st.bx1<vx0 || st.bx0>vx1 || st.by1<vy0 || st.by0>vy1) continue;
        ctx.setTransform(dpr*k,0,0,dpr*k,dpr*x,dpr*y);
        ctx.translate(st.ax,st.ay); ctx.rotate(st.ang);
        ctx.globalAlpha=pa;
        let cur="";
        for (const p of st.parcels){
          if (p.yr>t) break;
          if (p.gone && t>=p.gone) continue;
          const col=eraColorFor(p.yr);
          if (col!==cur){ ctx.fillStyle=col; cur=col; }
          ctx.fillRect(p.x,p.y0,p.w,p.h);
        }
        let i=0;
        for (const p of st.parcels){
          if (p.yr>t) break;
          if (p.gone && t>=p.gone){
            if (t<p.gone+2.5){
              ctx.fillStyle="#ff5246"; ctx.globalAlpha=pa*(1-(t-p.gone)/2.5);
              ctx.fillRect(p.x,p.y0,p.w,p.h);
              ctx.globalAlpha=pa;
            } else if (p.re && t>=p.re && i%3===0){
              ctx.fillStyle="#44557a";
              ctx.fillRect(p.x-p.w*0.7, p.y0 - (p.y0<0? p.h*0.25 : 0), p.w*2.4, p.h*1.25);
            }
          }
          i++;
        }
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }

    // settlement dots
    ctx.setTransform(dpr*k,0,0,dpr*k,dpr*x,dpr*y);
    const n=dotCount(t);
    const peoples = lens==="PEOPLES" || dotMode==="GROUPS";
    const baseAlpha = peoples?0.92 : lens==="GROWTH"?0.95 : lens==="ALL"?0.82 : 0.18;
    const baseSize = peoples?2.1 : lens==="GROWTH"?2.0 : 1.7;
    const size=(k>=14? baseSize*0.8 : baseSize)/k;
    ctx.globalAlpha=baseAlpha;
    if (peoples){
      for (let gI=0; gI<6; gI++){
        ctx.fillStyle=GCOL[gI];
        for (let i=0;i<n;i++){
          const d=DOTFIELD.dots[i];
          if (d.g!==gI) continue;
          ctx.fillRect(d.x-size/2, d.y-size/2, size, size);
        }
      }
    } else {
      const bands=[[1865,"#e9d8a6"],[1925,"#dfae66"],[1963,"#d97f3e"],[2000,"#cf4a3a"],[9999,"#ff5a52"]];
      let i=0;
      for (const [cut,col] of bands){
        ctx.fillStyle=col;
        while (i<n && DOTFIELD.years[i]<cut){
          const d=DOTFIELD.dots[i];
          ctx.fillRect(d.x-size/2, d.y-size/2, size, size);
          i++;
        }
      }
    }
    ctx.globalAlpha=1;
    ctx.fillStyle="#ffffff";
    const pz=2.8/k;
    for (let j=n-1;j>=0;j--){
      if (DOTFIELD.years[j] < t-1.4) break;
      const d=DOTFIELD.dots[j];
      ctx.fillRect(d.x-pz/2, d.y-pz/2, pz, pz);
    }
  },[t,lens,geo,view,dotMode]);

  const onJump=(yr)=>{ setPlaying(false); setT(yr+0.01); const ev=GEO.EVENTS.find(e=>e.yr===yr); if (ev) setFlashEv(ev); };
  const era=eraOf(t);
  const yearInt=Math.min(2026,Math.floor(t));
  const TXW=1274;
  const X=yr=>(yr-T0)/(T1-T0)*TXW;
  const zBtn={fontFamily:F.ui,fontSize:13,width:24,height:24,lineHeight:"22px",padding:0,cursor:"pointer",background:"#0b0f1ad8",color:C.brass,border:`1px solid ${C.line}`};

  return (
    <div style={{minHeight:"100vh",background:C.bg,color:C.ink,padding:"18px 0 30px",fontFamily:F.body}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Oswald:wght@300;400;500;600&family=Spectral:ital,wght@0,400;0,500;1,400;1,500&display=swap');
        .pulse{animation:pulseA 1.1s ease-in-out infinite;}
        @keyframes pulseA{0%,100%{opacity:1}50%{opacity:0.35}}
        .flow{animation:flowA 1.6s linear infinite;}
        @keyframes flowA{to{stroke-dashoffset:-22;}}
        .feed::-webkit-scrollbar{width:5px}.feed::-webkit-scrollbar-thumb{background:#2a3856;border-radius:3px}.feed::-webkit-scrollbar-track{background:transparent}
        input[type=range].tl{-webkit-appearance:none;appearance:none;width:100%;height:22px;background:transparent;cursor:pointer;margin:0;}
        input[type=range].tl::-webkit-slider-runnable-track{height:6px;background:transparent;}
        input[type=range].tl::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:13px;height:22px;margin-top:-8px;background:#f1d9a0;border:1px solid #0b0f1a;box-shadow:0 0 0 1px #f1d9a0;clip-path:polygon(50% 0,100% 28%,100% 100%,0 100%,0 28%);}
        input[type=range].tl::-moz-range-thumb{width:13px;height:22px;background:#f1d9a0;border:1px solid #0b0f1a;border-radius:0;}
        input[type=range].tl::-moz-range-track{height:6px;background:transparent;}
        button:focus-visible{outline:2px solid #f1d9a0;outline-offset:2px;}
      `}</style>
      <div style={{maxWidth:1310,margin:"0 auto",padding:"0 18px"}}>

        {/* ======== HEADER ======== */}
        <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",borderBottom:`1px solid ${C.line}`,paddingBottom:12,marginBottom:14,flexWrap:"wrap",gap:10}}>
          <div>
            <Eyebrow>AN ATLAS OF ONE CITY'S INVENTION · PART OF THE CUMBERLAND SERIES</Eyebrow>
            <h1 style={{fontFamily:F.disp,fontWeight:900,fontSize:31,letterSpacing:"0.06em",margin:"4px 0 2px",color:C.brass,lineHeight:1.05}}>THE MAKING OF MUSIC CITY</h1>
            <div style={{fontFamily:F.ui,fontSize:11,letterSpacing:"0.3em",color:C.dim}}>NASHVILLE & THE CUMBERLAND COUNTRY · 1779–2026</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
            {LENSES.map(l=>(
              <button key={l} onClick={()=>setLens(l)} style={{fontFamily:F.ui,fontSize:10,letterSpacing:"0.16em",padding:"6px 11px",cursor:"pointer",
                background:lens===l?"#f1d9a0":"transparent",color:lens===l?"#0b0f1a":C.dim,border:`1px solid ${lens===l?C.brass:C.line}`,fontWeight:500}}>{LENS_LABEL[l]}</button>
            ))}
            <span style={{width:1,height:24,background:C.line,margin:"0 3px"}}/>
            <button onClick={()=>{ if (t>=T1) setT(1779); setPlaying(p=>!p); }} style={{fontFamily:F.ui,fontSize:11,letterSpacing:"0.14em",padding:"6px 14px",cursor:"pointer",background:playing?"#d64541":"transparent",color:playing?"#fff":C.brass,border:`1px solid ${playing?C.red:C.brass}`,fontWeight:500}}>
              {playing? "❚❚ PAUSE" : t>=T1? "↺ REPLAY" : "▶ PLAY"}
            </button>
            <button onClick={()=>setSpeed(s=>s===1?3:1)} style={{fontFamily:F.ui,fontSize:11,letterSpacing:"0.1em",padding:"6px 10px",cursor:"pointer",background:"transparent",color:speed===3?C.brass:C.dim,border:`1px solid ${C.line}`}}>{speed}×</button>
          </div>
        </div>

        {/* ======== MAP + RIGHT COLUMN ======== */}
        <div style={{display:"flex",gap:14}}>
          <div ref={mapRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onDoubleClick={onDblClick}
            style={{position:"relative",width:W,height:H,border:`1px solid ${C.line}`,background:C.bg,flex:"none",overflow:"hidden",touchAction:"none",cursor:view.k>1?"grab":"default"}}>
            <BackMap geo={geo} t={t} view={view}/>
            <canvas ref={canvasRef} style={{position:"absolute",inset:0,width:W,height:H,pointerEvents:"none"}}/>
            <FrontMap geo={geo} t={t} lens={lens} flashEv={flashEv} view={view}/>
            <Locator geo={geo} view={view}/>
            {!geo && <div style={{position:"absolute",top:10,right:12,fontFamily:F.ui,fontSize:8.5,letterSpacing:"0.2em",color:C.faint}}>LOADING COUNTY GEOMETRY · US CENSUS…</div>}
            {geo && geo.failed && <div style={{position:"absolute",top:10,right:12,fontFamily:F.ui,fontSize:8.5,letterSpacing:"0.2em",color:"#ff8c83"}}>COUNTY GEOMETRY UNAVAILABLE · SCHEMATIC BASE</div>}
            {/* zoom controls */}
            <div style={{position:"absolute",top:10,left:10,display:"flex",flexDirection:"column",gap:4}}>
              <button style={zBtn} onClick={()=>zoomAt(W/2,H/2,1.5)} aria-label="Zoom in">+</button>
              <button style={zBtn} onClick={()=>zoomAt(W/2,H/2,1/1.5)} aria-label="Zoom out">−</button>
              <button style={{...zBtn,fontSize:11}} onClick={()=>setView({x:0,y:0,k:1})} aria-label="Reset view">⟲</button>
              <div style={{fontFamily:F.ui,fontSize:7.5,color:C.faint,letterSpacing:"0.1em",textAlign:"center"}}>{view.k.toFixed(0)}×</div>
            </div>
            <div style={{position:"absolute",top:10,left:42,display:"flex",gap:4,alignItems:"center"}}>
              <span style={{fontFamily:F.ui,fontSize:7.5,letterSpacing:"0.16em",color:C.brass}}>DIVE:</span>
              {FLY.map(f=>(
                <button key={f.n} onClick={()=>flyTo(f.lon,f.lat,f.k)} style={{fontFamily:F.ui,fontSize:7.5,letterSpacing:"0.12em",padding:"4px 7px",cursor:"pointer",background:"#0b0f1ad8",color:C.dim,border:`1px solid ${C.line}`}}>{f.n}</button>
              ))}
            </div>
            {view.k<1.5 && <div className="pulse" style={{position:"absolute",bottom:64,left:"50%",transform:"translateX(-50%)",fontFamily:F.ui,fontSize:9,letterSpacing:"0.18em",color:"#f1d9a0",background:"#0b0f1ad8",border:"1px solid #2a3856",padding:"5px 12px",whiteSpace:"nowrap"}}>SCROLL / PINCH / DOUBLE-CLICK TO DIVE · STREETS AT 5× · PARCELS AT 15×</div>}
            {view.k>=5 && view.k<14 && <div style={{position:"absolute",top:42,left:42,fontFamily:F.ui,fontSize:7.5,letterSpacing:"0.14em",color:"#cdbf9b"}}>PLAT EMERGING · PARCEL FABRIC AT 15×</div>}
            {/* legend */}
            <div style={{position:"absolute",right:10,bottom:10,background:"#0b0f1ad8",border:`1px solid ${C.line}`,padding:"7px 10px",display:"flex",gap:10,alignItems:"center",maxWidth:560,flexWrap:"wrap"}}>
              {["ERA","GROUPS"].map(m=>{
                const on = m==="GROUPS" ? (lens==="PEOPLES"||dotMode==="GROUPS") : !(lens==="PEOPLES"||dotMode==="GROUPS");
                return <button key={m} onClick={()=>setDotMode(m)} disabled={lens==="PEOPLES"&&m==="ERA"}
                  style={{fontFamily:F.ui,fontSize:7.5,letterSpacing:"0.1em",padding:"3px 7px",cursor:"pointer",
                  background:on?"#f1d9a0":"transparent",color:on?"#0b0f1a":C.dim,border:`1px solid ${on?C.brass:C.line}`,
                  opacity:(lens==="PEOPLES"&&m==="ERA")?0.35:1}}>{m}</button>;
              })}
              {(lens==="PEOPLES"||dotMode==="GROUPS")
                ? GROUPS.map((gname,i)=>(
                    <span key={gname} style={{display:"flex",alignItems:"center",gap:4,fontFamily:F.ui,fontSize:7.5,letterSpacing:"0.1em",color:C.dim}}>
                      <span style={{width:7,height:7,background:GCOL[i],display:"inline-block"}}/>{gname}
                    </span>))
                : [["#e9d8a6","PRE-1865"],["#dfae66","1865–1925"],["#d97f3e","1925–63"],["#cf4a3a","1963–99"],["#ff5a52","2000→"]].map(([c,l])=>(
                    <span key={l} style={{display:"flex",alignItems:"center",gap:4,fontFamily:F.ui,fontSize:7.5,letterSpacing:"0.1em",color:C.dim}}>
                      <span style={{width:7,height:7,background:c,display:"inline-block"}}/>{l}
                    </span>))}
              <span style={{fontFamily:F.ui,fontSize:7.5,letterSpacing:"0.1em",color:C.faint}}>
                {(lens==="PEOPLES"||dotMode==="GROUPS")? "GROUP MIX MODELED FROM CENSUS-ERA SHARES" : "1 DOT ≈ SETTLED CLUSTER (ILLUSTRATIVE)"}
              </span>
            </div>
          </div>

          <div style={{width:IW+8,flex:"none",display:"flex",flexDirection:"column",gap:12}}>
            <CoreInset t={t} lens={lens}/>
            <div style={{background:C.panel,border:`1px solid ${C.line}`,padding:"11px 12px"}}>
              <EraPanel t={t}/>
            </div>
            <div style={{background:C.panel,border:`1px solid ${C.line}`,padding:"11px 12px",flex:1,minHeight:0}}>
              <EventFeed t={t} onJump={onJump}/>
            </div>
          </div>
        </div>

        {/* ======== TIMELINE ======== */}
        <div style={{marginTop:14,border:`1px solid ${C.line}`,background:C.panel,padding:"12px 14px 8px"}}>
          <div style={{display:"flex",alignItems:"center",gap:16}}>
            <div style={{flex:"none",width:128}}>
              <div style={{fontFamily:F.disp,fontWeight:900,fontSize:34,color:C.brass,lineHeight:1,fontVariantNumeric:"tabular-nums"}}>{yearInt}</div>
              <div style={{fontFamily:F.ui,fontSize:8.5,letterSpacing:"0.18em",color:era.c,marginTop:2}}>{era.n}</div>
            </div>
            <div style={{flex:1,position:"relative"}}>
              <div style={{position:"absolute",left:0,right:0,top:8,height:6,display:"flex",borderRadius:1,overflow:"hidden"}}>
                {GEO.ERAS.map(e=>(<div key={e.n} title={e.n} style={{width:`${(e.b-e.a)/(T1-T0)*100}%`,background:e.c,opacity:0.5}}/>))}
              </div>
              <input className="tl" type="range" min={T0} max={T1} step={0.25} value={Math.min(t,T1)}
                onChange={ev=>{ setPlaying(false); setT(parseFloat(ev.target.value)); }} aria-label="Year"/>
              <svg width="100%" height={30} viewBox={`0 0 ${TXW} 30`} preserveAspectRatio="none" style={{display:"block"}}>
                {[1800,1825,1850,1875,1900,1925,1950,1975,2000,2025].map(yr=>(
                  <g key={yr}><line x1={X(yr)} y1={0} x2={X(yr)} y2={5} stroke={C.faint}/><text x={X(yr)} y={15} textAnchor="middle" fontSize={8} fill={C.faint} fontFamily={F.ui}>{yr}</text></g>
                ))}
                {GEO.EVENTS.map((e,i)=>{
                  const x=X(e.yr); const col=C.cat[e.cat]; const past=e.yr<=t;
                  return <path key={i} d={`M${x},19 l4.4,5 -4.4,5 -4.4,-5 Z`} fill={past?col:"#202b46"} stroke={past?col:C.faint} strokeWidth={0.8}
                    style={{cursor:"pointer"}} onClick={()=>onJump(e.yr)}><title>{`${e.yr} · ${e.t}`}</title></path>;
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* ======== BOTTOM ROW ======== */}
        <div style={{display:"flex",gap:14,marginTop:14}}>
          <div style={{background:C.panel,border:`1px solid ${C.line}`,padding:"11px 12px",flex:"none",width:556}}>
            <PopChart t={t} width={530}/>
          </div>
          <div style={{background:C.panel,border:`1px solid ${C.line}`,padding:"11px 12px",flex:"none",width:318}}>
            <Composition t={t} width={292}/>
          </div>
          <div style={{background:C.panel,border:`1px solid ${C.line}`,padding:"11px 12px",flex:1,display:"flex",gap:14}}>
            <div style={{flex:1,display:"flex",flexDirection:"column",gap:10}}>
              <Counters t={t}/>
              <div>
                <Eyebrow color={C.faint}>STRUCTURE CLUSTERS RENDERED</Eyebrow>
                <div style={{fontFamily:F.ui,fontWeight:600,fontSize:18,color:C.ink,letterSpacing:"0.05em",fontVariantNumeric:"tabular-nums"}}>{fmt(dotCount(t))}</div>
              </div>
            </div>
            <div style={{flex:"none",display:"flex",flexDirection:"column",gap:8}}>
              <GrowthGauge t={t}/>
              <VisitorSpark t={t} lens={lens}/>
            </div>
          </div>
        </div>

        {/* ======== FOOTER ======== */}
        <div style={{marginTop:14,borderTop:`1px solid ${C.line}`,paddingTop:10,display:"flex",gap:26,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:380}}>
            <Eyebrow color="#9db58f">SOURCED</Eyebrow>
            <div style={{fontFamily:F.body,fontSize:10.5,lineHeight:1.55,color:C.dim,marginTop:3}}>
              Decennial census populations (city, Davidson Co., MSA as then defined; 2025 estimates); event dates and figures — Cumberland Compact 1780, capital 1843, fall of the city Feb 25 1862, WSM Oct 5 1925 & Barn Dance Nov 28 1925, “Music City U.S.A.” (David Cobb, 1950), Metro charter vote Jun 28 1962 / effective Apr 1 1963 (533 sq mi), I-40 displacement (≈1,400–1,500 people; 600+ homes; ≈80% of Black businesses), 2010 flood crest 51.86 ft, NYT “It City” Jan 8 2013, NCVC visitor counts 2019–2025, county boundaries (US Census / us-atlas), the 1904 numbered-avenue renaming, demolition dates of Hell's Half Acre (1950–58) and Black Bottom (1950s).
            </div>
          </div>
          <div style={{flex:1,minWidth:380}}>
            <Eyebrow color="#c98a8a">ILLUSTRATIVE / MODELED</Eyebrow>
            <div style={{fontFamily:F.body,fontSize:10.5,lineHeight:1.55,color:C.dim,marginTop:3}}>
              Dot placement & timing (procedural, density tied to census anchors); settlement-group dot coloring in PEOPLES (modeled from census-era shares — individual dots are not records); the zoomed street plat (real street names & bearings, schematic alignments; Spring→Church 1873 and Cedar→Charlotte c.1907 approximate); the parcel fabric (Sanborn-style procedural plots — counts and exact footprints invented, demolitions on real dates); road, rail, streetcar and river alignments (schematic traces); generalized neighborhood boundaries; visitor estimates between anchors (hollow points). City line ends 1963 at consolidation; region line begins 1990.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
