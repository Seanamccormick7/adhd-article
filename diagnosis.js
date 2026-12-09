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
    const top = 96;
    title(g, "Who has an ADHD diagnosis today?", "Percent who currently have an ADHD diagnosis. Kids and adults come from different surveys.");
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
    g.append("line").attr("x1", m.left).attr("x2", width - 20).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", "#333");

    const kid = kidsNow.current_adhd_pct_of_children;
    g.append("rect").attr("x", kidX[0]).attr("width", kidX[1] - kidX[0]).attr("y", y(kid)).attr("height", y(0) - y(kid)).attr("fill", "#777")
      .on("pointermove", () => showTip(ctx, kidX[1], y(kid), `<b>Kids 3 to 17</b><br>${kid}% currently diagnosed, about 1 in 10<br>${Math.round(kidsNow.medication)}% of them take medication<br><span style="color:#777">National Survey of Children's Health, 2022-2023</span>`))
      .on("pointerleave", () => ctx.tip.style("display", "none"));
    g.append("text").attr("x", (kidX[0] + kidX[1]) / 2).attr("y", y(kid) - 22).attr("text-anchor", "middle").attr("font-weight", "bold").text(`${kid}%`);
    g.append("text").attr("x", (kidX[0] + kidX[1]) / 2).attr("y", y(kid) - 8).attr("text-anchor", "middle").attr("fill", "#555").text("about 1 in 10");

    const bx = d3.scaleBand(ages.map(d => d.group), adultX).padding(0.25);
    const allW = 110;
    const allX = (adultX[0] + adultX[1]) / 2 - allW / 2;
    let expanded = false;

    const ageBars = g.append("g").selectAll("rect").data(ages).join("rect")
      .attr("x", allX).attr("width", allW).attr("y", y(all.prevalence)).attr("height", y(0) - y(all.prevalence))
      .attr("fill", d => d.prevalence > 14 ? "#333" : "#aaa").attr("opacity", 0)
      .on("pointermove", (event, d) => showTip(ctx, bx(d.group) + bx.bandwidth() / 2, y(d.prevalence), `<b>Adults ${d.group}</b><br>${d.prevalence}% currently diagnosed<br>${Math.round(d.medication)}% of them take medication`))
      .on("pointerleave", () => ctx.tip.style("display", "none"));
    const allBar = g.append("rect").attr("x", allX).attr("width", allW).attr("y", y(all.prevalence)).attr("height", y(0) - y(all.prevalence)).attr("fill", "#aaa")
      .on("pointermove", () => showTip(ctx, allX + allW, y(all.prevalence), `<b>All adults</b><br>${all.prevalence}% currently diagnosed, about 1 in 13<br>${Math.round(all.medication)}% of them take medication<br><span style="color:#777">National Health Interview Survey, 2025</span>`))
      .on("pointerleave", () => ctx.tip.style("display", "none"));
    const allLabel = g.append("g");
    allLabel.append("text").attr("x", allX + allW / 2).attr("y", y(all.prevalence) - 22).attr("text-anchor", "middle").attr("font-weight", "bold").text(`${all.prevalence}%`);
    allLabel.append("text").attr("x", allX + allW / 2).attr("y", y(all.prevalence) - 8).attr("text-anchor", "middle").attr("fill", "#555").text("about 1 in 13");
    const ageLabels = g.append("g").attr("opacity", 0);
    ageLabels.selectAll("text.v").data(ages).join("text").attr("class", "v")
      .attr("x", d => bx(d.group) + bx.bandwidth() / 2).attr("y", d => y(d.prevalence) - 6).attr("text-anchor", "middle").attr("font-weight", "bold").text(d => d.prevalence + "%");
    ageLabels.selectAll("text.a").data(ages).join("text").attr("class", "a")
      .attr("x", d => bx(d.group) + bx.bandwidth() / 2).attr("y", y(0) + 14).attr("text-anchor", "middle").text(d => d.group);
    ageLabels.append("line").attr("x1", adultX[0]).attr("x2", adultX[1]).attr("y1", y(all.prevalence)).attr("y2", y(all.prevalence))
      .attr("stroke", "#333").attr("stroke-dasharray", "5,4").attr("pointer-events", "none");
    ageLabels.append("text").attr("x", adultX[1]).attr("y", y(all.prevalence) - 5).attr("text-anchor", "end").attr("fill", "#333").attr("font-size", 11).text(`all adults ${all.prevalence}%`);
    const allCaption = g.append("text").attr("x", allX + allW / 2).attr("y", y(0) + 14).attr("text-anchor", "middle").text("All adults");

    const btn = g.append("g").attr("transform", `translate(${adultX[0] + 20},${height - 30})`).style("cursor", "pointer");
    const btnRect = btn.append("rect").attr("width", 200).attr("height", 24).attr("rx", 4).attr("fill", "#333");
    const btnText = btn.append("text").attr("x", 100).attr("y", 16).attr("text-anchor", "middle").attr("fill", "white");

    function toggle(animate) {
      const t = g.transition().duration(animate ? 800 : 0);
      btnText.text(expanded ? "◂ Show all adults together" : "Break down adults by age ▸");
      if (expanded) {
        allBar.attr("pointer-events", "none").transition(t).attr("opacity", 0);
        allLabel.transition(t).attr("opacity", 0);
        allCaption.transition(t).attr("opacity", 0);
        ageBars.attr("pointer-events", null).attr("opacity", 1).transition(t)
          .attr("x", d => bx(d.group)).attr("width", bx.bandwidth())
          .attr("y", d => y(d.prevalence)).attr("height", d => y(0) - y(d.prevalence));
        ageLabels.transition(t).delay(animate ? 500 : 0).attr("opacity", 1);
      } else {
        ageLabels.transition(t).attr("opacity", 0);
        ageBars.attr("pointer-events", "none").transition(t)
          .attr("x", allX).attr("width", allW).attr("y", y(all.prevalence)).attr("height", y(0) - y(all.prevalence))
          .transition().duration(0).attr("opacity", 0);
        allBar.attr("pointer-events", null).transition(t).delay(animate ? 600 : 0).attr("opacity", 1);
        allLabel.transition(t).delay(animate ? 600 : 0).attr("opacity", 1);
        allCaption.transition(t).delay(animate ? 600 : 0).attr("opacity", 1);
      }
    }
    btn.on("click", () => { expanded = !expanded; toggle(true); });
    toggle(false);
  }

  function kidsTrend(g, ctx, view, redraw) {
    const subs = {
      sex: "Percent of kids ever diagnosed, National Health Interview Survey",
      all: "Percent of kids ever diagnosed, National Health Interview Survey",
      share: "Estimated percent of diagnosed kids who are girls"
    };
    title(g, "Kids ever diagnosed with ADHD, 1997 to 2025", subs[view]);
    buttons(g, [{key: "all", label: "All kids"}, {key: "sex", label: "Boys vs. girls"}, {key: "share", label: "Girls' share"}], view, redraw);
    const y = view === "share" ? d3.scaleLinear([0, 60], [height - m.bottom, m.top]) : d3.scaleLinear([0, 20], [height - m.bottom, m.top]);
    g.append("g").attr("transform", `translate(0,${height - m.bottom})`).call(d3.axisBottom(x).ticks(6).tickFormat(d3.format("d")));
    yAxis(g, y);
    g.append("line").attr("x1", x(2018.3)).attr("x2", x(2018.3)).attr("y1", m.top + 22).attr("y2", height - m.bottom)
      .attr("stroke", "#999").attr("stroke-dasharray", "3,3");
    g.append("text").attr("x", x(2018.3)).attr("y", m.top + 4).attr("text-anchor", "middle").attr("fill", "#555")
      .call(t => t.append("tspan").attr("x", x(2018.3)).text("survey changed"))
      .call(t => t.append("tspan").attr("x", x(2018.3)).attr("dy", 12).text("in 2019"));

    const specs = view === "all"
      ? [{key: "total", name: "All kids", color: "#333", value: d => d.total}]
      : view === "sex"
        ? [{key: "boys", name: "Boys", color: palette.sex.Boys, value: d => d.boys}, {key: "girls", name: "Girls", color: palette.sex.Girls, value: d => d.girls}]
        : [{key: "share", name: "Girls", color: palette.sex.Girls, value: girlShare}];

    for (const s of specs) {
      for (const rows of series) {
        g.append("path").attr("fill", "none").attr("stroke", s.color).attr("stroke-width", 2.5)
          .attr("d", d3.line(d => x(d.year_mid), d => y(s.value(d)))(rows));
      }
      g.append("text").attr("x", x(last.year_mid) + 8).attr("y", y(s.value(last)) + 4)
        .attr("fill", s.color).attr("font-weight", "bold").text(`${s.name} ${d3.format(".1~f")(view === "share" ? Math.round(s.value(last)) : s.value(last))}%`);
      g.append("text").attr("x", x(first.year_mid)).attr("y", y(s.value(first)) - 10)
        .attr("fill", s.color).text(`${view === "share" ? Math.round(s.value(first)) : s.value(first)}%`);
    }
    if (view === "sex") {
      const [a, b] = series;
      g.append("text").attr("x", x(1998)).attr("y", y(19)).attr("fill", "#333")
        .call(t => t.append("tspan").attr("x", x(1998)).attr("font-weight", "bold").text("Gain in percentage points"))
        .call(t => t.append("tspan").attr("x", x(1998)).attr("dy", 15).text(`1997 to 2018: boys +${gain(a, "boys").toFixed(1)}, girls +${gain(a, "girls").toFixed(1)}`))
        .call(t => t.append("tspan").attr("x", x(1998)).attr("dy", 15).text(`2019 to 2025: boys +${gain(b, "boys").toFixed(1)}, girls +${gain(b, "girls").toFixed(1)}`));
    }
    if (view === "share") {
      g.append("line").attr("x1", m.left).attr("x2", width - m.right).attr("y1", y(50)).attr("y2", y(50)).attr("stroke", "#999").attr("stroke-dasharray", "3,3");
      g.append("text").attr("x", width - m.right + 6).attr("y", y(50) + 4).attr("fill", "#777").text("even split");
      g.append("text").attr("x", m.left).attr("y", height - 6).attr("fill", "#777").text("Calculated from each year's boy and girl rates, assuming 51% of kids are boys.");
    }

    const pts = specs.flatMap(s => diagnosis.map(d => ({s, d, v: s.value(d)})));
    const dot = g.append("circle").attr("r", 4.5).attr("fill", "white").attr("stroke-width", 2).style("display", "none");
    g.append("rect").attr("x", m.left).attr("y", m.top).attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
      .attr("fill", "none").attr("pointer-events", "all")
      .on("pointermove", event => {
        const [mx, my] = d3.pointer(event);
        const p = d3.least(pts, q => Math.hypot(x(q.d.year_mid) - mx, y(q.v) - my));
        dot.style("display", null).attr("cx", x(p.d.year_mid)).attr("cy", y(p.v)).attr("stroke", p.s.color);
        showTip(ctx, x(p.d.year_mid), y(p.v), `<b>${p.d.period}</b> <span style="color:#777">ages ${p.d.ages}</span><br>All kids: ${p.d.total}%<br><span style="color:${palette.sex.Boys}">Boys: ${p.d.boys}%</span><br><span style="color:${palette.sex.Girls}">Girls: ${p.d.girls}%</span><br>Girls' share: about ${Math.round(girlShare(p.d))}%`);
      })
      .on("pointerleave", () => { dot.style("display", "none"); ctx.tip.style("display", "none"); });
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
      draw: function step(g, ctx) {
        const redraw = view => { trendView = view; g.selectAll("*").remove(); ctx.tip.style("display", "none"); kidsTrend(g, ctx, trendView, redraw); };
        kidsTrend(g, ctx, trendView, redraw);
      }},
    {text: `Research finds girls more often have the inattentive type of ADHD, which is less disruptive and easier to overlook (Mowlem et al., 2019). Many of them show up later. <b style="color:${palette.sex.Women}">Most women with ADHD weren't diagnosed until adulthood</b>, even though adult men and women now have nearly the same rate.`, draw: missed}
  ], {width, height});
}
