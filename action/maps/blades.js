(function(name,data){
 if(typeof onTileMapLoaded === 'undefined') {
  if(typeof TileMaps === 'undefined') TileMaps = {};
  TileMaps[name] = data;
 } else {
  onTileMapLoaded(name,data);
 }
 if(typeof module === 'object' && module && module.exports) {
  module.exports = data;
 }})("blades",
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
   "objects": [
    {
     "height": 0,
     "id": 1,
     "name": "fallen",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 1
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 560,
     "y": 400
    }
   ],
   "opacity": 1,
   "type": "objectgroup",
   "visible": true,
   "x": 0,
   "y": 0
  }
 ],
 "nextlayerid": 4,
 "nextobjectid": 2,
 "orientation": "orthogonal",
 "renderorder": "right-down",
 "tiledversion": "1.8.2",
 "tileheight": 10,
 "tilesets": [],
 "tilewidth": 10,
 "type": "map",
 "version": "1.8",
 "width": 82
});