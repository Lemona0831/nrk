(function(name,data){
 if(typeof onTileMapLoaded === 'undefined') {
  if(typeof TileMaps === 'undefined') TileMaps = {};
  TileMaps[name] = data;
 } else {
  onTileMapLoaded(name,data);
 }
 if(typeof module === 'object' && module && module.exports) {
  module.exports = data;
 }})("foundry",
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
   "objects": [
    {
     "height": 9,
     "id": 1,
     "name": "발판 1",
     "rotation": 0,
     "type": "platform",
     "visible": true,
     "width": 100,
     "x": 150,
     "y": 336
    },
    {
     "height": 9,
     "id": 2,
     "name": "발판 2",
     "rotation": 0,
     "type": "platform",
     "visible": true,
     "width": 90,
     "x": 390,
     "y": 340
    },
    {
     "height": 9,
     "id": 3,
     "name": "발판 3",
     "rotation": 0,
     "type": "platform",
     "visible": true,
     "width": 150,
     "x": 545,
     "y": 300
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
     "id": 13,
     "name": "lancer",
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
     "x": 620,
     "y": 400
    },
    {
     "height": 0,
     "id": 14,
     "name": "censer",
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
     "x": 760,
     "y": 400
    },
    {
     "height": 0,
     "id": 15,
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
     "x": 480,
     "y": 400
    },
    {
     "height": 0,
     "id": 16,
     "name": "gargoyle",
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
     "x": 500,
     "y": 400
    },
    {
     "height": 0,
     "id": 17,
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
     "x": 280,
     "y": 400
    },
    {
     "height": 0,
     "id": 18,
     "name": "lancer",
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
     "x": 760,
     "y": 400
    },
    {
     "height": 0,
     "id": 19,
     "name": "censer",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 4
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 240,
     "y": 400
    },
    {
     "height": 0,
     "id": 20,
     "name": "lancer",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 4
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 760,
     "y": 400
    },
    {
     "height": 0,
     "id": 21,
     "name": "gargoyle",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 4
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 600,
     "y": 400
    },
    {
     "height": 0,
     "id": 22,
     "name": "shield",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 5
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 500,
     "y": 400
    },
    {
     "height": 0,
     "id": 23,
     "name": "shield",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 5
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 780,
     "y": 400
    },
    {
     "height": 0,
     "id": 24,
     "name": "censer",
     "point": true,
     "properties": [
      {
       "name": "wave",
       "type": "int",
       "value": 5
      }
     ],
     "rotation": 0,
     "type": "foe",
     "visible": true,
     "width": 0,
     "x": 860,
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
 "nextobjectid": 25,
 "orientation": "orthogonal",
 "renderorder": "right-down",
 "tiledversion": "1.8.2",
 "tileheight": 10,
 "tilesets": [],
 "tilewidth": 10,
 "type": "map",
 "version": "1.8",
 "width": 96
});