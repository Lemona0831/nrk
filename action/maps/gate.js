(function(name,data){
 if(typeof onTileMapLoaded === 'undefined') {
  if(typeof TileMaps === 'undefined') TileMaps = {};
  TileMaps[name] = data;
 } else {
  onTileMapLoaded(name,data);
 }
 if(typeof module === 'object' && module && module.exports) {
  module.exports = data;
 }})("gate",
{
 "compressionlevel": -1,
 "height": 46,
 "infinite": false,
 "layers": [
  {
   "color": "#7df3ff",
   "draworder": "topdown",
   "id": 2,
   "name": "platforms",
   "objects": [],
   "opacity": 1,
   "type": "objectgroup",
   "visible": true,
   "x": 0,
   "y": 0
  },
  {
   "color": "#ffc23d",
   "draworder": "topdown",
   "id": 3,
   "name": "foes",
   "objects": [],
   "opacity": 1,
   "type": "objectgroup",
   "visible": true,
   "x": 0,
   "y": 0
  },
  {
   "color": "#a7a5c4",
   "draworder": "topdown",
   "id": 4,
   "name": "solids",
   "objects": [
    {
     "height": 28,
     "id": 1,
     "name": "돌무더기 1",
     "rotation": 0,
     "type": "solid",
     "visible": true,
     "width": 34,
     "x": 290,
     "y": 372
    },
    {
     "height": 56,
     "id": 2,
     "name": "돌무더기 2",
     "rotation": 0,
     "type": "solid",
     "visible": true,
     "width": 40,
     "x": 432,
     "y": 344
    }
   ],
   "opacity": 1,
   "type": "objectgroup",
   "visible": true,
   "x": 0,
   "y": 0
  }
 ],
 "nextlayerid": 5,
 "nextobjectid": 3,
 "orientation": "orthogonal",
 "renderorder": "right-down",
 "tiledversion": "1.8.2",
 "tileheight": 10,
 "tilesets": [],
 "tilewidth": 10,
 "type": "map",
 "version": "1.8",
 "width": 170
});