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
  // 4. PROMPT VAULT FILTER & ONE-CLICK COPY
  // =========================================================================
  const filterBtns = document.querySelectorAll(".filter-btn");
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
  const POLL_KEY = "akilli_atolye_poll_v1";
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
