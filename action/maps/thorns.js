(function(name,data){
 if(typeof onTileMapLoaded === 'undefined') {
  if(typeof TileMaps === 'undefined') TileMaps = {};
  TileMaps[name] = data;
 } else {
  onTileMapLoaded(name,data);
 }
 if(typeof module === 'object' && module && module.exports) {
  module.exports = data;
 }})("thorns",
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
     "width": 120,
     "x": 140,
     "y": 336
    },
    {
     "height": 9,
     "id": 2,
     "name": "발판 2",
     "rotation": 0,
     "type": "platform",
     "visible": true,
     "width": 140,
     "x": 420,
     "y": 336
    },
    {
     "height": 9,
     "id": 3,
     "name": "발판 3",
     "rotation": 0,
     "type": "platform",
     "visible": true,
     "width": 120,
     "x": 720,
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
     "id": 4,
     "name": "hound",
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
     "x": 600,
     "y": 400
    },
    {
     "height": 0,
     "id": 5,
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
     "x": 340,
     "y": 400
    },
    {
     "height": 0,
     "id": 6,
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
     "x": 780,
     "y": 400
    },
    {
     "height": 0,
     "id": 7,
     "name": "gargoyle",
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
     "x": 420,
     "y": 400
    },
    {
     "height": 0,
     "id": 8,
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
     "x": 600,
     "y": 400
    },
    {
     "height": 0,
     "id": 9,
     "name": "hands",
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
     "id": 10,
     "name": "hands",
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
     "x": 300,
     "y": 400
    },
    {
     "height": 0,
     "id": 11,
     "name": "priest",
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
     "x": 840,
     "y": 400
    },
    {
     "height": 0,
     "id": 12,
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
     "x": 820,
     "y": 400
    },
    {
     "height": 0,
     "id": 13,
     "name": "shield",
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
     "x": 560,
     "y": 400
    },
    {
     "height": 0,
     "id": 14,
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
     "x": 300,
     "y": 400
    },
    {
     "height": 0,
     "id": 15,
     "name": "hands",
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
     "x": 680,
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
 "nextobjectid": 16,
 "orientation": "orthogonal",
 "renderorder": "right-down",
 "tiledversion": "1.8.2",
 "tileheight": 10,
 "tilesets": [],
 "tilewidth": 10,
 "type": "map",
 "version": "1.8",
 "width": 98
});