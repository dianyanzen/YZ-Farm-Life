// Shared display-space math. Gameplay and persisted coordinates stay canonical.
/** @typedef {{x:number,y:number}} Point */
/** @typedef {{width:number,height:number}} Size */
/** @typedef {{width:number,height:number,tile:number}} Grid */
/** @typedef {{left:number,top:number,width:number,height:number}} Bounds */
/** @param {Grid} grid @param {Size} view @param {Point} camera @param {Point|null} roomCenter */
export function cameraOrigin(grid, view, camera, roomCenter = null) {
  if (roomCenter) return {x:roomCenter.x-view.width/2,y:roomCenter.y-view.height/2};
  /** @param {number} cells @param {number} pixels @param {number} position */
  const axis = (cells,pixels,position) => {
    const extent=cells*grid.tile;
    if (pixels>extent) return Math.round((extent-pixels)/2);
    return Math.round(Math.min(extent-pixels,Math.max(0,(position+.5)*grid.tile-pixels/2)));
  };
  return {x:axis(grid.width,view.width,camera.x),y:axis(grid.height,view.height,camera.y)};
}
/** @param {Bounds} bounds @param {Point} client @param {Size|null} contained */
export function screenFraction(bounds, client, contained = null) {
  if (![bounds.left,bounds.top,bounds.width,bounds.height,client.x,client.y].every(Number.isFinite)||bounds.width<=0||bounds.height<=0) return null;
  let {width,height}=bounds;
  if (contained) {
    if (![contained.width,contained.height].every(Number.isFinite)||contained.width<=0||contained.height<=0) return null;
    const scale=Math.min(width/contained.width,height/contained.height);
    width=contained.width*scale;height=contained.height*scale;
  }
  const x=(client.x-bounds.left-(bounds.width-width)/2)/width;
  const y=(client.y-bounds.top-(bounds.height-height)/2)/height;
  return x>=0&&x<1&&y>=0&&y<1?{x,y}:null;
}
/** @param {Grid} grid @param {Point} world */
export function pickWorldTile(grid, world) {
  if (![grid.width,grid.height,grid.tile,world.x,world.y].every(Number.isFinite)||grid.tile<=0||grid.width<=0||grid.height<=0) return null;
  const x=Math.floor(world.x/grid.tile),y=Math.floor(world.y/grid.tile);
  return x>=0&&x<grid.width&&y>=0&&y<grid.height?{x,y,world:{x:world.x,y:world.y}}:null;
}
/** @param {Grid} grid @param {Size} view @param {Point} origin @param {Point} fraction */
export function pickCanvasTile(grid,view,origin,fraction) {
  return pickWorldTile(grid,{x:origin.x+fraction.x*view.width,y:origin.y+fraction.y*view.height});
}
