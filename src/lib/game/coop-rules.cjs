/** Shared coop rules. Callers verify access and own persistence. */
/** @typedef {import("./model").PoultryStock} PoultryStock */
const POULTRY_LIMIT = 9999;

/** @param {Readonly<PoultryStock>} stock @param {number} day */
function feedChicken(stock, day) {
  if (stock.fedDay === day) return {stock, message: "Ayam sudah makan. Cek sarangnya besok pagi."};
  if (!stock.feed) return {stock, message: "Pakan habis. Iyan menjualnya di Pasar Warga."};
  if (stock.nest >= POULTRY_LIMIT) return {stock, message: "Ambil telur dari sarang dulu."};
  const quest = stock.quest === "feed" ? /** @type {const} */ ("wait") : stock.quest;
  return {
    stock: {...stock, feed: stock.feed - 1, fedDay: day, ...(quest ? {quest} : {})},
    message: "Pakan sudah ditaruh. Besok pagi, cek sarangnya.",
  };
}

/** @param {Readonly<PoultryStock>} stock */
function collectEggs(stock) {
  if (!stock.nest) return {stock, message: "Belum ada telur di sarang."};
  const collected = Math.min(stock.nest, POULTRY_LIMIT - stock.eggs);
  if (!collected) return {stock, message: "Tas telurmu sudah penuh."};
  const quest = stock.quest === "collect" ? /** @type {const} */ ("sell") : stock.quest;
  return {
    stock: {...stock, eggs: stock.eggs + collected, nest: stock.nest - collected, ...(quest ? {quest} : {})},
    message: `Kamu mengambil ${collected} telur.`,
  };
}

/** @param {Readonly<PoultryStock>} stock @param {number} day */
function advanceCoopDay(stock, day) {
  if (stock.fedDay !== day) return stock;
  const quest = stock.quest === "wait" && stock.nest < POULTRY_LIMIT
    ? /** @type {const} */ ("collect") : stock.quest;
  return {...stock, nest: Math.min(POULTRY_LIMIT, stock.nest + 1), ...(quest ? {quest} : {})};
}
module.exports = {POULTRY_LIMIT, feedChicken, collectEggs, advanceCoopDay};
