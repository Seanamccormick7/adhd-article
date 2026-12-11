function supplyFigure(stimulants, fills, palette) {
  const width = 928;
  const leftW = 540;
  const rightW = 370;
  const years = d3.range(2016, 2022);
  const groups = [...new Set(fills.filter(d => d.age_group !== "All").map(d => d.age_group))];
  const value = new Map(fills.map(d => [`${d.sex}|${d.age_group}|${d.year}`, d.pct_with_stimulant_fill]));
  const v = (sex, group, year) => value.get(`${sex}|${group}|${year}`);
  const sexes = [{key: "Female", label: "Women and girls", color: palette.sex.Women, dir: -1}, {key: "Male", label: "Men and boys", color: palette.sex.Men, dir: 1}];
  const state = {unit: "doses", year: 2021, picked: 2021};
  const events = [
    {date: 2020.21, when: "March 2020", label: "Telehealth prescribing allowed", row: 0, anchor: "end"},
    {date: 2022.78, when: "October 2022", label: "FDA declares Adderall shortage", row: 1, anchor: "end"},
    {date: 2023.66, when: "August 2023", label: "First generic Vyvanse approved", row: 2, anchor: "end"}
  ];

  const root = d3.create("div").style("position", "relative").style("font", "12px sans-serif").style("max-width", `${width}px`);
  const toggle = root.append("div").style("display", "flex").style("gap", "6px").style("align-items", "center").style("margin-bottom", "6px");
  toggle.append("span").style("color", "#555").text("Show shipments as:");
  const unitButtons = toggle.selectAll("button")
    .data(Object.keys(palette.units))
    .join("button")
    .style("font", "12px sans-serif")
    .style("padding", "4px 10px")
    .style("border-radius", "4px")
    .style("border", "1px solid #555")
    .style("cursor", "pointer")
    .text(d => palette.units[d].label)
    .on("click", (event, d) => { state.unit = d; drawLeft(); });

  const row = root.append("div").style("display", "flex").style("flex-wrap", "wrap").style("gap", "18px");
  const leftBox = row.append("div").style("flex", `1 1 ${leftW - 80}px`).style("max-width", `${leftW}px`);
  const rightBox = row.append("div").style("flex", `1 1 ${rightW - 60}px`).style("max-width", `${rightW}px`).style("position", "relative");

  leftBox.append("div").style("font-weight", "bold").style("font-size", "14px").text("How much reaches pharmacies");
  leftBox.append("div").style("color", "#555").text("U.S. stimulant shipments per person, 2006 to 2025. Hover the shaded years to update the chart on the right.");
  const leftChart = leftBox.append("div");

  rightBox.append("div").style("font-weight", "bold").style("font-size", "14px").text("Who fills the prescriptions");
  rightBox.append("div").style("color", "#555").text("Percent of insured people with at least one stimulant fill, by age. Outlines show 2016.");
  const yearRow = rightBox.append("div").style("display", "flex").style("gap", "4px").style("margin", "6px 0");
  const yearButtons = yearRow.selectAll("button")
    .data(years)
    .join("button")
    .style("font", "12px sans-serif")
    .style("padding", "3px 7px")
    .style("border-radius", "4px")
    .style("border", "1px solid #555")
    .style("cursor", "pointer")
    .text(d => d)
    .on("click", (event, d) => { state.picked = d; setYear(d, true); drawLeft(); });

  const h = 400;
  const mid = rightW / 2;
  const gapHalf = 26;
  const top = 34;
  const svg = rightBox.append("svg").attr("viewBox", [0, 0, rightW, h]).style("width", "100%").style("height", "auto");
  const tip = rightBox.append("div")
    .style("position", "absolute").style("pointer-events", "none").style("background", "white")
    .style("border", "1px solid #999").style("padding", "4px 6px").style("white-space", "nowrap").style("display", "none");

  const max = d3.max(fills, d => d.pct_with_stimulant_fill);
  const len = d3.scaleLinear([0, max], [0, mid - gapHalf - 30]);
  const y = d3.scaleBand(groups, [top, h - 60]).padding(0.18);
  const yearText = svg.append("text").attr("x", mid).attr("y", 18).attr("text-anchor", "middle").attr("font-weight", "bold").attr("font-size", 16);
  sexes.forEach(s => {
    svg.append("text").attr("x", s.dir < 0 ? 4 : rightW - 4).attr("y", 18).attr("text-anchor", s.dir < 0 ? "start" : "end")
      .attr("fill", s.color).attr("font-weight", "bold").text(s.label);
  });

  const rowsG = svg.append("g").selectAll("g").data(groups).join("g").attr("transform", g => `translate(0,${y(g)})`);
  rowsG.append("text").attr("x", mid).attr("y", y.bandwidth() / 2 + 4).attr("text-anchor", "middle").attr("fill", "#333").text(g => g);
  const bars = {};
  const vals = {};
  for (const s of sexes) {
    bars[s.key] = rowsG.append("rect").attr("y", 0).attr("height", y.bandwidth()).attr("fill", s.color).attr("opacity", 0.85);
    rowsG.append("rect")
      .attr("x", g => s.dir < 0 ? mid - gapHalf - len(v(s.key, g, 2016)) : mid + gapHalf)
      .attr("width", g => len(v(s.key, g, 2016)))
      .attr("y", 0).attr("height", y.bandwidth())
      .attr("fill", "none").attr("stroke", "#222").attr("stroke-width", 1).attr("stroke-dasharray", "3,2");
    vals[s.key] = rowsG.append("text").attr("y", y.bandwidth() / 2 + 4).attr("font-size", 10).attr("fill", s.color)
      .attr("text-anchor", s.dir < 0 ? "end" : "start");
  }
  rowsG.append("rect").attr("x", 0).attr("width", rightW).attr("y", -2).attr("height", y.step()).attr("fill", "transparent")
    .on("pointermove", (event, g) => {
      rowsG.attr("opacity", r => r === g ? 1 : 0.4);
      const [mx, my] = d3.pointer(event, rightBox.node());
      const line = s => `<span style="color:${s.color}">${s.label}: ${years.map(yr => v(s.key, g, yr)).join(" → ")}%</span>`;
      tip.style("display", null).style("left", `${mx > rightW / 2 ? mx - 260 : mx + 12}px`).style("top", `${my - 50}px`)
        .html(`<b>Ages ${g}</b>, 2016 to 2021<br>${sexes.map(line).join("<br>")}`);
    })
    .on("pointerleave", () => { rowsG.attr("opacity", 1); tip.style("display", "none"); });

  const note = svg.append("text").attr("x", 4).attr("y", h - 36).attr("fill", "#333");
  svg.append("text").attr("x", 4).attr("y", h - 6).attr("fill", "#777").attr("font-size", 10)
    .text("CDC analysis of insurance claims, ages 5 to 64 with employer coverage.");

  function setYear(yr, animate) {
    const shown = Math.max(2016, Math.min(2021, yr));
    state.year = shown;
    yearText.text(shown);
    yearButtons.style("background", d => d === shown ? "#333" : "white").style("color", d => d === shown ? "white" : "#222");
    const t = svg.transition().duration(animate ? 500 : 0);
    for (const s of sexes) {
      bars[s.key].transition(t)
        .attr("x", g => s.dir < 0 ? mid - gapHalf - len(v(s.key, g, shown)) : mid + gapHalf)
        .attr("width", g => len(v(s.key, g, shown)));
      vals[s.key].transition(t)
        .attr("x", g => {
          const w = len(Math.max(v(s.key, g, shown), v(s.key, g, 2016)));
          return s.dir < 0 ? mid - gapHalf - w - 3 : mid + gapHalf + w + 3;
        })
        .text(g => v(s.key, g, shown) + "%");
    }
    note.selectAll("*").remove();
    if (shown === 2016) {
      note.append("tspan").attr("x", 4).text(`Boys 10 to 14: ${v("Male", "10-14", 2016)}%. Women 30 to 34: ${v("Female", "30-34", 2016)}%.`);
      note.append("tspan").attr("x", 4).attr("dy", 15).attr("fill", "#777").text("Pick a later year to compare with 2016.");
    } else {
      note.append("tspan").attr("x", 4).text(`Boys 10 to 14: ${v("Male", "10-14", 2016)}% in 2016, ${v("Male", "10-14", shown)}% in ${shown}`);
      note.append("tspan").attr("x", 4).attr("dy", 15).text(`Women 30 to 34: ${v("Female", "30-34", 2016)}% in 2016, ${v("Female", "30-34", shown)}% in ${shown}`);
    }
  }

  function drawLeft() {
    unitButtons.style("background", d => d === state.unit ? "#333" : "white").style("color", d => d === state.unit ? "white" : "#222");
    leftChart.selectAll("*").remove();
    leftChart.append(() => drugLineChart(drugSeries(stimulants, null, palette, state.unit), {
      width: leftW,
      height: 440,
      palette,
      unit: state.unit,
      events,
      labelSpace: 110,
      year: state.picked,
      band: {from: 2016, to: 2021, label: "claims data years"},
      onHover: yr => { if (yr >= 2016 && yr <= 2021) setYear(yr, true); },
      onLeave: () => setYear(state.picked, true)
    }));
  }

  drawLeft();
  setYear(state.year, false);
  return root.node();
}
