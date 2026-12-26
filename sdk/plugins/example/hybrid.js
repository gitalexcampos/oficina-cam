function run({input}){
 if(!wasm.hasFunction('board.trace'))throw Error();
 return wasm.call('board.trace',input);
}
