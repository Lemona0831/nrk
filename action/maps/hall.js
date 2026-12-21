(function(name,data){
 if(typeof onTileMapLoaded === 'undefined') {
  if(typeof TileMaps === 'undefined') TileMaps = {};
  TileMaps[name] = data;
 } else {
  onTileMapLoaded(name,data);
 }
 if(typeof module === 'object' && module && module.exports) {
  module.exports = data;
 }})("hall",
{
 "compressionlevel": -1,
 "height": 46,
 "infinite": false,
 "layers": [
  {
   "id": 1,
   "image": "guide/hall.png",
   "locked": true,
   "name": "배경(보기용)",
   "opacity": 1,
   "type": "imagelayer",
   "visible": true,
   "x": 0,
   "y": 0
  },
  {
   "color": "#7df3ff",
   "draworder": "topdown",
   "id": 2,
   "name": "platforms",
   "objects": [
    {
     "height": 9,
     "id": 1,
     "name": "발판 1",
     "rotation": 0,
     "type": "platform",
     "visible": true,
     "width": 90,
     "x": 250,
     "y": 344
    },
    {
     "height": 9,
     "id": 2,
     "name": "발판 2",
     "rotation": 0,
     "type": "platform",
     "visible": true,
     "width": 100,
     "x": 520,
     "y": 336
    }
   ],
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
     "id": 8,
     "name": "zealot",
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
     "x": 602,
     "y": 400
    },
    {
     "height": 0,
     "id": 9,
     "name": "zealot",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 2
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 602,
     "y": 400
    },
    {
     "height": 0,
     "id": 10,
     "name": "zealot",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 2
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 284,
     "y": 400
    },
    {
     "height": 0,
     "id": 11,
     "name": "hound",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 3
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 499,
     "y": 400
    },
    {
     "height": 0,
     "id": 12,
     "name": "zealot",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 3
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 181,
     "y": 400
    },
    {
     "height": 0,
     "id": 13,
     "name": "hound",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 3
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 654,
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
 "nextobjectid": 14,
 "orientation": "orthogonal",
 "renderorder": "right-down",
 "tiledversion": "1.8.2",
 "tileheight": 10,
 "tilesets": [],
 "tilewidth": 10,
 "type": "map",
 "version": "1.8",
 "width": 86
});