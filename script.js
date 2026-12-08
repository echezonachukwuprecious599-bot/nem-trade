"use strict";
/* =====================================================================
   NEM_TRADE — DAILY SETTINGS — EDIT ONLY THIS BLOCK
   ---------------------------------------------------------------------
   Public settings only: the rates and fees customers are allowed
   to see. Every morning, update nemBuy / nemSell for the day and
   coinUsdPrice if a coin price has moved a lot. Save the file —
   the rates strip and the calculator update by themselves.

   Rates are Naira per $1 of coin value, the same for every coin.
   8 Dec 2026 evening: nemBuy 1503, nemSell 1436.
   Coin dollar prices: BTC 47500, ETH 1450, SOL 59.50, USDT 1.
   ===================================================================== */
const CONFIG = {
  // Both numbers are HERS (confirmed 8 Dec 2026). Never use any other number.
  whatsappLines: [
    { label: "Line 1", intl: "2347051470602", display: "07051470602" },
    { label: "Line 2", intl: "2347072815360", display: "07072815360" }
  ],
  minimumUsd: 10,          // Minimum trade: $10
  orderEmailEndpoint: "https://formsubmit.co/ajax/echezonachukwuprecious599@gmail.com",

  coins: {
    USDT: {
      name: "Tether (USDT)",
      coinUsdPrice: 1,
      nemBuy: 1503,
      nemSell: 1436,
      networks: { "TRC20": 1500, "BEP20": 500, "ERC20": 7500, "Solana": 300 } // network fee in Naira
    },
    BTC: {
      name: "Bitcoin (BTC)",
      coinUsdPrice: 47500,
      nemBuy: 1503,
      nemSell: 1436,
      networks: { "Bitcoin": 4500 }
    },
    ETH: {
      name: "Ethereum (ETH)",
      coinUsdPrice: 1450,
      nemBuy: 1503,
      nemSell: 1436,
      networks: { "ERC20": 7500, "BEP20": 500 }
    },
    SOL: {
      name: "Solana (SOL)",
      coinUsdPrice: 59.50,
      nemBuy: 1503,
      nemSell: 1436,
      networks: { "Solana": 300 }
    }
  }
};
/* ===================  END OF DAILY SETTINGS  =================== */


/* ------------------------- Helpers ------------------------- */
const $ = (id) => document.getElementById(id);
const fmtNGN = (n) => "₦" + Math.round(n).toLocaleString("en-NG");
const fmtUSD = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString("en-US");
const fmtCoin = (n, sym) => {
  const v = sym === "USDT" ? Math.round(n * 100) / 100 : Math.round(n * 1000000) / 1000000;
  return v.toLocaleString("en-US") + " " + sym;
};

let mode = "buy"; // "buy" | "sell"

function currentCoin() { return CONFIG.coins[$("coinSelect").value]; }
function currentGas() {
  const c = currentCoin();
  return c.networks[$("networkSelect").value] || 0;
}
function activeRate() {
  const c = currentCoin();
  return mode === "buy" ? c.nemBuy : c.nemSell;
}

/* Pure maths, shared by the page and the order sender.
   Returns every figure for a given dollar amount. */
function computeOrder(coinSym, coinCfg, side, usd, gas) {
  const coinAmount = usd / coinCfg.coinUsdPrice;
  if (side === "buy") {
    const price = usd * coinCfg.nemBuy;
    return {
      rate: coinCfg.nemBuy,
      coinAmount: coinAmount,
      priceNgn: price,
      networkFee: gas,
      totalPay: price + gas,
      nairaReceive: null
    };
  }
  const receive = usd * coinCfg.nemSell;
  return {
    rate: coinCfg.nemSell,
    coinAmount: coinAmount,
    priceNgn: receive,
    networkFee: gas,
    totalPay: null,
    nairaReceive: receive
  };
}

/* ------------------------- Page setup ------------------------- */
function buildRatesStrip() {
  const strip = $("ratesStrip");
  strip.innerHTML = "";
  Object.keys(CONFIG.coins).forEach((sym) => {
    const c = CONFIG.coins[sym];
    const row = document.createElement("div");
    row.className = "rate-row";
    const a = document.createElement("span");
    a.textContent = sym;
    const b = document.createElement("span");
    b.textContent = "Buy " + fmtNGN(c.nemBuy) + " · Sell " + fmtNGN(c.nemSell);
    row.appendChild(a);
    row.appendChild(b);
    strip.appendChild(row);
  });
}

function buildCoinSelect() {
  const sel = $("coinSelect");
  sel.innerHTML = "";
  Object.keys(CONFIG.coins).forEach((sym) => {
    const o = document.createElement("option");
    o.value = sym; o.textContent = CONFIG.coins[sym].name;
    sel.appendChild(o);
  });
}

function buildNetworkSelect() {
  const sel = $("networkSelect");
  sel.innerHTML = "";
  Object.keys(currentCoin().networks).forEach((n) => {
    const o = document.createElement("option");
    o.value = n; o.textContent = n + " (fee " + fmtNGN(currentCoin().networks[n]) + ")";
    sel.appendChild(o);
  });
}

/* ------------------------- Calculator ------------------------- */
function readUsd() {
  const usd = parseFloat($("usdInput").value);
  return isNaN(usd) || usd < 0 ? 0 : usd;
}

function syncFromUsd() {
  const usd = readUsd();
  $("ngnInput").value = usd > 0 ? Math.round(usd * activeRate()) : "";
  renderSummary();
}

function syncFromNgn() {
  const ngn = parseFloat($("ngnInput").value);
  const usd = isNaN(ngn) || ngn < 0 ? 0 : ngn / activeRate();
  $("usdInput").value = usd > 0 ? Math.round(usd * 100) / 100 : "";
  renderSummary();
}

function renderSummary() {
  const sym = $("coinSelect").value;
  const c = currentCoin();
  const usd = readUsd();
  const o = computeOrder(sym, c, mode, usd, currentGas());

  $("minWarning").hidden = !(usd > 0 && usd < CONFIG.minimumUsd);
  $("sumRate").textContent = fmtNGN(o.rate) + " / $";

  if (usd <= 0) {
    $("sumGas").textContent = "—";
    $("sumPay").textContent = "—";
    $("sumReceive").textContent = "—";
    return;
  }

  if (mode === "buy") {
    $("sumGas").textContent = fmtNGN(o.networkFee);
    $("sumPay").textContent = fmtNGN(o.totalPay);
    $("sumReceive").textContent = fmtCoin(o.coinAmount, sym);
  } else {
    $("sumGas").textContent = "Paid from your wallet";
    $("sumPay").textContent = fmtCoin(o.coinAmount, sym);
    $("sumReceive").textContent = fmtNGN(o.nairaReceive);
  }
}

/* ------------------------- Order sending ------------------------- */
/* The order is sent by the site itself, straight to the shop inbox.
   The customer types it once and cannot change it after tapping. */
function makeReference() {
  const d = new Date();
  const ymd = d.getFullYear().toString() +
    String(d.getMonth() + 1).padStart(2, "0") +
    String(d.getDate()).padStart(2, "0");
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return "NEM-" + ymd + "-" + rand;
}

function validateOrder() {
  const warnings = [];
  const usd = readUsd();
  if (usd <= 0) warnings.push("Please enter an amount.");
  if (usd > 0 && usd < CONFIG.minimumUsd) warnings.push("Minimum trade is $10.");
  if (!$("nameInput").value.trim()) warnings.push("Please enter your full name.");
  if (!$("phoneInput").value.trim()) warnings.push("Please enter your WhatsApp number.");
  if (mode === "buy") {
    const a = $("walletInput").value.trim();
    const b = $("walletInput2").value.trim();
    if (!a) warnings.push("Please enter your wallet address.");
    if (a && a !== b) warnings.push("The two wallet addresses do not match.");
  } else {
    if (!$("bankNameInput").value.trim()) warnings.push("Please enter your bank name.");
    if (!$("bankAccountInput").value.trim()) warnings.push("Please enter your account number.");
    if (!$("bankName2Input").value.trim()) warnings.push("Please enter your account name.");
  }
  return warnings;
}

function buildOrderPayload(reference) {
  const sym = $("coinSelect").value;
  const c = currentCoin();
  const usd = readUsd();
  const network = $("networkSelect").value;
  const o = computeOrder(sym, c, mode, usd, currentGas());

  const payload = {
    reference: reference,
    side: mode === "buy" ? "BUY" : "SELL",
    coin: c.name,
    network: network,
    amount_usd: fmtUSD(usd),
    rate: fmtNGN(o.rate) + " per $",
    network_fee: mode === "buy" ? fmtNGN(o.networkFee) : "Paid from sender wallet",
    coin_amount: fmtCoin(o.coinAmount, sym),
    customer_name: $("nameInput").value.trim(),
    customer_whatsapp: $("phoneInput").value.trim(),
    _subject: "New NEM_TRADE order " + reference,
    _template: "table",
    _captcha: "false"
  };

  if (mode === "buy") {
    payload.total_pay = fmtNGN(o.totalPay);
    payload.coin_amount_received = fmtCoin(o.coinAmount, sym);
    payload.wallet_address = $("walletInput").value.trim();
  } else {
    payload.naira_to_receive = fmtNGN(o.nairaReceive);
    payload.coin_amount_sent = fmtCoin(o.coinAmount, sym);
    payload.bank_name = $("bankNameInput").value.trim();
    payload.bank_account_number = $("bankAccountInput").value.trim();
    payload.bank_account_name = $("bankName2Input").value.trim();
  }
  return payload;
}

async function placeOrder(evt) {
  evt.preventDefault();
  const warnBox = $("formWarning");
  $("successPanel").hidden = true;
  $("errorPanel").hidden = true;

  const warnings = validateOrder();
  if (warnings.length) {
    warnBox.textContent = "⚠ " + warnings.join(" ");
    warnBox.hidden = false;
    warnBox.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  warnBox.hidden = true;

  const reference = makeReference();
  const btn = $("orderBtn");
  btn.disabled = true;
  btn.textContent = "Sending…";

  try {
    const res = await fetch(CONFIG.orderEmailEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(buildOrderPayload(reference))
    });
    if (!res.ok) throw new Error("send failed");

    const name = $("nameInput").value.trim();
    const text = "Hello NEM_TRADE, I just placed an order. Reference: " + reference + ". Name: " + name;
    $("notifyBtn").href = "https://wa.me/" + CONFIG.whatsappLines[0].intl +
      "?text=" + encodeURIComponent(text);
    $("successRef").textContent = reference;
    $("successPanel").hidden = false;
    $("successPanel").scrollIntoView({ behavior: "smooth", block: "center" });
    btn.textContent = "Place order";
  } catch (err) {
    $("errorPanel").hidden = false;
    $("errorPanel").scrollIntoView({ behavior: "smooth", block: "center" });
    btn.disabled = false;
    btn.textContent = "Place order";
  }
}

/* ------------------------- Mode toggle ------------------------- */
function setMode(m) {
  mode = m;
  $("modeBuy").classList.toggle("active", m === "buy");
  $("modeSell").classList.toggle("active", m === "sell");
  $("buyFields").hidden = m !== "buy";
  $("sellFields").hidden = m !== "sell";
  syncFromUsd();
}

/* ------------------------- Wire up ------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  buildRatesStrip();
  buildCoinSelect();
  buildNetworkSelect();
  renderSummary();

  $("coinSelect").addEventListener("change", () => { buildNetworkSelect(); syncFromUsd(); });
  $("networkSelect").addEventListener("change", renderSummary);
  $("usdInput").addEventListener("input", syncFromUsd);
  $("ngnInput").addEventListener("input", syncFromNgn);
  $("modeBuy").addEventListener("click", () => setMode("buy"));
  $("modeSell").addEventListener("click", () => setMode("sell"));
  $("orderForm").addEventListener("submit", placeOrder);

  const checkWallet = () => {
    const a = $("walletInput").value.trim();
    const b = $("walletInput2").value.trim();
    $("walletWarning").hidden = !(b && a !== b);
  };
  $("walletInput").addEventListener("input", checkWallet);
  $("walletInput2").addEventListener("input", checkWallet);
});
