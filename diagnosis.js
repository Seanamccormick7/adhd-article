function diagnosisScrolly(diagnosis, adults, treatment, palette) {
  const width = 560;
  const height = 440;
  const m = {top: 92, right: 96, bottom: 40, left: 44};
  const x = d3.scaleLinear([1997, 2025.5], [m.left, width - m.right]);
  const series = d3.groups(diagnosis, d => d.survey_series).map(([, rows]) => rows);
  const first = diagnosis[0];
  const last = diagnosis.at(-1);
  const adult = Object.fromEntries(adults.map(d => [d.group, d]));
  const kidsNow = treatment.at(-1);
  const boyShare = 0.511;
  const girlShare = d => d.girls * (1 - boyShare) / (d.boys * boyShare + d.girls * (1 - boyShare)) * 100;
  const gain = (rows, key) => rows.at(-1)[key] - rows[0][key];

  const title = (g, text, sub) => {
    g.append("text").attr("x", 4).attr("y", 18).attr("font-weight", "bold").attr("font-size", 14).text(text);
    g.append("text").attr("x", 4).attr("y", 36).attr("fill", "#555").text(sub);
  };

  const showTip = (ctx, px, py, html) => {
    const k = ctx.svg.node().getBoundingClientRect().width / width;
    ctx.tip.style("display", null)
      .style("left", `${px > width / 2 ? px * k - 200 : px * k + 14}px`)
      .style("top", `${py * k - 30}px`)
      .html(html);
  };

  const yAxis = (g, scale, fmt = d => d + "%") => g.append("g")
    .attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(scale).ticks(5).tickFormat(fmt))
    .call(a => a.select(".domain").remove())
    .call(a => a.selectAll(".tick line").clone().attr("x2", width - m.right - m.left).attr("stroke-opacity", 0.1));

  const buttons = (g, options, current, onPick) => {
    let bx = 4;
    for (const o of options) {
      const w = o.label.length * 6.6 + 20;
      const b = g.append("g").attr("transform", `translate(${bx},50)`).style("cursor", "pointer").on("click", () => onPick(o.key));
      b.append("rect").attr("width", w).attr("height", 24).attr("rx", 4)
        .attr("fill", o.key === current ? "#333" : "white").attr("stroke", "#555");
      b.append("text").attr("x", w / 2).attr("y", 16).attr("text-anchor", "middle")
        .attr("fill", o.key === current ? "white" : "#222").text(o.label);
      bx += w + 6;
    }
  };

  function lifespan(g, ctx) {
    const top = 104;
    title(g, "Who has an ADHD diagnosis today?", "Percent who currently have an ADHD diagnosis. Kids and adults come from different surveys.");
    const medColor = "#555";
    const restColor = "#c8c8c8";
    [["taking ADHD medication", medColor], ["not taking medication", restColor]].forEach(([label, c], i) => {
      g.append("rect").attr("x", 4 + i * 170).attr("y", 48).attr("width", 12).attr("height", 12).attr("fill", c);
      g.append("text").attr("x", 20 + i * 170).attr("y", 58).text(label);
    });
    const y = d3.scaleLinear([0, 20], [height - m.bottom - 16, top]);
    const kidX = [m.left + 6, m.left + 96];
    const adultX = [m.left + 150, width - 20];
    const ages = adults.filter(d => /\d/.test(d.group));
    const all = adult.Total;
    g.append("g").attr("transform", `translate(${m.left},0)`)
      .call(d3.axisLeft(y).ticks(4).tickFormat(d => d + "%"))
      .call(a => a.select(".domain").remove())
      .call(a => a.selectAll(".tick line").clone().attr("x2", width - 20 - m.left).attr("stroke-opacity", 0.1));
    g.append("line").attr("x1", (kidX[1] + adultX[0]) / 2).attr("x2", (kidX[1] + adultX[0]) / 2).attr("y1", top - 30).attr("y2", height - 8).attr("stroke", "#bbb");
    const panel = (x0, x1, name, src) => {
      g.append("text").attr("x", (x0 + x1) / 2).attr("y", top - 22).attr("text-anchor", "middle").attr("font-weight", "bold").text(name);
      g.append("text").attr("x", (x0 + x1) / 2).attr("y", top - 8).attr("text-anchor", "middle").attr("fill", "#777").attr("font-size", 11).text(src);
    };
    panel(kidX[0], kidX[1], "Kids 3 to 17", "NSCH 2022-2023");
    panel(adultX[0], adultX[1], "Adults 18+", "NHIS 2025");

    const medOf = d => d.value * d.med / 100;
    const tipFor = d => `<b>${d.name}</b><br>${d.value}% currently diagnosed${d.oneIn ? ", " + d.oneIn : ""}<br>${Math.round(d.med)}% of them take medication<br>so about ${d3.format(".1f")(medOf(d))}% of all ${d.kid ? "kids" : "adults in this group"} take ADHD medication${d.src ? `<br><span style="color:#777">${d.src}</span>` : ""}`;

    function bar(sel, d, x0, w) {
      sel.select("rect.rest").attr("x", x0).attr("width", w).attr("y", y(d.value)).attr("height", y(medOf(d)) - y(d.value));
      sel.select("rect.med").attr("x", x0).attr("width", w).attr("y", y(medOf(d))).attr("height", y(0) - y(medOf(d)));
    }
    function makeBar(parent, d) {
      const b = parent.append("g").datum(d)
        .on("pointermove", event => {
          const [mx, my] = d3.pointer(event, ctx.svg.node());
          showTip(ctx, mx, my, tipFor(d));
        })
        .on("pointerleave", () => ctx.tip.style("display", "none"));
      b.append("rect").attr("class", "rest").attr("fill", restColor);
      b.append("rect").attr("class", "med").attr("fill", medColor);
      return b;
    }

    const kidD = {name: "Kids 3 to 17", value: kidsNow.current_adhd_pct_of_children, med: kidsNow.medication, kid: true, oneIn: "about 1 in 10", src: "National Survey of Children's Health, 2022-2023"};
    bar(makeBar(g, kidD), kidD, kidX[0], kidX[1] - kidX[0]);
    g.append("text").attr("x", (kidX[0] + kidX[1]) / 2).attr("y", y(kidD.value) - 22).attr("text-anchor", "middle").attr("font-weight", "bold").text(`${kidD.value}%`);
    g.append("text").attr("x", (kidX[0] + kidX[1]) / 2).attr("y", y(kidD.value) - 8).attr("text-anchor", "middle").attr("fill", "#555").text("about 1 in 10");
    g.append("line").attr("x1", m.left).attr("x2", width - 20).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", "#333");

    const allD = {name: "All adults", value: all.prevalence, med: all.medication, oneIn: "about 1 in 13", src: "National Health Interview Survey, 2025"};
    const ageD = ages.map(d => ({name: `Adults ${d.group}`, group: d.group, value: d.prevalence, med: d.medication}));
    const bx = d3.scaleBand(ageD.map(d => d.group), adultX).padding(0.25);
    const allW = 110;
    const allX = (adultX[0] + adultX[1]) / 2 - allW / 2;
    let expanded = false;

    const ageBars = ageD.map(d => {
      const b = makeBar(g, d).attr("opacity", 0).attr("pointer-events", "none");
      bar(b, allD, allX, allW);
      return b;
    });
    const allBar = makeBar(g, allD);
    bar(allBar, allD, allX, allW);
    const allLabel = g.append("g");
    allLabel.append("text").attr("x", allX + allW / 2).attr("y", y(all.prevalence) - 22).attr("text-anchor", "middle").attr("font-weight", "bold").text(`${all.prevalence}%`);
    allLabel.append("text").attr("x", allX + allW / 2).attr("y", y(all.prevalence) - 8).attr("text-anchor", "middle").attr("fill", "#555").text("about 1 in 13");
    const ageLabels = g.append("g").attr("opacity", 0).attr("pointer-events", "none");
    ageLabels.selectAll("text.v").data(ageD).join("text").attr("class", "v")
      .attr("x", d => bx(d.group) + bx.bandwidth() / 2).attr("y", d => y(d.value) - 6).attr("text-anchor", "middle").attr("font-weight", "bold").text(d => d.value + "%");
    ageLabels.selectAll("text.a").data(ageD).join("text").attr("class", "a")
      .attr("x", d => bx(d.group) + bx.bandwidth() / 2).attr("y", y(0) + 14).attr("text-anchor", "middle").text(d => d.group);
    ageLabels.append("line").attr("x1", adultX[0]).attr("x2", adultX[1]).attr("y1", y(all.prevalence)).attr("y2", y(all.prevalence))
      .attr("stroke", "#333").attr("stroke-dasharray", "5,4");
    ageLabels.append("text").attr("x", adultX[1]).attr("y", y(all.prevalence) - 5).attr("text-anchor", "end").attr("fill", "#333").attr("font-size", 11).text(`all adults ${all.prevalence}%`);
    const allCaption = g.append("text").attr("x", allX + allW / 2).attr("y", y(0) + 14).attr("text-anchor", "middle").text("All adults");

    const btn = g.append("g").attr("transform", `translate(${adultX[0] + 20},${height - 30})`).style("cursor", "pointer");
    btn.append("rect").attr("width", 200).attr("height", 24).attr("rx", 4).attr("fill", "#333");
    const btnText = btn.append("text").attr("x", 100).attr("y", 16).attr("text-anchor", "middle").attr("fill", "white");

    function move(b, d, x0, w, t) {
      b.select("rect.rest").transition(t).attr("x", x0).attr("width", w).attr("y", y(d.value)).attr("height", y(medOf(d)) - y(d.value));
      b.select("rect.med").transition(t).attr("x", x0).attr("width", w).attr("y", y(medOf(d))).attr("height", y(0) - y(medOf(d)));
    }

    function toggle(animate) {
      const t = g.transition().duration(animate ? 800 : 0);
      btnText.text(expanded ? "◂ Show all adults together" : "Break down adults by age ▸");
      if (expanded) {
        allBar.attr("pointer-events", "none").transition(t).attr("opacity", 0);
        allLabel.transition(t).attr("opacity", 0);
        allCaption.transition(t).attr("opacity", 0);
        ageBars.forEach((b, i) => { b.attr("opacity", 1).attr("pointer-events", null); move(b, ageD[i], bx(ageD[i].group), bx.bandwidth(), t); });
        ageLabels.transition(t).delay(animate ? 500 : 0).attr("opacity", 1);
      } else {
        ageLabels.transition(t).attr("opacity", 0);
        ageBars.forEach(b => {
          b.attr("pointer-events", "none");
          move(b, allD, allX, allW, t);
          b.transition(t).transition().duration(0).attr("opacity", 0);
        });
        allBar.attr("pointer-events", null).transition(t).delay(animate ? 600 : 0).attr("opacity", 1);
        allLabel.transition(t).delay(animate ? 600 : 0).attr("opacity", 1);
        allCaption.transition(t).delay(animate ? 600 : 0).attr("opacity", 1);
      }
    }
    btn.on("click", () => { expanded = !expanded; toggle(true); });
    toggle(false);
  }

  function kidsTrend(g, ctx) {
    const subs = {
      sex: "Percent of kids ever diagnosed, National Health Interview Survey",
      all: "Percent of kids ever diagnosed, National Health Interview Survey",
      share: "Estimated percent of diagnosed kids who are girls"
    };
    const views = {all: ["total"], sex: ["boys", "girls"], share: ["share"]};
    const scales = {
      all: d3.scaleLinear([0, 20], [height - m.bottom, m.top]),
      sex: d3.scaleLinear([0, 20], [height - m.bottom, m.top]),
      share: d3.scaleLinear([0, 60], [height - m.bottom, m.top])
    };
    const specs = {
      total: {name: "All kids", color: "#333", value: d => d.total},
      boys: {name: "Boys", color: palette.sex.Boys, value: d => d.boys},
      girls: {name: "Girls", color: palette.sex.Girls, value: d => d.girls},
      share: {name: "Girls", color: palette.sex.Girls, value: girlShare}
    };
    const keys = Object.keys(specs);
    const shapeOf = (key, scale, rows) => d3.line(d => x(d.year_mid), d => scale(specs[key].value(d)))(rows);
    const fmtEnd = (key, d) => key === "share" ? Math.round(specs[key].value(d)) : specs[key].value(d);

    const titleText = g.append("text").attr("x", 4).attr("y", 18).attr("font-weight", "bold").attr("font-size", 14).text("Kids ever diagnosed with ADHD, 1997 to 2025");
    const subText = g.append("text").attr("x", 4).attr("y", 36).attr("fill", "#555");
    const buttonG = g.append("g");
    g.append("g").attr("transform", `translate(0,${height - m.bottom})`).call(d3.axisBottom(x).ticks(6).tickFormat(d3.format("d")));
    const yAxisG = g.append("g").attr("transform", `translate(${m.left},0)`);
    const drawAxis = (sel, scale) => sel.call(d3.axisLeft(scale).ticks(5).tickFormat(d => d + "%"))
      .call(a => a.select(".domain").remove())
      .call(a => a.selectAll(".tick line").attr("x2", width - m.right - m.left).attr("stroke-opacity", 0.1));
    g.append("line").attr("x1", x(2018.3)).attr("x2", x(2018.3)).attr("y1", m.top + 22).attr("y2", height - m.bottom)
      .attr("stroke", "#999").attr("stroke-dasharray", "3,3");
    g.append("text").attr("x", x(2018.3)).attr("y", m.top + 4).attr("text-anchor", "middle").attr("fill", "#555")
      .call(t => t.append("tspan").attr("x", x(2018.3)).text("survey changed"))
      .call(t => t.append("tspan").attr("x", x(2018.3)).attr("dy", 12).text("in 2019"));
    const evenLine = g.append("g").attr("opacity", 0);
    evenLine.append("line").attr("x1", m.left).attr("x2", width - m.right).attr("y1", scales.share(50)).attr("y2", scales.share(50)).attr("stroke", "#999").attr("stroke-dasharray", "3,3");
    evenLine.append("text").attr("x", width - m.right + 6).attr("y", scales.share(50) + 4).attr("fill", "#777").text("even split");
    evenLine.append("text").attr("x", m.left).attr("y", height - 6).attr("fill", "#777").text("Calculated from each year's boy and girl rates, assuming 51% of kids are boys.");

    const paths = {};
    for (const key of keys) {
      paths[key] = series.map(rows => g.append("path").datum(rows).attr("fill", "none").attr("stroke", specs[key].color).attr("stroke-width", 2.5).attr("opacity", 0));
    }
    const labels = g.append("g");
    const sexNote = g.append("text").attr("x", x(1998)).attr("y", scales.sex(19)).attr("fill", "#333").attr("opacity", 0);
    const [sa, sb] = series;
    sexNote.append("tspan").attr("x", x(1998)).attr("font-weight", "bold").text("Gain in percentage points");
    sexNote.append("tspan").attr("x", x(1998)).attr("dy", 15).text(`1997 to 2018: boys +${gain(sa, "boys").toFixed(1)}, girls +${gain(sa, "girls").toFixed(1)}`);
    sexNote.append("tspan").attr("x", x(1998)).attr("dy", 15).text(`2019 to 2025: boys +${gain(sb, "boys").toFixed(1)}, girls +${gain(sb, "girls").toFixed(1)}`);

    const dot = g.append("circle").attr("r", 4.5).attr("fill", "white").attr("stroke-width", 2).style("display", "none");
    let view = null;
    const overlay = g.append("rect").attr("x", m.left).attr("y", m.top).attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
      .attr("fill", "none").attr("pointer-events", "all")
      .on("pointermove", event => {
        const [mx, my] = d3.pointer(event);
        const scale = scales[view];
        const pts = views[view].flatMap(k => diagnosis.map(d => ({k, d, v: specs[k].value(d)})));
        const p = d3.least(pts, q => Math.hypot(x(q.d.year_mid) - mx, scale(q.v) - my));
        dot.style("display", null).attr("cx", x(p.d.year_mid)).attr("cy", scale(p.v)).attr("stroke", specs[p.k].color);
        showTip(ctx, x(p.d.year_mid), scale(p.v), `<b>${p.d.period}</b> <span style="color:#777">ages ${p.d.ages}</span><br>All kids: ${p.d.total}%<br><span style="color:${palette.sex.Boys}">Boys: ${p.d.boys}%</span><br><span style="color:${palette.sex.Girls}">Girls: ${p.d.girls}%</span><br>Girls' share: about ${Math.round(girlShare(p.d))}%`);
      })
      .on("pointerleave", () => { dot.style("display", "none"); ctx.tip.style("display", "none"); });

    function setView(next, animate) {
      const prev = view;
      view = next;
      trendView = next;
      const dur = animate ? 900 : 0;
      const oldScale = prev ? scales[prev] : scales[next];
      const newScale = scales[next];
      subText.text(subs[next]);
      buttonG.selectAll("*").remove();
      buttons(buttonG, [{key: "all", label: "All kids"}, {key: "sex", label: "Boys vs. girls"}, {key: "share", label: "Girls' share"}], next, v => { if (v !== view) setView(v, true); });
      yAxisG.transition().duration(dur).call(a => drawAxis(a, newScale));
      dot.style("display", "none");
      ctx.tip.style("display", "none");

      const repOld = k => prev === "all" ? "total" : prev === "share" ? "share" : (k === "share" ? "girls" : "total");
      const repNew = k => next === "all" ? "total" : next === "share" ? "share" : (k === "share" ? "girls" : "total");
      for (const key of keys) {
        const nowOn = views[next].includes(key);
        const wasOn = prev ? views[prev].includes(key) : false;
        paths[key].forEach((p, i) => {
          const rows = series[i];
          p.interrupt();
          if (nowOn && wasOn) {
            p.transition().duration(dur).attr("d", shapeOf(key, newScale, rows)).attr("opacity", 1);
          } else if (nowOn) {
            const from = prev ? repOld(key) : key;
            p.attr("d", shapeOf(from, prev ? oldScale : newScale, rows)).attr("opacity", prev && from === key ? 0 : 1)
              .transition().duration(dur).attr("d", shapeOf(key, newScale, rows)).attr("opacity", 1);
          } else if (wasOn) {
            const to = repNew(key);
            p.transition().duration(dur).attr("d", shapeOf(to, newScale, rows))
              .transition().duration(150).attr("opacity", 0);
          } else {
            p.attr("opacity", 0);
          }
        });
      }

      labels.selectAll("*").interrupt().remove();
      const lg = labels.append("g").attr("opacity", 0);
      for (const key of views[next]) {
        lg.append("text").attr("x", x(last.year_mid) + 8).attr("y", newScale(specs[key].value(last)) + 4)
          .attr("fill", specs[key].color).attr("font-weight", "bold").text(`${specs[key].name} ${fmtEnd(key, last)}%`);
        lg.append("text").attr("x", x(first.year_mid)).attr("y", newScale(specs[key].value(first)) - 10)
          .attr("fill", specs[key].color).text(`${fmtEnd(key, first)}%`);
      }
      lg.transition().delay(dur * 0.8).duration(300).attr("opacity", 1);
      sexNote.transition().duration(dur / 2).attr("opacity", next === "sex" ? 1 : 0);
      evenLine.transition().duration(dur / 2).attr("opacity", next === "share" ? 1 : 0);
      overlay.raise();
    }

    setView(trendView, false);
    return v => setView(v, true);
  }

  function missed(g, ctx) {
    title(g, "Adults with ADHD: when were they diagnosed?", "Percent of U.S. adults with current ADHD, 2025. Hover a segment.");
    const rows = ["Men", "Women"].map(sex => ({
      sex,
      parts: [
        {key: "as a child", range: "ages 0 to 11", value: adult[sex].diag_childhood_0_11},
        {key: "as a teen", range: "ages 12 to 17", value: adult[sex].diag_adolescence_12_17},
        {key: "as an adult", range: "18 or older", value: adult[sex].diag_adulthood_18plus}
      ]
    }));
    const bx = d3.scaleLinear([0, 100], [70, width - 10]);
    const by = d3.scaleBand(["Men", "Women"], [110, 300]).padding(0.3);
    const shade = (sex, i) => d3.interpolateLab(palette.sex[sex], "white")([0, 0.4, 0.75][i]);
    const segs = [];
    for (const row of rows) {
      let start = 0;
      g.append("text").attr("x", 62).attr("y", by(row.sex) + by.bandwidth() / 2 - 2).attr("text-anchor", "end")
        .attr("font-weight", "bold").attr("fill", palette.sex[row.sex]).text(row.sex);
      g.append("text").attr("x", 62).attr("y", by(row.sex) + by.bandwidth() / 2 + 13).attr("text-anchor", "end")
        .attr("fill", "#555").text(`${adult[row.sex].prevalence}% have ADHD`);
      row.parts.forEach((p, i) => {
        const seg = g.append("rect").datum(p)
          .attr("x", bx(start)).attr("y", by(row.sex)).attr("width", bx(start + p.value) - bx(start)).attr("height", by.bandwidth())
          .attr("fill", shade(row.sex, i)).attr("stroke", "white")
          .on("pointermove", event => {
            const [mx, my] = d3.pointer(event, ctx.svg.node());
            for (const s of segs) s.attr("opacity", s.datum().key === p.key ? 1 : 0.35);
            showTip(ctx, mx, my, `<b>${row.sex} diagnosed ${p.key}</b> (${p.range})<br>${row.sex}: ${p.value}%<br>${row.sex === "Men" ? "Women" : "Men"}: ${adult[row.sex === "Men" ? "Women" : "Men"]["diag_" + ["childhood_0_11", "adolescence_12_17", "adulthood_18plus"][i]]}%`);
          })
          .on("pointerleave", () => { for (const s of segs) s.attr("opacity", 1); ctx.tip.style("display", "none"); });
        segs.push(seg);
        g.append("text").attr("x", bx(start + p.value / 2)).attr("y", by(row.sex) + by.bandwidth() / 2 + 4)
          .attr("text-anchor", "middle").attr("pointer-events", "none").attr("font-weight", "bold")
          .attr("fill", i === 0 ? "white" : "#222").text(Math.round(p.value) + "%");
        if (row.sex === "Men") {
          g.append("text").attr("x", bx(start + p.value / 2)).attr("y", by(row.sex) - 8)
            .attr("text-anchor", "middle").attr("fill", "#555").text(p.key);
        }
        start += p.value;
      });
    }
    g.append("text").attr("x", 70).attr("y", 340).attr("fill", "#333")
      .call(t => t.append("tspan").attr("x", 70).text(`Men and women have about the same rate today (${adult.Men.prevalence}% vs. ${adult.Women.prevalence}%),`))
      .call(t => t.append("tspan").attr("x", 70).attr("dy", 16).text(`but ${Math.round(adult.Women.diag_adulthood_18plus)}% of women were diagnosed as adults, compared with ${Math.round(adult.Men.diag_adulthood_18plus)}% of men.`));
  }

  let trendView = "sex";
  return scrolly([
    {text: `Start with everyone. About <b>1 in 10 kids</b> and <b>1 in 13 adults</b> currently have an ADHD diagnosis. Click <b>Break down adults by age</b> and a surprise shows up: adults 18 to 34 have higher rates (<b>about 15%</b>) than kids do (10.5%).<br><br><span style=\"color:#666\">Kids and adults were measured by different surveys, so they're shown in separate panels.</span>`, draw: lifespan},
    {text: `Kids are the only group tracked since the 1990s. <b style="color:${palette.sex.Boys}">Boys</b> are still diagnosed more often, and their rate grew by more percentage points. But because <b style="color:${palette.sex.Girls}">girls</b> started so low, their share of diagnosed kids rose from <b>about 1 in 4 to about 1 in 3</b>. Use the buttons to switch views.`,
      draw: (g, ctx) => kidsTrend(g, ctx)},
    {text: `Research finds girls more often have the inattentive type of ADHD, which is less disruptive and easier to overlook (Mowlem et al., 2019). Many of them show up later. <b style="color:${palette.sex.Women}">Most women with ADHD weren't diagnosed until adulthood</b>, even though adult men and women now have nearly the same rate.`, draw: missed}
  ], {width, height});
}
