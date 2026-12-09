function stateExplorer(stimulants, states, stateAdhd, palette) {
  const width = 928;
  const mapWidth = 520;
  const mapHeight = 340;
  const chartWidth = 400;
  const chartHeight = 340;
  const state = {drug: "Amphetamine", unit: "doses", year: 2025, place: null, hover: null};

  const raw = new Map(stimulants.map(d => [`${d.drug}|${d.year}|${d.state}`, d]));
  const valueOf = (name, drug = state.drug, year = state.year) => {
    const d = raw.get(`${drug}|${year}|${name}`);
    return d && d.grams > 0 ? palette.convert(d.grams_per_100k, drug, state.unit) : NaN;
  };
  const fmt = () => palette.units[state.unit].format;

  const scaleFor = (drug, unit) => {
    const max = d3.max(stimulants.filter(d => d.drug === drug && d.grams > 0), d => palette.convert(d.grams_per_100k, drug, unit));
    const thresholds = d3.ticks(0, max, 7).filter(t => t > 0 && t < max);
    const dark = d3.color(palette.drug[drug]).darker(1.6);
    return {max, scale: d3.scaleThreshold(thresholds, d3.quantize(d3.interpolateLab("#f3f3f3", dark), thresholds.length + 1))};
  };

  const root = d3.create("div")
    .style("position", "relative")
    .style("font", "12px sans-serif")
    .style("max-width", `${width}px`);

  const controls = root.append("div")
    .style("display", "flex")
    .style("flex-wrap", "wrap")
    .style("gap", "8px")
    .style("align-items", "center")
    .style("margin-bottom", "10px");

  const drugButtons = controls.selectAll("button.drug")
    .data(palette.drugs)
    .join("button")
    .attr("class", "drug")
    .style("font", "12px sans-serif")
    .style("padding", "4px 10px")
    .style("border-radius", "4px")
    .style("cursor", "pointer")
    .text(d => palette.drugLabel[d])
    .on("click", (event, d) => { state.drug = d; update(); });

  controls.append("span").style("margin-left", "12px").style("color", "#555").text("Show as:");
  const unitButtons = controls.selectAll("button.unit")
    .data(Object.keys(palette.units))
    .join("button")
    .attr("class", "unit")
    .style("font", "12px sans-serif")
    .style("padding", "4px 10px")
    .style("border-radius", "4px")
    .style("border", "1px solid #555")
    .style("cursor", "pointer")
    .text(d => palette.units[d].label)
    .on("click", (event, d) => { state.unit = d; update(); });

  const yearRow = root.append("div")
    .style("display", "flex")
    .style("gap", "10px")
    .style("align-items", "center")
    .style("margin-bottom", "8px");
  yearRow.append("span").style("color", "#555").text("Year:");
  const slider = yearRow.append("input")
    .attr("type", "range")
    .attr("min", 2006)
    .attr("max", 2025)
    .attr("step", 1)
    .style("width", "320px")
    .on("input", event => { state.year = +event.target.value; update(); });
  const yearLabel = yearRow.append("b").style("font-size", "16px");

  const body = root.append("div")
    .style("display", "flex")
    .style("flex-wrap", "wrap")
    .style("gap", "8px");

  const mapBox = body.append("div").style("flex", `0 1 ${mapWidth}px`).style("max-width", `${mapWidth}px`).style("position", "relative");
  const chartBox = body.append("div").style("flex", `1 1 ${chartWidth - 60}px`);
  const lower = root.append("div").style("display", "flex").style("flex-wrap", "wrap").style("gap", "20px").style("margin-top", "14px");
  const barBox = lower.append("div").style("flex", "1 1 420px").style("max-width", "470px").style("position", "relative");
  const scatterBox = lower.append("div").style("flex", "1 1 380px").style("max-width", "438px").style("position", "relative");

  const mapTitle = mapBox.append("div").style("font-weight", "bold").style("font-size", "14px");
  const mapSub = mapBox.append("div").style("color", "#555");

  const svg = mapBox.append("svg")
    .attr("viewBox", [0, 0, mapWidth, mapHeight + 50])
    .style("width", "100%")
    .style("height", "auto");

  const tip = root.append("div")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "white")
    .style("border", "1px solid #999")
    .style("padding", "4px 6px")
    .style("white-space", "nowrap")
    .style("display", "none");

  const path = d3.geoPath(d3.geoIdentity().fitExtent([[0, 4], [mapWidth, mapHeight]], states));
  const names = states.features.map(f => f.properties.name);

  const totalText = name => {
    const d = raw.get(`${state.drug}|${state.year}|${name}`);
    if (!d || d.grams <= 0) return "";
    const doses = d.grams * 1000 / palette.ddd[state.drug];
    return `Total shipped: ${d3.format(",.0f")(d.grams / 1000)} kg, about ${d3.format(".3~s")(doses).replace("G", "B")} daily doses`;
  };

  const rankOf = name => {
    const ranked = names.map(n => ({n, v: valueOf(n)})).filter(d => !isNaN(d.v)).sort((a, b) => b.v - a.v);
    return [ranked.findIndex(d => d.n === name) + 1, ranked.length];
  };

  const showTip = (event, name) => {
    const v = valueOf(name);
    const [mx, my] = d3.pointer(event, root.node());
    const [rank, n] = rankOf(name);
    tip.style("display", null)
      .style("left", `${mx + 14}px`)
      .style("top", `${my - 10}px`)
      .html(isNaN(v)
        ? `<b>${name}</b><br>${palette.drugShort[state.drug]} was not on the market in ${state.year}`
        : `<b>${name}, ${state.year}</b><br>${fmt()(v)} ${palette.units[state.unit].short}<br>Rank ${rank} of ${n}<br><span style="color:#666">${totalText(name)}</span>`);
  };

  const shapes = svg.append("g")
    .selectAll("path")
    .data(states.features)
    .join("path")
    .attr("d", path)
    .attr("stroke", "white")
    .attr("stroke-width", 0.75)
    .style("cursor", "pointer")
    .on("pointermove", (event, d) => { showTip(event, d.properties.name); setHover(d.properties.name); })
    .on("pointerleave", () => { tip.style("display", "none"); setHover(null); })
    .on("click", (event, d) => { state.place = state.place === d.properties.name ? null : d.properties.name; update(); });

  const hoverOutline = svg.append("path").attr("fill", "none").attr("stroke", "#555").attr("stroke-width", 1.5).attr("pointer-events", "none");
  const outline = svg.append("path").attr("fill", "none").attr("stroke", "#111").attr("stroke-width", 2.5).attr("pointer-events", "none");
  const legend = svg.append("g").attr("transform", `translate(${mapWidth - 380},${mapHeight + 14})`);

  function setHover(name) {
    state.hover = name;
    const f = states.features.find(f => f.properties.name === name);
    hoverOutline.attr("d", f ? path(f) : null);
    barBox.selectAll("g.bar").attr("opacity", d => !name || d.name === name ? 1 : 0.45);
    scatterBox.selectAll("circle.dot")
      .attr("r", d => d.state === name || d.state === state.place ? 7 : 4.5)
      .attr("stroke", d => d.state === name || d.state === state.place ? "#111" : "#777")
      .filter(d => d.state === name).raise();
  }

  function drawBars(color, max) {
    barBox.selectAll("*").remove();
    const all = names.map(n => ({name: n, v: valueOf(n)})).filter(d => !isNaN(d.v)).sort((a, b) => b.v - a.v);
    all.forEach((d, i) => d.rank = i + 1);
    barBox.append("div").style("font-weight", "bold").style("font-size", "14px")
      .text(`Top 10 states, ${palette.drugShort[state.drug]}, ${state.year}`);
    barBox.append("div").style("color", "#555").text(`${palette.units[state.unit].short}. Hover a bar to find the state, click to compare.`);
    if (!all.length) {
      barBox.append("p").style("color", "#555").text(`${palette.drugShort[state.drug]} was not on the market yet in ${state.year}.`);
      return;
    }
    const rows = all.slice(0, 10);
    const picked = all.find(d => d.name === state.place);
    if (picked && picked.rank > 10) rows.push(null, picked);
    const rowH = 22;
    const h = rows.length * rowH + 58;
    const bw = 470;
    const bsvg = barBox.append("svg").attr("viewBox", [0, 0, bw, h]).style("width", "100%").style("height", "auto");
    const x = d3.scaleLinear([0, max], [130, bw - 40]);
    const us = drugSeries(stimulants, null, palette, state.unit).find(s => s.drug === state.drug).values.find(d => d.year === state.year).rate;
    bsvg.append("g").attr("transform", `translate(0,${rows.length * rowH + 8})`)
      .call(d3.axisBottom(x).ticks(5))
      .call(a => a.select(".domain").remove());
    const g = bsvg.selectAll("g.bar")
      .data(rows.map((d, i) => d && {...d, i}).filter(Boolean))
      .join("g")
      .attr("class", "bar")
      .attr("transform", d => `translate(0,${d.i * rowH + 4})`)
      .style("cursor", "pointer")
      .on("pointermove", (event, d) => { showTip(event, d.name); setHover(d.name); })
      .on("pointerleave", () => { tip.style("display", "none"); setHover(null); })
      .on("click", (event, d) => { state.place = state.place === d.name ? null : d.name; update(); });
    g.append("rect").attr("x", 0).attr("width", bw).attr("height", rowH).attr("fill", "transparent");
    g.append("text").attr("x", 122).attr("y", rowH / 2 + 4).attr("text-anchor", "end")
      .attr("font-weight", d => d.name === state.place ? "bold" : null)
      .text(d => `${d.rank}. ${d.name}`);
    g.append("rect").attr("x", x(0)).attr("y", 3).attr("height", rowH - 6)
      .attr("width", d => x(d.v) - x(0)).attr("fill", d => color(d.v))
      .attr("stroke", d => d.name === state.place ? "#111" : "none").attr("stroke-width", 2);
    g.append("text").attr("x", d => x(d.v) + 6).attr("y", rowH / 2 + 4).text(d => fmt()(d.v));
    if (rows.includes(null)) {
      bsvg.append("text").attr("x", 122).attr("y", 10 * rowH + rowH / 2 + 8).attr("text-anchor", "end").attr("fill", "#777").text("⋮");
    }
    bsvg.append("line").attr("x1", x(us)).attr("x2", x(us)).attr("y1", 0).attr("y2", rows.length * rowH + 8)
      .attr("stroke", "#333").attr("stroke-dasharray", "4,3");
    bsvg.append("text").attr("x", x(us)).attr("y", rows.length * rowH + 50).attr("text-anchor", "middle").attr("fill", "#333")
      .text(`U.S. average ${fmt()(us)}`);
  }

  function drawScatter() {
    scatterBox.selectAll("*").remove();
    const avg = name => d3.mean(d3.range(2016, 2020), yr => valueOf(name, state.drug, yr));
    const pts = stateAdhd.filter(d => d.state !== "United States" && !isNaN(avg(d.state))).map(d => ({...d, y: avg(d.state)}));
    const r = d3.sum(pts, d => (d.current_adhd_pct - d3.mean(pts, p => p.current_adhd_pct)) * (d.y - d3.mean(pts, p => p.y))) /
      Math.sqrt(d3.sum(pts, d => (d.current_adhd_pct - d3.mean(pts, p => p.current_adhd_pct)) ** 2) * d3.sum(pts, d => (d.y - d3.mean(pts, p => p.y)) ** 2));
    scatterBox.append("div").style("font-weight", "bold").style("font-size", "14px")
      .text(`Kids' diagnoses vs. ${palette.drugShort[state.drug]} shipments`);
    scatterBox.append("div").style("color", "#555")
      .text(`Each dot is a state, averaged over 2016 to 2019. Correlation r = ${r.toFixed(2)}.`);
    const sw = 438;
    const sh = 300;
    const sm = {top: 16, right: 14, bottom: 40, left: 48};
    const ssvg = scatterBox.append("svg").attr("viewBox", [0, 0, sw, sh]).style("width", "100%").style("height", "auto");
    const sx = d3.scaleLinear(d3.extent(pts, d => d.current_adhd_pct), [sm.left, sw - sm.right]).nice();
    const sy = d3.scaleLinear([0, d3.max(pts, d => d.y)], [sh - sm.bottom, sm.top]).nice();
    ssvg.append("g").attr("transform", `translate(0,${sh - sm.bottom})`).call(d3.axisBottom(sx).ticks(6).tickFormat(d => d + "%"))
      .call(a => a.append("text").attr("x", sw - sm.right).attr("y", 32).attr("fill", "#555").attr("text-anchor", "end").text("kids 3 to 17 with current ADHD →"));
    ssvg.append("g").attr("transform", `translate(${sm.left},0)`).call(d3.axisLeft(sy).ticks(5, state.unit === "doses" ? "~f" : "~s"))
      .call(a => a.selectAll(".tick line").clone().attr("x2", sw - sm.left - sm.right).attr("stroke-opacity", 0.1))
      .call(a => a.append("text").attr("x", -sm.left).attr("y", sm.top - 6).attr("fill", "#555").attr("text-anchor", "start").text(`↑ ${palette.units[state.unit].short}`));
    const mx = d3.mean(pts, d => d.current_adhd_pct);
    const my = d3.mean(pts, d => d.y);
    const slope = d3.sum(pts, d => (d.current_adhd_pct - mx) * (d.y - my)) / d3.sum(pts, d => (d.current_adhd_pct - mx) ** 2);
    const [x0, x1] = sx.domain();
    ssvg.append("line").attr("x1", sx(x0)).attr("x2", sx(x1)).attr("y1", sy(my + slope * (x0 - mx))).attr("y2", sy(my + slope * (x1 - mx)))
      .attr("stroke", "#999").attr("stroke-dasharray", "4,3");
    const {scale: color} = scaleFor(state.drug, state.unit);
    ssvg.selectAll("circle.dot").data(pts).join("circle").attr("class", "dot")
      .attr("cx", d => sx(d.current_adhd_pct)).attr("cy", d => sy(d.y))
      .attr("r", d => d.state === state.place ? 7 : 4.5)
      .attr("fill", d => color(d.y)).attr("stroke", d => d.state === state.place ? "#111" : "#777").attr("stroke-width", 1)
      .style("cursor", "pointer")
      .on("pointermove", (event, d) => {
        const [px, py] = d3.pointer(event, root.node());
        tip.style("display", null).style("left", `${px + 14}px`).style("top", `${py - 10}px`)
          .html(`<b>${d.state}</b>, 2016 to 2019<br>Kids with ADHD: ${d.current_adhd_pct}%<br>On medication: ${d.medication_pct_of_current}% of them<br>${palette.drugShort[state.drug]}: ${fmt()(d.y)} ${palette.units[state.unit].short}`);
        setHover(d.state);
      })
      .on("pointerleave", () => { tip.style("display", "none"); setHover(null); })
      .on("click", (event, d) => { state.place = state.place === d.state ? null : d.state; update(); });
    scatterBox.append("div").style("color", "#777").style("font-size", "11px")
      .text("Diagnosis: National Survey of Children's Health (kids only). Shipments: DEA ARCOS (all ages). A state-level pattern, not proof about individual patients.");
  }

  function update() {
    const {scale: color, max} = scaleFor(state.drug, state.unit);
    drugButtons
      .style("background", d => d === state.drug ? palette.drug[d] : "white")
      .style("color", d => d === state.drug ? "white" : "#222")
      .style("border", d => `1px solid ${palette.drug[d]}`)
      .style("font-weight", d => d === state.drug ? "bold" : null);
    unitButtons.style("background", d => d === state.unit ? "#333" : "white").style("color", d => d === state.unit ? "white" : "#222");
    slider.property("value", state.year);
    yearLabel.text(state.year);
    mapTitle.text(`${palette.drugLabel[state.drug]}, ${state.year}`);
    mapSub.text(`${palette.units[state.unit].axis}. Same color scale for every year. Click a state to compare.`);

    shapes.attr("fill", d => {
      const v = valueOf(d.properties.name);
      return isNaN(v) ? "#e0e0e0" : color(v);
    });
    const picked = states.features.find(f => f.properties.name === state.place);
    outline.attr("d", picked ? path(picked) : null);

    legend.selectAll("*").remove();
    const cuts = color.domain();
    const w = 380 / color.range().length;
    legend.append("text").attr("y", -4).attr("fill", "#555").text(palette.units[state.unit].short);
    color.range().forEach((c, i) => {
      legend.append("rect").attr("x", i * w).attr("y", 2).attr("width", w).attr("height", 12).attr("fill", c);
      if (i > 0) legend.append("text").attr("x", i * w).attr("y", 28).attr("text-anchor", "middle").text(d3.format("~s")(cuts[i - 1]));
    });
    legend.append("text").attr("x", 0).attr("y", 28).attr("text-anchor", "start").text("0");

    drawBars(color, max);
    drawScatter();

    const unitSeries = drugSeries(stimulants, null, palette, state.unit);
    const series = state.place ? drugSeries(stimulants, state.place, palette, state.unit) : unitSeries;
    const reference = state.place ? unitSeries.find(s => s.drug === state.drug) : null;
    chartBox.selectAll("*").remove();
    chartBox.append("div").style("font-weight", "bold").style("font-size", "14px")
      .text(state.place ? `${state.place} vs. U.S.` : "United States");
    chartBox.append("div").style("color", "#555")
      .text(state.place
        ? `Solid lines: ${state.place}. Dashed line: U.S. average for ${palette.drugShort[state.drug]}.`
        : "Click a state on the map or a bar to compare it with the U.S.");
    if (state.place) {
      chartBox.append("button")
        .style("font", "12px sans-serif")
        .style("margin", "4px 0")
        .style("cursor", "pointer")
        .text("Back to U.S.")
        .on("click", () => { state.place = null; update(); });
    }
    chartBox.append(() => drugLineChart(series, {
      width: chartWidth,
      height: chartHeight,
      palette,
      unit: state.unit,
      selected: state.drug,
      year: state.year,
      reference,
      onYear: yr => { state.year = yr; update(); },
      onDrug: drug => { state.drug = drug; update(); },
      labelSpace: 112
    }));
  }

  update();
  return root.node();
}
