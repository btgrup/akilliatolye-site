/**
 * Akıllı Atölye (akilliatolye.com.tr) — İnteraktif Laboratuvar & Kütüphane Motoru
 * 1) Gerçek zamanlı 200 ajanlık 2D Kafe Fiyatlama Simülatörü (HTML5 Canvas)
 * 2) Gerçek zamanlı Uçak Bileti 2 Kişilik Kova Tuzağı Hesaplayıcısı
 * 3) Tek tıkla kopyalanabilir Türkçe Prompt Kütüphanesi + Kategori Filtresi
 * 4) Sıradaki Deney Oylaması (localStorage kalıcı)
 */

(() => {
  // =========================================================================
  // 0. MOBILE NAV TOGGLE
  // =========================================================================
  const menuBtn = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");
  menuBtn?.addEventListener("click", () => {
    navLinks.classList.toggle("open");
  });
  navLinks?.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => navLinks.classList.remove("open"))
  );

  // =========================================================================
  // 1. LAB TABS SWITCHER
  // =========================================================================
  const tabBtns = document.querySelectorAll(".lab-tab");
  const tabPanes = document.querySelectorAll(".lab-pane");
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      tabPanes.forEach((p) => p.classList.toggle("active", p.id === target));
    });
  });

  // =========================================================================
  // 2. INTERACTIVE 200-AGENT 2D CAFE SIMULATOR (LIVE CANVAS)
  // =========================================================================
  const canvas = document.getElementById("live-cafe-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const priceSlider = document.getElementById("cafe-price");
    const priceOut = document.getElementById("cafe-price-val");
    const decoyToggle = document.getElementById("cafe-decoy");
    const restartBtn = document.getElementById("cafe-restart");

    const elSold = document.getElementById("sim-sold");
    const elLost = document.getElementById("sim-lost");
    const elRev = document.getElementById("sim-rev");
    const elProfit = document.getElementById("sim-profit");
    const elNote = document.getElementById("sim-note");

    const FIXED_COST = 5500;
    const typeColors = ["#10b981", "#2563eb", "#f59e0b"];
    const tables = [];
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 4; col++) {
        tables.push({ x: 82 + col * 92, y: 86 + r * 68 });
      }
    }

    let agents = [];
    let simStartMs = performance.now();
    const SIM_DURATION_MS = 14000;
    let currentStats = { sold: 0, lost: 0, revenue: 0, varCost: 0, profit: 0, queueLoad: 0.4 };

    function computeModel(price, useDecoy) {
      let sRate, oRate, lRate, avgRev, avgCost, qLoad, note;
      if (useDecoy) {
        sRate = 0.74;
        oRate = 0.75;
        lRate = 0.84;
        avgRev = 147;
        avgCost = 49;
        qLoad = 0.46;
        note = "Yem Menü (115₺ / 155₺ / 165₺) aktif: Öğrenciler küçük boya dönüyor, %78 büyük boy seçiyor!";
      } else {
        // Realistic price elasticity per customer profile
        sRate = Math.max(0.03, Math.min(0.95, 1.0 - (price - 95) / 68));
        oRate = Math.max(0.08, Math.min(0.92, 1.0 - (price - 122) / 92));
        lRate = Math.max(0.20, Math.min(0.96, 1.0 - (price - 145) / 115));
        // Queue congestion penalty when price is too cheap
        qLoad = Math.max(0.12, Math.min(0.98, (sRate * 70 + oRate * 80 + lRate * 50) / 170));
        if (qLoad > 0.78) {
          oRate *= 0.74; // Impatient office workers flee long queues
        }
        avgRev = price;
        avgCost = 45;
        if (price <= 115) {
          note = "Dükkan dolup taşıyor, kuyruk uzuyor ama bardak başı marj düşük olduğu için kâr sınırlı.";
        } else if (price <= 170) {
          note = "Müşteri sayısı düşse de kuyruk rahatlıyor ve bardak başı kâr marjı hızla yükseliyor.";
        } else {
          note = "Fiyat fazla yüksek: Müşterilerin çoğu rakip kafeye kaçtığı için toplam kâr tekrar erimeye başlıyor.";
        }
      }

      let seed = Math.round(price * 37) + (useDecoy ? 999 : 13);
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const list = [];
      let sold = 0;
      let lost = 0;
      for (let i = 0; i < 200; i++) {
        const type = i < 70 ? 0 : i < 150 ? 1 : 2;
        const rate = type === 0 ? sRate : type === 1 ? oRate : lRate;
        const buys = rand() < rate;
        if (buys) sold++;
        else lost++;
        list.push({
          i,
          type,
          buys,
          arriveT: 0.02 + (i / 200) * 0.78 + (rand() - 0.5) * 0.03,
          laneY: 344 + rand() * 58,
          tableIdx: i % 12,
          jx: (rand() - 0.5) * 18,
          jy: (rand() - 0.5) * 16
        });
      }

      const revenue = Math.round(sold * avgRev);
      const varCost = Math.round(sold * avgCost);
      const profit = revenue - varCost - FIXED_COST;
      return { list, stats: { sold, lost, revenue, varCost, profit, queueLoad: qLoad, note } };
    }

    function resetSim() {
      const price = Number(priceSlider.value);
      const decoy = decoyToggle.checked;
      priceOut.textContent = decoy ? "115 / 155 / 165 TL" : `${price} TL`;
      priceSlider.disabled = decoy;
      const res = computeModel(price, decoy);
      agents = res.list;
      currentStats = res.stats;
      elNote.textContent = currentStats.note;
      simStartMs = performance.now();
    }

    priceSlider.addEventListener("input", resetSim);
    decoyToggle.addEventListener("change", resetSim);
    restartBtn.addEventListener("click", resetSim);
    resetSim();

    function rrect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }

    function tick(now) {
      const elapsed = (now - simStartMs) % (SIM_DURATION_MS + 2500);
      const simP = Math.min(1, elapsed / SIM_DURATION_MS);

      // Update live numbers
      elSold.textContent = String(Math.round(currentStats.sold * simP));
      elLost.textContent = String(Math.round(currentStats.lost * simP));
      elRev.textContent = Math.round(currentStats.revenue * simP).toLocaleString("tr-TR") + "₺";
      const profNow = Math.round(currentStats.profit * simP);
      elProfit.textContent = (profNow >= 0 ? "+" : "") + profNow.toLocaleString("tr-TR") + " TL";
      elProfit.style.color = profNow >= 0 ? "#059669" : "#e11d48";

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      // Sidewalk
      ctx.fillStyle = "#eef2f7";
      ctx.fillRect(0, 320, W, H - 320);
      ctx.strokeStyle = "#cbd5e1";
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(0, 376);
      ctx.lineTo(W, 376);
      ctx.stroke();
      ctx.setLineDash([]);

      // Atölye Kafe
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 2.5;
      rrect(16, 16, 470, 290, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#eff6ff";
      rrect(28, 26, 185, 26, 8);
      ctx.fill();
      ctx.fillStyle = "#1d4ed8";
      ctx.font = "800 12px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("☕ ATÖLYE KAFE (BİZİM)", 40, 43);

      // Counter
      ctx.fillStyle = "#f1f5f9";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      rrect(412, 68, 60, 175, 10);
      ctx.fill();
      ctx.stroke();

      // Tables
      for (const tb of tables) {
        ctx.fillStyle = "#f8fafc";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(tb.x, tb.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Rakip Kafe
      ctx.fillStyle = "#fff1f2";
      ctx.strokeStyle = "#fda4af";
      ctx.lineWidth = 2;
      rrect(510, 42, 234, 264, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#be123c";
      ctx.font = "800 12px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("✕ RAKİP KAFE", 528, 70);

      // Agents
      for (const a of agents) {
        const dt = simP - a.arriveT;
        if (dt < 0 || dt > 0.25) continue;
        const life = dt / 0.25;
        let ax, ay;
        let col = typeColors[a.type];
        if (life < 0.24) {
          const wp = life / 0.24;
          ax = -10 + 395 * wp;
          ay = a.laneY + (312 - a.laneY) * Math.max(0, (wp - 0.65) / 0.35);
        } else if (a.buys) {
          if (life < 0.50) {
            const qp = (life - 0.24) / 0.26;
            const qOff = currentStats.queueLoad * ((a.i % 5) * 15);
            ax = 385 + (392 - qOff - 385) * qp;
            ay = 312 + (150 + ((a.i % 5) - 2) * 17 - 312) * qp;
          } else if (life < 0.84) {
            const sp = Math.min(1, (life - 0.50) / 0.14);
            const tb = tables[a.tableIdx];
            ax = 385 + (tb.x + a.jx - 385) * sp;
            ay = 150 + (tb.y + a.jy - 150) * sp;
          } else {
            const ep = (life - 0.84) / 0.16;
            const tb = tables[a.tableIdx];
            ax = tb.x + (W + 15 - tb.x) * ep;
            ay = tb.y + (365 - tb.y) * ep;
          }
        } else {
          col = "#e11d48";
          const rp = 1 - Math.pow(1 - (life - 0.24) / 0.76, 3);
          ax = 385 + (615 + a.jx * 2.8 - 385) * rp;
          ay = 312 + (185 + a.jy * 3.5 - 312) * rp;
        }

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ax, ay, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // =========================================================================
  // 2B. LIVE 2D PHANTOM TRAFFIC JAM RING-ROAD PHYSICS SIMULATOR
  // =========================================================================
  const trCanvas = document.getElementById("live-traffic-canvas");
  if (trCanvas) {
    const tctx = trCanvas.getContext("2d");
    const calmSlider = document.getElementById("tr-calm");
    const calmOut = document.getElementById("tr-calm-val");
    const trSpeed = document.getElementById("tr-speed");
    const trJammed = document.getElementById("tr-jammed");
    const trNote = document.getElementById("tr-note");
    const brakeBtn = document.getElementById("tr-brake-btn");
    const resetBtn = document.getElementById("tr-reset-btn");

    const TN = 28;
    const TL = 1120;
    let tPos = [];
    let tVel = [];
    let tCalm = [];
    let brakeTimer = 0;

    function initTraffic() {
      const pct = Number(calmSlider.value);
      calmOut.textContent = `%${pct}`;
      const calmCount = Math.round((pct / 100) * TN);
      const step = calmCount > 0 ? Math.max(1, Math.floor(TN / calmCount)) : 999;
      tPos = Array.from({ length: TN }, (_, i) => (i / TN) * TL);
      tVel = Array.from({ length: TN }, () => 24.0);
      tCalm = Array.from({ length: TN }, (_, i) => calmCount > 0 && i % step === 0);
      brakeTimer = 0;
    }

    calmSlider.addEventListener("input", initTraffic);
    resetBtn.addEventListener("click", initTraffic);
    brakeBtn.addEventListener("click", () => {
      brakeTimer = 2.2;
      trNote.textContent = "⚠ 1 araç 2 saniye frene bastı! Kırmızı şok dalgasının geriye doğru yayılışını izle — sonra %15 Otonom ile tekrar dene!";
    });
    initTraffic();

    function stepTraffic() {
      const dt = 0.045;
      if (brakeTimer > 0) brakeTimer = Math.max(0, brakeTimer - dt);
      const nextV = new Array(TN);
      for (let i = 0; i < TN; i++) {
        const lead = (i + 1) % TN;
        let gap = tPos[lead] - tPos[i];
        if (gap < 0) gap += TL;
        gap = Math.max(7, gap - 10);
        const safe = tCalm[i] ? 28 : 17;
        const vOpt = 26.5 * (Math.tanh((gap - safe) / 9.5) + Math.tanh(safe / 9.5)) / (1 + Math.tanh(safe / 9.5));
        let acc = tCalm[i]
          ? 1.65 * (Math.min(22.5, vOpt) - tVel[i]) + 0.65 * (tVel[lead] - tVel[i])
          : (vOpt < tVel[i] ? 3.2 : 1.0) * (vOpt - tVel[i]);
        if (i === 0 && brakeTimer > 0) acc = -13.5;
        nextV[i] = Math.max(1.0, Math.min(27.5, tVel[i] + acc * dt));
      }
      for (let i = 0; i < TN; i++) {
        tVel[i] = nextV[i];
        tPos[i] = (tPos[i] + tVel[i] * dt) % TL;
      }

      const avgKmh = Math.round((tVel.reduce((a, b) => a + b, 0) / TN) * 3.6);
      const jamCnt = tVel.filter((v) => v * 3.6 < 38).length;
      trSpeed.textContent = avgKmh + " km/s";
      trSpeed.style.color = avgKmh < 58 ? "var(--rose)" : avgKmh < 74 ? "var(--amber)" : "var(--emerald)";
      trJammed.textContent = `${jamCnt} / ${TN}`;

      const W = trCanvas.width, H = trCanvas.height;
      tctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2, R = 160;
      tctx.beginPath(); tctx.arc(cx, cy, R, 0, Math.PI * 2);
      tctx.strokeStyle = "#cbd5e1"; tctx.lineWidth = 48; tctx.stroke();
      tctx.beginPath(); tctx.arc(cx, cy, R, 0, Math.PI * 2);
      tctx.strokeStyle = "#334155"; tctx.lineWidth = 38; tctx.stroke();
      tctx.beginPath(); tctx.arc(cx, cy, R, 0, Math.PI * 2);
      tctx.strokeStyle = "rgba(255,255,255,0.4)"; tctx.lineWidth = 2; tctx.setLineDash([12, 10]); tctx.stroke(); tctx.setLineDash([]);

      tctx.fillStyle = "#ffffff";
      tctx.beginPath(); tctx.arc(cx, cy, 94, 0, Math.PI * 2); tctx.fill();
      tctx.strokeStyle = jamCnt >= 4 ? "#fda4af" : "#bfdbfe"; tctx.lineWidth = 2.5; tctx.stroke();
      tctx.textAlign = "center";
      tctx.fillStyle = avgKmh < 58 ? "#e11d48" : avgKmh < 74 ? "#d97706" : "#059669";
      tctx.font = "800 34px 'JetBrains Mono', monospace";
      tctx.fillText(avgKmh + " km/s", cx, cy + 6);
      tctx.fillStyle = "#64748b";
      tctx.font = "700 12px 'Plus Jakarta Sans', sans-serif";
      tctx.fillText(brakeTimer > 0 ? "⚠ 1 ARAÇ FREN YAPTI!" : jamCnt >= 4 ? "🚨 ŞOK DALGASI AKTİF" : "✅ AKIŞ DENGELİ", cx, cy + 30);
      tctx.textAlign = "left";

      for (let i = 0; i < TN; i++) {
        const ang = (tPos[i] / TL) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R;
        const kmh = tVel[i] * 3.6;
        const col = tCalm[i] ? "#2563eb" : kmh < 38 ? "#e11d48" : kmh < 68 ? "#f59e0b" : "#10b981";
        tctx.save(); tctx.translate(x, y); tctx.rotate(ang + Math.PI / 2);
        if (kmh < 38 || (i === 0 && brakeTimer > 0)) {
          tctx.fillStyle = "rgba(225, 29, 72, 0.35)";
          tctx.beginPath(); tctx.arc(0, 0, 14, 0, Math.PI * 2); tctx.fill();
        }
        tctx.fillStyle = col; tctx.strokeStyle = "#fff"; tctx.lineWidth = 1.8;
        tctx.beginPath(); tctx.roundRect(-9, -5.5, 18, 11, 3.5); tctx.fill(); tctx.stroke();
        tctx.restore();
      }
      requestAnimationFrame(stepTraffic);
    }
    requestAnimationFrame(stepTraffic);
  }

  // =========================================================================
  // 3. FLIGHT TICKET 2-PASSENGER BUCKET TRAP CALCULATOR
  // =========================================================================
  const flPax = document.getElementById("fl-pax");
  const flLeft = document.getElementById("fl-left");
  const flCheap = document.getElementById("fl-cheap");
  const flNext = document.getElementById("fl-next");

  function updateFlightCalc() {
    if (!flPax) return;
    const pax = Number(flPax.value);
    const left = Number(flLeft.value);
    const cheap = Number(flCheap.value);
    const next = Number(flNext.value);

    document.getElementById("fl-pax-val").textContent = `${pax} Yolcu`;
    document.getElementById("fl-left-val").textContent = `Son ${left} Koltuk`;
    document.getElementById("fl-cheap-val").textContent = `${cheap.toLocaleString("tr-TR")} TL`;
    document.getElementById("fl-next-val").textContent = `${next.toLocaleString("tr-TR")} TL`;

    const together = pax > left ? pax * next : pax * cheap;
    const cheapBought = Math.min(pax, left);
    const expBought = Math.max(0, pax - cheapBought);
    const split = cheapBought * cheap + expBought * next;
    const diff = Math.max(0, together - split);

    document.getElementById("fl-together").textContent = together.toLocaleString("tr-TR") + " TL";
    document.getElementById("fl-split").textContent = split.toLocaleString("tr-TR") + " TL";
    document.getElementById("fl-diff").textContent =
      diff > 0 ? `+${diff.toLocaleString("tr-TR")} TL CEBİNDE!` : "Fark Yok (Yeterli Ucuz Koltuk Var)";
  }

  [flPax, flLeft, flCheap, flNext].forEach((el) => el?.addEventListener("input", updateFlightCalc));
  updateFlightCalc();

  // =========================================================================
  // 3B. 10-YEAR SALARY & COMPOUND WEALTH RACE SIMULATOR (CANVAS)
  // =========================================================================
  const wlCanvas = document.getElementById("live-wealth-canvas");
  const wlSal = document.getElementById("wl-sal");
  const wlSave = document.getElementById("wl-save");
  const wlSkill = document.getElementById("wl-skill");

  function updateWealthSim() {
    if (!wlCanvas || !wlSal) return;
    const sal0 = Number(wlSal.value);
    const savePct = Number(wlSave.value) / 100;
    const skillPct = Number(wlSkill.value) / 100;

    document.getElementById("wl-sal-val").textContent = sal0.toLocaleString("tr-TR") + " TL";
    document.getElementById("wl-save-val").textContent = "%" + Math.round(savePct * 100);
    document.getElementById("wl-skill-val").textContent = "+%" + Math.round(skillPct * 100) + " / yıl";

    const mDebt = [0], mCash = [0], mSys = [0];
    let b1 = 0, b2 = 0, b3 = 0, sal3 = sal0;
    for (let m = 1; m <= 120; m++) {
      b1 = b1 * 1.008 - sal0 * 0.044;
      b2 = b2 * (1 - 0.0045) + sal0 * savePct;
      if (m % 12 === 0) sal3 *= 1 + skillPct;
      b3 = b3 * (1 + 0.09 / 12) + sal3 * savePct;
      mDebt.push(b1); mCash.push(b2); mSys.push(b3);
    }

    const finDebt = Math.round(mDebt[120]);
    const finCash = Math.round(mCash[120]);
    const finSys = Math.round(mSys[120]);
    const mult = finCash > 0 ? (finSys / finCash).toFixed(1) : "3.0";

    document.getElementById("wl-debt").textContent = finDebt.toLocaleString("tr-TR") + "₺";
    document.getElementById("wl-cash").textContent = "+" + finCash.toLocaleString("tr-TR") + "₺";
    document.getElementById("wl-sys").textContent = "+" + finSys.toLocaleString("tr-TR") + " TL";
    document.getElementById("wl-ratio").textContent = `Nakit birikime göre ${mult}x reel servet farkı!`;

    const c = wlCanvas.getContext("2d");
    const W = wlCanvas.width, H = wlCanvas.height;
    c.clearRect(0, 0, W, H);
    const padL = 72, padR = 30, padT = 30, padB = 40;
    const cw = W - padL - padR, ch = H - padT - padB;
    const minY = Math.min(-200000, finDebt * 1.15);
    const maxY = Math.max(500000, finSys * 1.12);
    const xOf = (m) => padL + (m / 120) * cw;
    const yOf = (v) => padT + ch - ((v - minY) / (maxY - minY)) * ch;

    // Grid & zero line
    for (let i = 0; i <= 4; i++) {
      const val = minY + (maxY - minY) * (i / 4);
      const y = yOf(val);
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(padL, y); c.lineTo(padL + cw, y); c.stroke();
      c.fillStyle = "#64748b"; c.font = "700 11px 'JetBrains Mono', monospace";
      c.fillText((val / 1000000).toFixed(1) + "M", 10, y + 4);
    }
    const y0 = yOf(0);
    c.strokeStyle = "#94a3b8"; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(padL, y0); c.lineTo(padL + cw, y0); c.stroke();

    for (let yr = 0; yr <= 10; yr += 2) {
      c.fillStyle = "#475569"; c.font = "700 11px 'Plus Jakarta Sans', sans-serif";
      c.fillText("Yıl " + yr, xOf(yr * 12) - 12, H - 14);
    }

    function drawLine(arr, col) {
      c.strokeStyle = col; c.lineWidth = 4; c.lineCap = "round";
      c.beginPath();
      arr.forEach((v, i) => {
        const x = xOf(i), y = yOf(v);
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      });
      c.stroke();
      c.fillStyle = col;
      c.beginPath(); c.arc(xOf(120), yOf(arr[120]), 6.5, 0, Math.PI * 2); c.fill();
    }
    drawLine(mDebt, "#e11d48");
    drawLine(mCash, "#f59e0b");
    drawLine(mSys, "#10b981");
  }
  [wlSal, wlSave, wlSkill].forEach((el) => el?.addEventListener("input", updateWealthSim));
  updateWealthSim();

  // =========================================================================
  // 3C. CREDIT SCORE %30 RISK SIMULATOR
  // =========================================================================
  const crLim = document.getElementById("cr-lim");
  const crDebt = document.getElementById("cr-debt");
  const crInq = document.getElementById("cr-inq");
  const crLate = document.getElementById("cr-late");

  function updateCreditSim() {
    if (!crLim) return;
    const lim = Number(crLim.value);
    const pct = Number(crDebt.value);
    const debtTl = Math.round(lim * (pct / 100));
    const inq = Number(crInq.value);
    const late = Boolean(crLate.checked);

    document.getElementById("cr-lim-val").textContent = lim.toLocaleString("tr-TR") + " TL";
    document.getElementById("cr-debt-val").textContent = `${debtTl.toLocaleString("tr-TR")} TL (%${pct})`;
    document.getElementById("cr-inq-val").textContent = `${inq} Başvuru`;

    let score = 1710;
    if (pct > 30) score -= Math.round((pct - 30) * 2.1);
    if (pct >= 80) score -= 35;
    score -= inq * 18;
    if (late) score -= 140;
    score = Math.max(850, Math.min(1890, score));
    const delta = score - 1710;

    const elScore = document.getElementById("cr-score");
    const elBadge = document.getElementById("cr-badge");
    const elBox = document.getElementById("cr-box");
    const elAdvice = document.getElementById("cr-advice");
    const elDelta = document.getElementById("cr-delta");

    elScore.textContent = `${score.toLocaleString("tr-TR")} / 1.900`;
    elDelta.textContent = `${delta >= 0 ? "+" : ""}${delta} PUAN`;

    if (score >= 1580) {
      elScore.style.color = "var(--emerald)";
      elBadge.className = "badge b-green";
      elBadge.textContent = "✓ İYİ / ÇOK İYİ BÖLGE";
      elBox.className = "fc-box fc-good";
      elAdvice.textContent = "Harika! Limit doluluğun sağlıklı bölgede ve ödeme disiplinin güçlü güven sinyali üretiyor.";
    } else if (score >= 1420) {
      elScore.style.color = "var(--amber)";
      elBadge.className = "badge b-amber";
      elBadge.textContent = "⚠ ORTA / DİKKAT BÖLGESİ";
      elBox.className = "fc-box";
      elAdvice.textContent = "Ekstre doluluğunu %30'un altına indirip yeni başvurulara 45 gün ara verirsen puanın hızla toparlanır.";
    } else {
      elScore.style.color = "var(--rose)";
      elBadge.className = "badge b-rose";
      elBadge.textContent = "✕ YÜKSEK RİSK UYARISI";
      elBox.className = "fc-box fc-bad";
      elAdvice.textContent = "Yüksek limit doluluğu, çoklu başvuru veya gecikme puanını sert düşürmüş. Önce dönem borcunu tam kapatıp doluluğu düşür!";
    }
  }
  [crLim, crDebt, crInq, crLate].forEach((el) => el?.addEventListener("input", updateCreditSim));
  crLate?.addEventListener("change", updateCreditSim);
  updateCreditSim();

  // =========================================================================
  // 3D. RESTAURANT DELIVERY COMMISSION CALCULATOR
  // =========================================================================
  const dlPrice = document.getElementById("dl-price");
  const dlComm = document.getElementById("dl-comm");
  const dlFood = document.getElementById("dl-food");
  const dlPack = document.getElementById("dl-pack");

  function updateDeliverySim() {
    if (!dlPrice) return;
    const price = Number(dlPrice.value);
    const comm = Number(dlComm.value) / 100;
    const food = Number(dlFood.value) / 100;
    const pack = Number(dlPack.value);

    document.getElementById("dl-price-val").textContent = `${price} TL`;
    document.getElementById("dl-comm-val").textContent = `%${Math.round(comm * 100)}`;
    document.getElementById("dl-food-val").textContent = `%${Math.round(food * 100)}`;
    document.getElementById("dl-pack-val").textContent = `${pack} TL`;

    const platPerOrder = Math.round(price * (1 - comm - food) - pack);
    const ownPerOrder = Math.round(price * (1 - food) - pack);
    const plat100 = platPerOrder * 100;
    const own100 = ownPerOrder * 100;
    const diff100 = own100 - plat100;

    const elPlat = document.getElementById("dl-plat-profit");
    elPlat.textContent = `${plat100 >= 0 ? "+" : ""}${plat100.toLocaleString("tr-TR")} TL`;
    elPlat.style.color = plat100 > 0 ? "var(--amber)" : "var(--rose)";
    document.getElementById("dl-own-profit").textContent = `+${own100.toLocaleString("tr-TR")} TL`;
    document.getElementById("dl-diff").textContent = `${diff100.toLocaleString("tr-TR")} TL FARK!`;
    document.getElementById("dl-plat-note").textContent =
      platPerOrder <= 0
        ? `DİKKAT! Her siparişte ${Math.abs(platPerOrder)} TL zarar ediliyor (kira/personel hariç)!`
        : `Sipariş başı sadece +${platPerOrder} TL brüt kâr kalıyor (kira ve personel henüz düşülmedi!).`;
  }
  [dlPrice, dlComm, dlFood, dlPack].forEach((el) => el?.addEventListener("input", updateDeliverySim));
  updateDeliverySim();

  // =========================================================================
  // 4. PROMPT VAULT FILTER & ONE-CLICK COPY
  // =========================================================================
  const filterBtns = document.querySelectorAll("[data-cat]");
  const promptCards = document.querySelectorAll(".prompt-card");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.cat;
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      promptCards.forEach((card) => {
        const show = cat === "all" || card.dataset.cat === cat;
        card.style.display = show ? "flex" : "none";
      });
    });
  });

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pre = btn.closest(".prompt-card")?.querySelector(".prompt-pre");
      if (!pre) return;
      try {
        await navigator.clipboard.writeText(pre.textContent.trim());
      } catch {
        const ta = document.createElement("textarea");
        ta.value = pre.textContent.trim();
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      const orig = btn.textContent;
      btn.textContent = "Kopyalandı ✓";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove("copied");
      }, 1800);
    });
  });

  // =========================================================================
  // 5. COMMUNITY EXPERIMENT POLL (localStorage)
  // =========================================================================
  const POLL_KEY = "akilli_atolye_poll_v2";
  const baseVotes = { a: 48, b: 37, c: 29 };
  const pollBtns = document.querySelectorAll(".poll-opt");

  function renderPoll() {
    const saved = localStorage.getItem(POLL_KEY);
    const counts = { ...baseVotes };
    if (saved && counts[saved] != null) counts[saved] += 1;
    const total = counts.a + counts.b + counts.c;

    pollBtns.forEach((btn) => {
      const k = btn.dataset.opt;
      const pct = Math.round((counts[k] / total) * 100);
      btn.classList.toggle("voted", saved === k);
      btn.querySelector(".poll-fill").style.width = saved ? `${pct}%` : "0%";
      btn.querySelector(".poll-pct").textContent = saved ? `%${pct}` : "Oy Ver";
    });
  }

  pollBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      localStorage.setItem(POLL_KEY, btn.dataset.opt);
      renderPoll();
    });
  });
  renderPoll();

  // =========================================================================
  // 6. AUTO-SYNCED LIVE YOUTUBE VIDEOS & STATS (data/channel.js + channel.json)
  // =========================================================================
  const liveGrid = document.getElementById("yt-live-grid");
  const syncMeta = document.getElementById("yt-sync-meta");
  const statVideos = document.getElementById("stat-videos");
  const statViews = document.getElementById("stat-views");
  const ytFilterBtns = document.querySelectorAll("[data-ytfilter]");

  let channelData = window.__AKILLI_CHANNEL__ || null;
  let activeYtFilter = "all";

  function renderYoutubeFeed() {
    if (!channelData || !liveGrid) return;
    const ch = channelData.channel || {};
    if (statVideos && ch.publicVideoCount != null) {
      statVideos.textContent = String(ch.publicVideoCount);
    }
    if (statViews && ch.totalViews != null) {
      statViews.textContent = ch.totalViews.toLocaleString("tr-TR");
    }

    const list = (channelData.videos || []).filter((v) => {
      if (activeYtFilter === "long") return !v.isShort;
      if (activeYtFilter === "short") return v.isShort;
      return true;
    });

    if (list.length === 0) {
      liveGrid.innerHTML =
        '<div style="grid-column:1/-1;color:var(--muted);font-weight:700;padding:12px 0;">Bu kategoride henüz yayında video yok.</div>';
    } else {
      liveGrid.innerHTML = list
        .slice(0, 8)
        .map((v) => {
          const badgeClass = v.isShort ? "b-rose" : "b-blue";
          const badgeText = v.isShort ? "SHORTS" : "REHBER";
          const safeTitle = v.title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
          return `
            <a class="yt-item" href="${v.url}" target="_blank" rel="noopener">
              <div class="yt-thumb">
                <img src="${v.thumbnail}" alt="${safeTitle}" loading="lazy">
                <span class="yt-type badge ${badgeClass}">${badgeText}</span>
                <span class="yt-dur">${v.duration}</span>
              </div>
              <div class="yt-info">
                <div class="yt-title">${safeTitle}</div>
                <div class="yt-meta">👁 ${Number(v.views || 0).toLocaleString("tr-TR")} izlenme • ▶ İzle</div>
              </div>
            </a>`;
        })
        .join("");
    }

    if (syncMeta && channelData.syncedAt) {
      const dt = new Date(channelData.syncedAt);
      syncMeta.textContent = `Son YouTube senkronizasyonu: ${dt.toLocaleString("tr-TR")} • ${ch.handle || "@akilliatolyetr"}`;
    }
  }

  ytFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeYtFilter = btn.dataset.ytfilter;
      ytFilterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      renderYoutubeFeed();
    });
  });

  renderYoutubeFeed();
  // On live https:// hosting, also refresh JSON dynamically without cache
  if (location.protocol.startsWith("http")) {
    fetch("data/channel.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh) => {
        if (fresh && Array.isArray(fresh.videos)) {
          channelData = fresh;
          renderYoutubeFeed();
        }
      })
      .catch(() => {});
  }
})();
