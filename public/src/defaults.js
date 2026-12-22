const silkDefaults={length:65,count:72,spread:55,flex:70,tip:35,core:'#c8f7ff',width:48,twist:50,density:65,cloud:70};
let morph={...silkDefaults},detail=false,magnify=0,spin=0,dragging=false,spinRate=0;
const cursor={value:new THREE.Vector2(9,9)};
addEventListener('pointermove',e=>cursor.value.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight));
