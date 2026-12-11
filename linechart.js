function drugLineChart(series, options) {
  const {
    width = 928,
    height = 420,
    palette,
    selected = null,
    year = null,
    reference = null,
    events = [],
    onYear = null,
    onDrug = null,
    unit = "doses",
    labelSpace = 130,
    band = null,
    onHover = null,
    onLeave = null
  } = options;
  const eventRows = events.length ? d3.max(events, e => e.row) + 1 : 0;
  const margin = {top: events.length ? 30 + eventRows * 24 : 44, right: labelSpace, bottom: 30, left: 50};
  const fmt = palette.units[unit].format;

  const root = d3.create("div")
    .style("position", "relative")
    .style("font", "12px sans-serif");

  const svg = root.append("svg")
    .attr("viewBox", [0, 0, width, height])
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

  const all = series.flatMap(s => s.values.map(d => d.rate));
  if (reference) all.push(...reference.values.map(d => d.rate));
  const x = d3.scaleLinear([2006, 2025], [margin.left, width - margin.right]);
  const y = d3.scaleLinear([0, d3.max(all)], [height - margin.bottom, margin.top]).nice();

  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(width > 600 ? 10 : 5).tickFormat(d3.format("d")));

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5, unit === "doses" ? "~f" : "~s"))
    .call(g => g.selectAll(".tick line").clone()
      .attr("x2", width - margin.left - margin.right)
      .attr("stroke-opacity", 0.1))
    .call(g => g.append("text")
      .attr("x", -margin.left)
      .attr("y", margin.top - (events.length ? 10 : 28))
      .attr("fill", "#555")
      .attr("text-anchor", "start")
      .text(`↑ ${palette.units[unit].axis}`));

  if (band) {
    svg.append("rect")
      .attr("x", x(band.from))
      .attr("width", x(band.to) - x(band.from))
      .attr("y", margin.top)
      .attr("height", height - margin.top - margin.bottom)
      .attr("fill", "#f2f2f2");
    svg.append("text")
      .attr("x", (x(band.from) + x(band.to)) / 2)
      .attr("y", height - margin.bottom - 6)
      .attr("text-anchor", "middle")
      .attr("fill", "#888")
      .text(band.label);
  }

  for (const e of events) {
    svg.append("line")
      .attr("x1", x(e.date))
      .attr("x2", x(e.date))
      .attr("y1", margin.top - 8 - e.row * 0)
      .attr("y2", height - margin.bottom)
      .attr("stroke", "#999")
      .attr("stroke-dasharray", "3,3");
    svg.append("text")
      .attr("x", x(e.date) + (e.anchor === "end" ? -4 : 4))
      .attr("y", 14 + e.row * 24)
      .attr("text-anchor", e.anchor || "start")
      .attr("fill", "#333")
      .call(t => t.append("tspan").attr("x", x(e.date) + (e.anchor === "end" ? -4 : 4)).attr("font-weight", "bold").text(e.when))
      .call(t => t.append("tspan").attr("x", x(e.date) + (e.anchor === "end" ? -4 : 4)).attr("dy", 12).text(e.label));
  }

  if (year !== null) {
    svg.append("line")
      .attr("x1", x(year))
      .attr("x2", x(year))
      .attr("y1", margin.top)
      .attr("y2", height - margin.bottom)
      .attr("stroke", "#333")
      .attr("stroke-width", 1.5);
    svg.append("text")
      .attr("x", x(year))
      .attr("y", margin.top - 6)
      .attr("text-anchor", "middle")
      .attr("font-weight", "bold")
      .text(year);
  }

  const line = d3.line(d => x(d.year), d => y(d.rate)).defined(d => !isNaN(d.rate));

  if (reference) {
    svg.append("path")
      .attr("fill", "none")
      .attr("stroke", "#777")
      .attr("stroke-width", 1.5)
      .attr("stroke-dasharray", "5,4")
      .attr("d", line(reference.values));
  }

  const isOn = drug => !selected || drug === selected;

  svg.append("g")
    .selectAll("path")
    .data(series)
    .join("path")
    .attr("fill", "none")
    .attr("stroke", d => palette.drug[d.drug])
    .attr("stroke-width", d => selected === d.drug ? 3.5 : 2.5)
    .attr("opacity", d => isOn(d.drug) ? 1 : 0.3)
    .attr("d", d => line(d.values));

  const ends = series.map(s => ({drug: s.drug, value: s.values.at(-1).rate, ref: false}));
  if (reference) ends.push({drug: reference.drug, value: reference.values.at(-1).rate, ref: true});
  ends.forEach(d => d.y = y(d.value));
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 15);

  svg.append("g")
    .selectAll("text")
    .data(ends)
    .join("text")
    .attr("x", width - margin.right + 6)
    .attr("y", d => d.y + 4)
    .attr("fill", d => d.ref ? "#555" : palette.drug[d.drug])
    .attr("font-weight", d => !d.ref && selected === d.drug ? "bold" : null)
    .attr("opacity", d => d.ref || isOn(d.drug) ? 1 : 0.5)
    .style("cursor", d => onDrug && !d.ref ? "pointer" : null)
    .text(d => d.ref ? `U.S. ${palette.drugShort[d.drug]} ${fmt(d.value)}` : `${palette.drugShort[d.drug]} ${fmt(d.value)}`)
    .on("click", (event, d) => { if (onDrug && !d.ref) onDrug(d.drug); });

  const rule = svg.append("line")
    .attr("y1", margin.top)
    .attr("y2", height - margin.bottom)
    .attr("stroke", "#bbb")
    .style("display", "none");

  svg.append("rect")
    .attr("x", margin.left)
    .attr("y", margin.top)
    .attr("width", width - margin.left - margin.right)
    .attr("height", height - margin.top - margin.bottom)
    .attr("fill", "none")
    .attr("pointer-events", "all")
    .style("cursor", onYear ? "pointer" : null)
    .on("pointermove", event => {
      const yr = Math.round(x.invert(d3.pointer(event)[0]));
      rule.style("display", null).attr("x1", x(yr)).attr("x2", x(yr));
      const k = svg.node().getBoundingClientRect().width / width;
      const lines = series.map(s => {
        const v = s.values.find(d => d.year === yr).rate;
        return `<span style="color:${palette.drug[s.drug]}">■</span> ${palette.drugShort[s.drug]}: ${isNaN(v) ? "not sold yet" : fmt(v)}`;
      });
      if (reference) lines.push(`<span style="color:#777">- -</span> U.S. ${palette.drugShort[reference.drug]}: ${fmt(reference.values.find(d => d.year === yr).rate)}`);
      lines.push(`<span style="color:#777">${palette.units[unit].short}</span>`);
      const left = x(yr) * k + 12;
      tip.style("display", null)
        .style("left", `${left > width * k - 190 ? left - 200 : left}px`)
        .style("top", `${margin.top * k}px`)
        .html(`<b>${yr}</b><br>${lines.join("<br>")}`);
      if (onHover) onHover(yr);
    })
    .on("pointerleave", () => {
      rule.style("display", "none");
      tip.style("display", "none");
      if (onLeave) onLeave();
    })
    .on("click", event => {
      if (onYear) onYear(Math.round(x.invert(d3.pointer(event)[0])));
    });

  return root.node();
}
