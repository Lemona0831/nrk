(function(name,data){
 if(typeof onTileMapLoaded === 'undefined') {
  if(typeof TileMaps === 'undefined') TileMaps = {};
  TileMaps[name] = data;
 } else {
  onTileMapLoaded(name,data);
 }
 if(typeof module === 'object' && module && module.exports) {
  module.exports = data;
 }})("camp",
{ "compressionlevel":-1,
 "height":46,
 "infinite":false,
 "layers":[
        {
         "id":1,
         "image":"guide\/camp.png",
         "locked":true,
         "name":"\ubc30\uacbd(\ubcf4\uae30\uc6a9)",
         "opacity":1,
         "type":"imagelayer",
         "visible":true,
         "x":0,
         "y":0
        }, 
        {
         "color":"#7df3ff",
         "draworder":"topdown",
         "id":2,
         "name":"platforms",
         "objects":[],
         "opacity":1,
         "type":"objectgroup",
         "visible":true,
         "x":0,
         "y":0
        }, 
        {
         "color":"#ffc23d",
         "draworder":"topdown",
         "id":3,
         "name":"foes",
         "objects":[],
         "opacity":1,
         "type":"objectgroup",
         "visible":true,
         "x":0,
         "y":0
        }],
 "nextlayerid":4,
 "nextobjectid":1,
 "orientation":"orthogonal",
 "renderorder":"right-down",
 "tiledversion":"1.8.2",
 "tileheight":10,
 "tilesets":[],
 "tilewidth":10,
 "type":"map",
 "version":"1.8",
 "width":72
});