/** Shared tool transfers. Callers enforce access to the warehouse rack. */
/** @typedef {Pick<import("./model").GameState, "carriedTools"|"storedTools"|"equippedTool"|"bagTier">} ToolInventory */
const BAG_CAPACITIES = /** @type {const} */ ([0,3,5,8,12]);

/**
 * @param {ToolInventory} s
 * @param {import("./model").ToolId} tool
 * @param {"store"|"take"} direction
 * @param {string} label
 * @returns {{inventory: ToolInventory, message: string}}
 */
function moveWarehouseTool(s, tool, direction, label) {
  if(direction==="store"){
    if(!s.carriedTools.includes(tool)) return {inventory:s,message:"Alat tidak berada dalam tas."};
    const carrying=s.carriedTools.filter(id=>id!==tool);
    return {inventory:{bagTier:s.bagTier,carriedTools:carrying,storedTools:[...s.storedTools,tool],
      equippedTool:s.equippedTool===tool ? (carrying[0]??null) : s.equippedTool},
      message:label+" disimpan di gudang."};
  }
  if(!s.storedTools.includes(tool)) return {inventory:s,message:"Alat belum tersedia di gudang."};
  if(s.carriedTools.length>=BAG_CAPACITIES[s.bagTier]) return {inventory:s,message:"Tas penuh. Simpan alat atau upgrade tas."};
  return {inventory:{bagTier:s.bagTier,carriedTools:[...s.carriedTools,tool],storedTools:s.storedTools.filter(id=>id!==tool),
    equippedTool:s.equippedTool??tool},message:label+" dimasukkan ke tas."};
}
module.exports={BAG_CAPACITIES,moveWarehouseTool};
