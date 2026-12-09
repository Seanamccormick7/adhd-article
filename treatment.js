function treatmentScrolly(treatment, adults, palette) {
  const width = 560;
  const height = 440;
  const m = {top: 70, right: 150, bottom: 40, left: 44};
  const periods = treatment.map(d => d.period);
  const rows = treatment.map(d => ({...d, medicatedAll: d.current_adhd_pct_of_children * d.medication / 100}));
  const firstT = rows[0];
  const lastT = rows.at(-1);
  const grown = adults.find(d => d.group === "Total");
  const types = [
    {key: "any_treatment", adult: "any_treatment", label: "Any treatment"},
    {key: "medication", adult: "medication", label: "Medication"},
    {key: "behavioral", adult: "psychosocial", label: "Behavioral or therapy"}
  ];
  const fmt1 = d3.format(".1f");

  const x = d3.scalePoint(periods, [m.left, width - m.right]).padding(0.25);
  const y100 = d3.scaleLinear([0, 100], [height - m.bottom, m.top]);
  const y12 = d3.scaleLinear([0, 12], [height - m.bottom, m.top]);
  const ax = d3.scaleLinear([0, 100], [190, width - 30]);
  const ay = d3.scaleBand(types.map(t => t.key), [m.top + 50, height - m.bottom - 20]).padding(0.4);
  const rowY = t => ay(t.key) + ay.bandwidth() / 2;

  function build(g, ctx) {
    const showTip = (px, py, html) => {
      const k = ctx.svg.node().getBoundingClientRect().width / width;
      ctx.tip.style("display", null)
        .style("left", `${px > width / 2 ? px * k - 200 : px * k + 14}px`)
        .style("top", `${py * k - 30}px`)
        .html(html);
    };
    const hideTip = () => ctx.tip.style("display", "none");

    const titleText = g.append("text").attr("x", 4).attr("y", 18).attr("font-weight", "bold").attr("font-size", 14);
    const subText = g.append("text").attr("x", 4).attr("y", 36).attr("fill", "#555");
    const footText = g.append("text").attr("x", 4).attr("y", height - 4).attr("fill", "#777");

    const pctAxis = g.append("g").attr("transform", `translate(0,${height - m.bottom})`)
      .call(d3.axisBottom(ax).ticks(5).tickFormat(d => d + "%"))
      .call(a => a.selectAll(".tick line").clone().attr("y2", -(height - m.bottom - m.top - 20)).attr("stroke-opacity", 0.1));
    const periodAxis = g.append("g").attr("transform", `translate(0,${height - m.bottom})`).call(d3.axisBottom(x).tickSizeOuter(0)).attr("opacity", 0);
    const yAxis = g.append("g").attr("transform", `translate(${m.left},0)`).attr("opacity", 0);
    const drawY = (scale, sel = yAxis) => sel.call(d3.axisLeft(scale).ticks(5).tickFormat(d => d + "%"))
      .call(a => a.select(".domain").remove())
      .call(a => a.selectAll(".tick line").attr("x2", width - m.right - m.left).attr("stroke-opacity", 0.1));
    drawY(y100);

    const rowLabels = g.append("g").selectAll("text").data(types).join("text")
      .attr("x", 4).attr("y", t => rowY(t) + 4).text(t => t.label);
    const connectors = g.append("g").selectAll("line").data(types).join("line")
      .attr("x1", t => ax(grown[t.adult])).attr("x2", t => ax(lastT[t.key]))
      .attr("y1", rowY).attr("y2", rowY).attr("stroke", "#ccc").attr("stroke-width", 2);
    const adultDots = g.append("g").selectAll("circle").data(types).join("circle")
      .attr("cx", t => ax(grown[t.adult])).attr("cy", rowY).attr("r", 7)
      .attr("fill", "white").attr("stroke", "#222").attr("stroke-width", 2)
      .on("pointermove", (event, t) => showTip(ax(grown[t.adult]), rowY(t), `<b>Adults, 2025</b><br>${t.label}: ${grown[t.adult]}%`))
      .on("pointerleave", hideTip);
    const dotLabels = g.append("g");
    const headers = g.append("g");
    headers.append("text").attr("x", ax(grown.any_treatment)).attr("y", rowY(types[0]) - 16).attr("text-anchor", "end").attr("font-weight", "bold").text("Adults");
    headers.append("text").attr("x", ax(lastT.any_treatment)).attr("y", rowY(types[0]) - 16).attr("font-weight", "bold").text("Kids");
    for (const t of types) {
      dotLabels.append("text").attr("x", ax(grown[t.adult]) - 11).attr("y", rowY(t) + 4).attr("text-anchor", "end").text(Math.round(grown[t.adult]) + "%");
      dotLabels.append("text").attr("x", ax(lastT[t.key]) + 11).attr("y", rowY(t) + 4).text(Math.round(lastT[t.key]) + "%");
    }

    const lineG = g.append("g");
    const reversed = rows.slice().reverse();
    const pathFor = (key, scale) => d3.line(d => x(d.period), d => scale(d[key]))(reversed);
    const lines = lineG.selectAll("path.t").data(types).join("path").attr("class", "t")
      .attr("fill", "none").attr("stroke", t => t.key === "medication" ? "#222" : "#999")
      .attr("stroke-width", t => t.key === "medication" ? 3.5 : 2)
      .attr("d", t => pathFor(t.key, y100)).attr("opacity", 0);
    const haveLine = lineG.append("path").attr("fill", "none").attr("stroke", "#888").attr("stroke-width", 2)
      .attr("d", pathFor("current_adhd_pct_of_children", y12)).attr("opacity", 0);

    const pointG = g.append("g");
    const pointData = types.flatMap(t => rows.map(r => ({t, r})));
    const points = pointG.selectAll("circle").data(pointData).join("circle")
      .attr("r", d => d.t.key === "medication" ? 4.5 : 3).attr("fill", d => d.t.key === "medication" ? "#222" : "#999")
      .attr("cx", d => x(d.r.period)).attr("cy", d => y100(d.r[d.t.key])).attr("opacity", 0)
      .on("pointermove", (event, d) => {
        const all = step === 3 && d.t.key === "medication";
        const v = all ? d.r.medicatedAll : d.r[d.t.key];
        showTip(x(d.r.period), all ? y12(v) : y100(v), all
          ? `<b>${d.r.period}</b><br>${fmt1(v)}% of all kids take ADHD medication<br><span style="color:#777">${d.r.current_adhd_pct_of_children}% have ADHD × ${d.r.medication}% of them medicated</span>`
          : `<b>${d.r.period}</b><br>${d.t.label}: ${v}% of kids with ADHD`);
      })
      .on("pointerleave", hideTip);
    const havePoints = pointG.selectAll("circle.have").data(rows).join("circle").attr("class", "have")
      .attr("r", 3.5).attr("fill", "#888").attr("cx", d => x(d.period)).attr("cy", d => y12(d.current_adhd_pct_of_children)).attr("opacity", 0)
      .on("pointermove", (event, d) => showTip(x(d.period), y12(d.current_adhd_pct_of_children), `<b>${d.period}</b><br>${d.current_adhd_pct_of_children}% of all kids have ADHD`))
      .on("pointerleave", hideTip);

    const kidDots = g.append("g").selectAll("circle").data(types).join("circle")
      .attr("r", 7).attr("fill", "#222").attr("stroke", "#222").attr("stroke-width", 2)
      .attr("cx", t => ax(lastT[t.key])).attr("cy", rowY)
      .on("pointermove", (event, t) => showTip(+d3.select(event.currentTarget).attr("cx"), +d3.select(event.currentTarget).attr("cy"), `<b>Kids, 2022-2023</b><br>${t.label}: ${lastT[t.key]}%`))
      .on("pointerleave", hideTip);

    const notes = g.append("g");
    let step = 0;

    function setNotes(fn, delay) {
      notes.selectAll("*").interrupt().transition().duration(200).attr("opacity", 0).remove();
      const n = notes.append("g").attr("opacity", 0);
      fn(n);
      n.transition().delay(delay).duration(400).attr("opacity", 1);
    }

    function reveal(sel, delay) {
      sel.each(function () {
        const p = d3.select(this);
        const len = this.getTotalLength();
        p.attr("stroke-dasharray", `${len} ${len}`).attr("stroke-dashoffset", len).attr("opacity", 1)
          .transition().delay(delay).duration(900).ease(d3.easeCubicInOut).attr("stroke-dashoffset", 0)
          .on("end", () => p.attr("stroke-dasharray", null));
      });
    }

    return function render(i, prev) {
      step = i;
      const dur = prev < 0 ? 0 : 800;
      const fade = (sel, on) => sel.interrupt().transition().duration(dur / 2).attr("opacity", on ? 1 : 0).attr("pointer-events", on ? null : "none");

      if (i === 0) {
        titleText.text("Kids vs. adults: what treatment do they get?");
        subText.text("Percent of people with current ADHD. Hover a dot.");
        footText.text("Kids: National Survey of Children's Health, 2022-2023. Adults: NHIS, 2025.");
        fade(pctAxis, true); fade(rowLabels, true); fade(connectors, true); fade(adultDots, true); fade(dotLabels, true); fade(headers, true);
        fade(periodAxis, false); fade(yAxis, false); fade(lines, false); fade(points, false); fade(haveLine, false); fade(havePoints, false);
        kidDots.interrupt().transition().duration(dur).attr("cx", t => ax(lastT[t.key])).attr("cy", rowY).attr("r", 7).attr("fill", "#222").attr("stroke", "#222").attr("opacity", 1);
        setNotes(() => {}, 0);
      }

      if (i === 1 || i === 2) {
        titleText.text("Kids with ADHD: what treatment do they get?");
        subText.text("Percent of U.S. children with current ADHD. Hover a point.");
        footText.text("National Survey of Children's Health.");
        fade(pctAxis, false); fade(rowLabels, false); fade(connectors, false); fade(adultDots, false); fade(dotLabels, false); fade(headers, false);
        fade(haveLine, false); fade(havePoints, false);
        fade(periodAxis, true);
        yAxis.interrupt().attr("pointer-events", null).transition().duration(dur).attr("opacity", 1).call(a => drawY(y100, a));
        kidDots.interrupt().transition().duration(dur).attr("cx", x(lastT.period)).attr("cy", t => y100(lastT[t.key]))
          .attr("r", t => t.key === "medication" ? 4.5 : 3).attr("fill", t => t.key === "medication" ? "#222" : "#999").attr("stroke", "none")
          .attr("opacity", t => i === 2 && t.key !== "medication" ? 0.3 : 1);
        lines.attr("d", t => pathFor(t.key, y100));
        if (prev === 0 || prev < 0) {
          reveal(lines, dur);
          points.interrupt().attr("cy", d => y100(d.r[d.t.key])).transition().delay(dur + 700).duration(300).attr("opacity", d => i === 2 && d.t.key !== "medication" ? 0.3 : 1);
        } else {
          lines.interrupt().transition().duration(dur).attr("d", t => pathFor(t.key, y100)).attr("opacity", t => i === 2 && t.key !== "medication" ? 0.3 : 1);
          points.interrupt().transition().duration(dur).attr("cy", d => y100(d.r[d.t.key])).attr("opacity", d => i === 2 && d.t.key !== "medication" ? 0.3 : 1);
        }
        if (i === 2) lines.filter(t => t.key !== "medication").transition().duration(dur).attr("opacity", 0.3);
        setNotes(n => {
          for (const t of types) {
            n.append("text").attr("x", x(lastT.period) + 12).attr("y", y100(lastT[t.key]) + 4 + (t.key === "behavioral" ? 4 : 0))
              .attr("fill", t.key === "medication" ? "#222" : "#888").attr("font-weight", t.key === "medication" ? "bold" : null)
              .attr("opacity", i === 2 && t.key !== "medication" ? 0.4 : 1)
              .text(`${t.label === "Behavioral or therapy" ? "Behavioral" : t.label} ${Math.round(lastT[t.key])}%`);
          }
          if (i === 2) {
            n.append("text").attr("x", x(firstT.period)).attr("y", y100(firstT.medication) - 12).attr("text-anchor", "middle")
              .attr("font-weight", "bold").text(`${Math.round(firstT.medication)}%`);
            n.append("text").attr("x", (x(firstT.period) + x(lastT.period)) / 2).attr("y", y100(68)).attr("text-anchor", "middle")
              .attr("font-weight", "bold").text(`Medication: down ${Math.round(firstT.medication - lastT.medication)} points`);
          }
        }, prev === 0 ? dur + 900 : dur / 2);
      }

      if (i === 3) {
        titleText.text("Share of all kids: diagnosed vs. on medication");
        subText.text("Percent of all U.S. children 3 to 17. Hover a point.");
        footText.text("National Survey of Children's Health. Medicated share = % with ADHD × % of them on medication.");
        fade(pctAxis, false); fade(rowLabels, false); fade(connectors, false); fade(adultDots, false); fade(dotLabels, false); fade(headers, false);
        fade(periodAxis, true);
        yAxis.interrupt().attr("pointer-events", null).transition().duration(dur).attr("opacity", 1).call(a => drawY(y12, a));
        lines.filter(t => t.key !== "medication").interrupt().transition().duration(dur / 2).attr("opacity", 0);
        lines.filter(t => t.key === "medication").interrupt().attr("stroke-dasharray", null).transition().duration(dur).attr("opacity", 1).attr("d", pathFor("medicatedAll", y12));
        points.interrupt().transition().duration(dur)
          .attr("cy", d => d.t.key === "medication" ? y12(d.r.medicatedAll) : y100(d.r[d.t.key]))
          .attr("opacity", d => d.t.key === "medication" ? 1 : 0);
        kidDots.interrupt().transition().duration(dur).attr("cx", x(lastT.period))
          .attr("cy", t => t.key === "medication" ? y12(lastT.medicatedAll) : y100(lastT[t.key]))
          .attr("opacity", t => t.key === "medication" ? 1 : 0);
        reveal(haveLine, dur);
        havePoints.transition().delay(dur + 700).duration(300).attr("opacity", 1);
        setNotes(n => {
          n.append("text").attr("x", x(lastT.period) + 12).attr("y", y12(lastT.current_adhd_pct_of_children) + 4).attr("fill", "#777")
            .call(t => t.append("tspan").attr("x", x(lastT.period) + 12).text("Have ADHD"))
            .call(t => t.append("tspan").attr("x", x(lastT.period) + 12).attr("dy", 14).text(`${firstT.current_adhd_pct_of_children}% → ${lastT.current_adhd_pct_of_children}%`));
          n.append("text").attr("x", x(lastT.period) + 12).attr("y", y12(lastT.medicatedAll) + 4).attr("fill", "#222").attr("font-weight", "bold")
            .call(t => t.append("tspan").attr("x", x(lastT.period) + 12).text("Take ADHD medication"))
            .call(t => t.append("tspan").attr("x", x(lastT.period) + 12).attr("dy", 14).attr("font-weight", "normal").text(`${fmt1(firstT.medicatedAll)}% → ${fmt1(lastT.medicatedAll)}%`));
        }, dur);
      }
    };
  }

  return scrolly([
    {text: `Start with everyone who currently has ADHD. About <b>7 in 10 kids</b> get some kind of treatment, compared with about <b>half of adults</b>. For both, medication is the most common.`},
    {text: `Kids are the group with a trend to follow. Here are the same three numbers for kids, traced back to 2016. Any treatment and medication were both higher back then, and the share getting <b>no treatment at all</b> rose from ${Math.round(100 - firstT.any_treatment)}% to ${Math.round(100 - lastT.any_treatment)}%.`},
    {text: `The biggest drop is in medication. The share of kids with ADHD <b>taking medication fell every survey</b>, from ${Math.round(firstT.medication)}% to ${Math.round(lastT.medication)}%. Behavioral treatment stayed between 45% and 49%.`},
    {text: `Put those together. The share of kids with ADHD rose from ${firstT.current_adhd_pct_of_children}% to ${lastT.current_adhd_pct_of_children}%, but a smaller share of them take medication, so <b>the share of all kids on ADHD medication barely moved</b>: about ${fmt1(firstT.medicatedAll)}% to ${fmt1(lastT.medicatedAll)}%.`}
  ], {width, height, stateful: build});
}
